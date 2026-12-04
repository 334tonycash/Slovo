/* Slovo 8.55 – naturalny głos lektora bez internetu (Piper: sieć neuronowa ONNX + fonetyzacja espeak-ng).
   Pliki pobierane raz (silnik ~29 MB z jsDelivr, głos ~63 MB z Hugging Face) i trzymane w IndexedDB „slovo-glos”.
   Synteza w Web Workerze, żeby aplikacja nie zamierała. Odtwarzanie przez Web Audio – fragmenty jeden za drugim, bez przerw. */
(function(){
"use strict";
const ORT="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.3/dist/",PH="https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/";
const VOICE_URL=v=>`https://huggingface.co/rhasspy/piper-voices/resolve/main/ru/ru_RU/${v}/medium/ru_RU-${v}-medium.onnx`;
/* adresy można podmienić (testy): window.SLOVO_LEKTOR={rt:"http://…/",voice:v=>"http://…/model.onnx"} */
const BASE=()=>window.SLOVO_LEKTOR||{};
const RT=[["ortjs","ort.wasm.min.js",ORT,145],["ortwasm","ort-wasm-simd.wasm",ORT,10551],["phjs","piper_phonemize.js",PH,121],["phwasm","piper_phonemize.wasm",PH,635],["phdata","piper_phonemize.data",PH,18077]];
const VOICES=[["dmitri","Dmitri","męski"],["ruslan","Ruslan","męski"],["denis","Denis","męski"],["irina","Irina","żeński"]];
const RT_KB=RT.reduce((s,x)=>s+x[3],0),VOICE_KB=63200;
const urlOf=(k,f,base)=>{const b=BASE();return (b.rt||base)+f};
const vUrl=v=>{const b=BASE();return b.voice?b.voice(v):VOICE_URL(v)};
/* ---------- IndexedDB ---------- */
let DB=null;
function db(){return DB||(DB=new Promise((res,rej)=>{try{const r=indexedDB.open("slovo-glos",2);r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("f"))d.createObjectStore("f");if(!d.objectStoreNames.contains("a"))d.createObjectStore("a")};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}).catch(e=>{DB=null;throw e}))}
const tx=(mode,fn,st)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction(st||"f",mode),q=fn(t.objectStore(st||"f"));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error)}));
const put=(k,v)=>tx("readwrite",s=>s.put(v,k)),get=k=>tx("readonly",s=>s.get(k)),del=k=>tx("readwrite",s=>s.delete(k));
/* lista pobranych (w localStorage, żeby wiedzieć od razu, bez otwierania bazy) */
const LS="glos:ok";
const have=()=>{try{const a=JSON.parse(localStorage.getItem(LS)||"[]");return Array.isArray(a)?a:[]}catch(e){return []}};
const setHave=a=>{try{localStorage.setItem(LS,JSON.stringify([...new Set(a)]))}catch(e){}};
const hasRt=()=>have().includes("rt"),hasVoice=v=>hasRt()&&have().includes("v:"+v);
/* ---------- pobieranie z postępem ---------- */
async function fetchBlob(url,onp){const r=await fetch(url);if(!r.ok)throw new Error("http "+r.status);
  const tot=+r.headers.get("content-length")||0;if(!r.body||!r.body.getReader){const b=await r.blob();onp&&onp(b.size,b.size);return b}
  const rd=r.body.getReader(),parts=[];let got=0;for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;onp&&onp(got,tot)}return new Blob(parts)}
let DL=null;
async function download(v,onp){if(DL)throw new Error("busy");DL={v};const need=[];
  try{if(!hasRt())RT.forEach(([k,f,base,kb])=>need.push({k:"rt:"+k,url:urlOf(k,f,base),kb}));
    if(!have().includes("v:"+v)){need.push({k:"v:"+v,url:vUrl(v),kb:VOICE_KB});need.push({k:"vc:"+v,url:vUrl(v)+".json",kb:5})}
    const all=need.reduce((s,x)=>s+x.kb,0)*1024;let done=0;
    for(const n of need){const b=await fetchBlob(n.url,g=>onp&&onp(Math.min(all,done+g),all));if(b.size<1000&&!/^vc:/.test(n.k))throw new Error("short");await put(n.k,b);done+=n.kb*1024}
    const h=have();if(!h.includes("rt"))h.push("rt");h.push("v:"+v);setHave(h)
    /* Safari (iPhone) może kasować dane nieużywanych stron – prośba o trwałe przechowanie pobranych głosów */
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}}
  finally{DL=null}}
async function remove(v){const h=have().filter(x=>x!=="v:"+v);await del("v:"+v).catch(()=>{});await del("vc:"+v).catch(()=>{});
  if(!h.some(x=>/^v:/.test(x))){for(const [k] of RT)await del("rt:"+k).catch(()=>{});setHave([])}else setHave(h);if(W&&W.v===v)kill()}
/* ---------- worker ---------- */
function workerMain(){let ort=null,mod=null,sess=null,cfg=null,outs=[];
  const url=(b,type)=>URL.createObjectURL(new Blob([b],{type}));
  onmessage=async e=>{const m=e.data;
    if(m.t==="init"){try{importScripts(url(m.f.ortjs,"text/javascript"),url(m.f.phjs,"text/javascript"));ort=self.ort;
        const ow=url(m.f.ortwasm,"application/wasm");ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths={"ort-wasm-simd.wasm":ow,"ort-wasm.wasm":ow};
        const pw=url(m.f.phwasm,"application/wasm"),pd=url(m.f.phdata,"application/octet-stream");
        mod=await self.createPiperPhonemize({print:d=>outs.push(d),printErr:()=>{},locateFile:u=>/\.wasm$/.test(u)?pw:/\.data$/.test(u)?pd:u});
        cfg=JSON.parse(m.f.cfg);sess=await ort.InferenceSession.create(new Uint8Array(m.f.model),{executionProviders:["wasm"]});postMessage({t:"ready"})}
      catch(err){postMessage({t:"fail",msg:String(err&&err.message||err)})}return}
    if(m.t==="syn"){try{outs=[];mod.callMain(["-l",cfg.espeak.voice,"--input",JSON.stringify([{text:m.text}]),"--espeak_data","/espeak-ng-data"]);
        const ids=outs.length?JSON.parse(outs[outs.length-1]).phoneme_ids:null;if(!ids||!ids.length){postMessage({t:"pcm",id:m.id,pcm:new Float32Array(0),sr:22050});return}
        const I=cfg.inference||{},r=await sess.run({input:new ort.Tensor("int64",BigInt64Array.from(ids.map(BigInt)),[1,ids.length]),input_lengths:new ort.Tensor("int64",BigInt64Array.from([BigInt(ids.length)]),[1]),
          scales:new ort.Tensor("float32",Float32Array.from([I.noise_scale==null?.667:I.noise_scale,(I.length_scale||1)*m.ls,I.noise_w==null?.8:I.noise_w]),[3])});
        const pcm=new Float32Array(r.output.data);postMessage({t:"pcm",id:m.id,pcm,sr:cfg.audio&&cfg.audio.sample_rate||22050},[pcm.buffer])}
      catch(err){postMessage({t:"err",id:m.id,msg:String(err&&err.message||err)})}}}}
let W=null;/* {w,v,ready:Promise,cb:Map} */
function kill(why){if(W){try{W.w.terminate()}catch(e){}W.cb.forEach(f=>f.rej(new Error(why||"stop")));W=null}}
function boot(v){if(W&&W.v===v)return W.ready;kill();
  const w=new Worker(URL.createObjectURL(new Blob(["("+workerMain.toString()+")()"],{type:"text/javascript"}))),me={w,v,cb:new Map(),id:0};W=me;
  me.ready=(async()=>{const f={};for(const [k] of RT){const b=await get("rt:"+k);if(!b)throw new Error("brak "+k);f[k]=await b.arrayBuffer()}
    const mb=await get("v:"+v),cb=await get("vc:"+v);if(!mb||!cb)throw new Error("brak głosu");f.model=await mb.arrayBuffer();f.cfg=await cb.text();
    await new Promise((res,rej)=>{w.onmessage=e=>{const m=e.data;if(m.t==="ready")res();else if(m.t==="fail")rej(new Error(m.msg))};w.onerror=e=>rej(new Error(e.message||"worker"));
      w.postMessage({t:"init",f},[f.ortjs,f.ortwasm,f.phjs,f.phwasm,f.phdata,f.model])});
    w.onmessage=e=>{const m=e.data,c=me.cb.get(m.id);if(!c)return;me.cb.delete(m.id);m.t==="pcm"?c.res(m):c.rej(new Error(m.msg))};
    w.onerror=()=>{me.cb.forEach(c=>c.rej(new Error("worker")));me.cb.clear()}})();
  me.ready.catch(()=>{if(W===me)kill()});return me.ready}
/* pamięć podręczna krótkich nagrań (słówka) */
const CACHE=new Map();
const INF=new Map;/* synteza w toku – to samo zdanie nie liczy się dwa razy */
function synth(v,text,ls,bg){const key=v+"|"+ls+"|"+text;if(CACHE.has(key))return Promise.resolve(CACHE.get(key));if(INF.has(key))return INF.get(key);
  const pr=synth0(v,text,ls,key,false,bg);INF.set(key,pr);const off=()=>INF.delete(key);pr.then(off,off);return pr}
/* 8.62: gdy silnik padnie (np. „Aborted(OOM)” w espeak) – nowy worker i jeszcze raz; drugi raz nie wyszło → fragment pominięty, czytanie idzie dalej */
async function synth0(v,text,ls,key,again,bg){await boot(v);const me=W;if(!me)throw new Error("stop");let r;
  try{r=await new Promise((res,rej)=>{const id=++me.id;me.cb.set(id,{res,rej});me.w.postMessage({t:"syn",id,text,ls})})}
  catch(e){if(e&&e.message==="stop")throw e;if(W===me)kill("restart");if(again)return {pcm:new Float32Array(0),sr:22050};return synth0(v,text,ls,key,true,bg)}
  if(!bg&&text.length<=80)mem(key,r);if(r.pcm.length)keep(key,r);return r}
function mem(key,r){CACHE.set(key,r);if(CACHE.size>150)CACHE.delete(CACHE.keys().next().value)}
/* 8.61: całe teksty (newsy dnia) przygotowane zawczasu, zaraz po starcie aplikacji – potem czytanie bez przerw.
   Gotowe nagrania trzymane w pamięci jako 16-bitowe (połowa miejsca), kolejno po jednym fragmencie, żeby nie blokować bieżącego czytania */
const PRE=new Map;let PL=null;
const pack=r=>{const a=r.pcm,o=new Int16Array(a.length);for(let i=0;i<a.length;i++){const x=a[i];o[i]=(x>1?1:x<-1?-1:x)*32767}return {i16:o,sr:r.sr}};
const unpack=q=>{const o=new Float32Array(q.i16.length);for(let i=0;i<o.length;i++)o[i]=q.i16[i]/32767;return {pcm:o,sr:q.sr}};
function synthP(v,text,ls){const key=v+"|"+ls+"|"+text,q=PRE.get(key);if(q)return Promise.resolve(unpack(q));if(CACHE.has(key))return Promise.resolve(CACHE.get(key));
  if(AK&&AK.has(key)){USER++;return load(key).then(r=>{if(r){if(text.length<=80)mem(key,r);return r}return synth(v,text,ls)}).finally(()=>USER--)}
  USER++;return synth(v,text,ls).finally(()=>USER--)}
function preload(texts,o,onp){const v=o.voice,ls=o.ls||1,keys=[];texts.forEach(ps=>ps.forEach(p=>chunks(p).forEach(c=>keys.push(c))));
  const me={want:new Set(keys.map(c=>v+"|"+ls+"|"+c))};PL=me;[...PRE.keys()].forEach(k=>{if(!me.want.has(k))PRE.delete(k)});
  (async()=>{let n=0;for(const c of keys){if(PL!==me)return;const key=v+"|"+ls+"|"+c;
      if(!PRE.has(key)){try{const r=await synth(v,c,ls);if(PL===me||PL.want.has(key))PRE.set(key,pack(r))}catch(e){return}await new Promise(x=>setTimeout(x,20))}
      n++;onp&&onp(n,keys.length)}})()}
function ready(parts,o){const v=o.voice,ls=o.ls||1,ks=parts.flatMap(p=>chunks(p));return ks.length?ks.filter(c=>PRE.has(v+"|"+ls+"|"+c)).length/ks.length:1}
/* ---------- 8.65: nagrania zapisane na stałe (IndexedDB „a”) – raz przygotowane słowo gra od razu, też offline.
   Kompresja Opus (WebCodecs, ~3 KB na sekundę mowy); bez WebCodecs – μ-law 16 kHz. */
let AK=null,AKP=null,USER=0;
const aKeys=()=>AKP||(AKP=tx("readonly",s=>s.getAllKeys(),"a").then(k=>{AK=new Set(k||[]);return AK},()=>{AK=new Set;return AK}));
const resample=(a,from,to)=>{if(from===to)return a;const n=Math.max(1,Math.round(a.length*to/from)),o=new Float32Array(n),k=from/to;
  for(let i=0;i<n;i++){const x=i*k,j=x|0,f=x-j;o[i]=(a[j]||0)*(1-f)+(a[j+1]||0)*f}return o};
const OPUS={codec:"opus",sampleRate:24000,numberOfChannels:1};
let OPOK=null;const opusOk=()=>OPOK||(OPOK=(async()=>{try{return !!(window.AudioEncoder&&window.AudioDecoder&&(await AudioEncoder.isConfigSupported(Object.assign({bitrate:24000},OPUS))).supported&&(await AudioDecoder.isConfigSupported(OPUS)).supported)}catch(e){return false}})());
async function enc(r){if(await opusOk()){const pcm=resample(r.pcm,r.sr,24000),f=[];let err=null;
    const e=new AudioEncoder({output:c=>{const a=new Uint8Array(c.byteLength);c.copyTo(a);f.push(a)},error:x=>err=x});
    e.configure(Object.assign({bitrate:24000},OPUS));e.encode(new AudioData({format:"f32-planar",sampleRate:24000,numberOfFrames:pcm.length,numberOfChannels:1,timestamp:0,data:pcm}));
    await e.flush();e.close();if(err)throw err;return {c:"opus",n:pcm.length,f}}
  const pcm=resample(r.pcm,r.sr,16000),b=new Uint8Array(pcm.length);
  for(let i=0;i<pcm.length;i++){let x=Math.max(-1,Math.min(1,pcm[i]));const sg=x<0?0x80:0;x=Math.log1p(255*Math.abs(x))/Math.log1p(255);b[i]=sg|Math.round(x*127)}
  return {c:"mu",sr:16000,b}}
async function dec(q){if(q.c==="mu"){const o=new Float32Array(q.b.length);for(let i=0;i<o.length;i++){const v=q.b[i],m=(Math.pow(256,(v&127)/127)-1)/255;o[i]=v&0x80?-m:m}return {pcm:o,sr:q.sr}}
  const out=[];let sr=24000,err=null;const d=new AudioDecoder({output:a=>{sr=a.sampleRate;const f=new Float32Array(a.numberOfFrames);a.copyTo(f,{planeIndex:0,format:"f32-planar"});out.push(f);a.close()},error:x=>err=x});
  d.configure(OPUS);let ts=0;for(const a of q.f){d.decode(new EncodedAudioChunk({type:"key",timestamp:ts,data:a}));ts+=20000}await d.flush();d.close();if(err)throw err;
  const n=out.reduce((s,a)=>s+a.length,0),pcm=new Float32Array(Math.min(n,Math.ceil(q.n*sr/24000)+64));let o=0;for(const a of out){if(o>=pcm.length)break;pcm.set(a.subarray(0,pcm.length-o),o);o+=a.length}
  return {pcm,sr}}
const qsize=q=>q.c==="mu"?q.b.length:q.f.reduce((s,a)=>s+a.length,0);
function keep(key,r){aKeys().then(K=>{if(K.has(key))return;K.add(key);return enc(r).then(q=>{try{const st=JSON.parse(localStorage.getItem("glos:ab")||"[0,0]");st[0]++;st[1]+=qsize(q);localStorage.setItem("glos:ab",JSON.stringify(st))}catch(e){}return tx("readwrite",s=>s.put(q,key),"a")}).catch(()=>K.delete(key))}).catch(()=>{})}
const load=key=>tx("readonly",s=>s.get(key),"a").then(q=>q?dec(q):null).catch(()=>null);
/* teksty → klucze nagrań; [tekst,1] = tylko pierwsze zdanie (długie teksty – reszta nagrywa się w trakcie czytania) */
const keysOf=(items,o)=>{const v=o.voice,ls=o.ls||1,out=[];for(const it of items){const t=Array.isArray(it)?it[0]:it,c=chunks(t);(Array.isArray(it)&&it[1]?c.slice(0,1):c).forEach(x=>out.push([v+"|"+ls+"|"+x,x]))}return out};
/* nagrywanie w tle: po jednym fragmencie, ustępuje miejsca czytaniu i stuknięciom; prep(...,{front}) – te najpierw */
let PQ=[],PRUN=false,PON=null;const PSTAT={done:0,all:0};
function prep(items,o,onp,opt){const v=o.voice,ls=o.ls||1;PON=onp||PON;
  aKeys().then(K=>{const nk=keysOf(items,o).filter(([k])=>!K.has(k));const seen=new Set(nk.map(x=>x[0]));
    const rest=PQ.filter(x=>!seen.has(x[0])&&x[2]===v&&x[3]===ls);const add=nk.map(x=>[x[0],x[1],v,ls]);
    PQ=opt&&opt.front?add.concat(rest):rest.concat(add);const m=new Set;PQ=PQ.filter(x=>!m.has(x[0])&&m.add(x[0]));
    PSTAT.all=PSTAT.done+PQ.length;run()})}
async function run(){if(PRUN)return;PRUN=true;try{const K=await aKeys();
    while(PQ.length){if(PLAY||USER||DL){await new Promise(r=>setTimeout(r,400));continue}
      const [k,c,v,ls]=PQ.shift();if(!K.has(k)){try{await synth(v,c,ls,true)}catch(e){if(e&&e.message==="stop"){PQ=[];break}}}
      PSTAT.done++;PON&&PON(PSTAT.done,PSTAT.all);await new Promise(r=>setTimeout(r,15))}}
  finally{PRUN=false;PON&&PON(PSTAT.done,PSTAT.all,true)}}
/* sprzątanie: nagrania, których aplikacja już nie użyje (stare newsy, inny głos albo tempo) */
async function purge(keepKeys){const K=await aKeys(),gone=[...K].filter(k=>!keepKeys.has(k));if(!gone.length)return 0;
  await tx("readwrite",s=>{gone.forEach(k=>s.delete(k))},"a");gone.forEach(k=>K.delete(k));
  try{const st=JSON.parse(localStorage.getItem("glos:ab")||"[0,0]"),avg=st[0]?st[1]/st[0]:0;st[0]=K.size;st[1]=Math.round(avg*K.size);localStorage.setItem("glos:ab",JSON.stringify(st))}catch(e){}return gone.length}
async function wipe(){PQ=[];await tx("readwrite",s=>s.clear(),"a").catch(()=>{});const K=await aKeys();K.clear();CACHE.clear();localStorage.setItem("glos:ab","[0,0]")}
const stored=()=>{let st=[0,0];try{st=JSON.parse(localStorage.getItem("glos:ab")||"[0,0]")}catch(e){}return {n:AK?AK.size:st[0],bytes:st[1],queue:PQ.length,done:PSTAT.done,all:PSTAT.all,run:PRUN}};
const isStored=(items,o)=>{if(!AK)return 0;const ks=keysOf(items,o);return ks.length?ks.filter(([k])=>AK.has(k)).length/ks.length:1};
/* ---------- odtwarzanie ---------- */
let AC=null,PLAY=null;
/* iPhone: bez tego przełącznik wyciszenia wycisza też lektora (Web Audio = dźwięk „otoczenia”) */
const ctx=()=>{try{if(navigator.audioSession&&navigator.audioSession.type!=="playback")navigator.audioSession.type="playback"}catch(e){}if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume().catch(()=>{});return AC};
/* 8.62: espeak-ng (wasm) zawiesza się po znaku interpunkcyjnym przed myślnikiem („, —”, „. —”, „: —” – typowe w newsach);
   myślniki zamieniamy na przecinki i zbijamy powtórzone znaki – wymowa ta sama */
const LN={a:"эй",b:"би",c:"си",d:"ди",e:"и",f:"эф",g:"джи",h:"эйч",i:"ай",j:"джей",k:"кей",l:"эл",m:"эм",n:"эн",o:"оу",p:"пи",q:"кью",r:"ар",s:"эс",t:"ти",u:"ю",v:"ви",w:"дабл ю",x:"экс",y:"уай",z:"зед"};
const LD=[["you","ю"],["sch","ш"],["sh","ш"],["ch","ч"],["th","т"],["ph","ф"],["ck","к"],["qu","кв"],["oo","у"],["ee","и"],["ea","и"],["ou","ау"],["ow","оу"],["ai","эй"],["ay","эй"],["kh","х"],["zh","ж"],["ts","ц"],["ya","я"],["yu","ю"],["yo","ё"]];
const LS1={a:"а",b:"б",c:"к",d:"д",e:"е",f:"ф",g:"г",h:"х",i:"и",j:"дж",k:"к",l:"л",m:"м",n:"н",o:"о",p:"п",q:"к",r:"р",s:"с",t:"т",u:"у",v:"в",w:"в",x:"кс",y:"и",z:"з"};
/* łacinka w rosyjskim tekście (Apple, VPN) przełącza espeak na angielski i go wywraca – przepisujemy na cyrylicę; skróty literami */
const latRu=w=>{if(w.length<=5&&w===w.toUpperCase()&&w.length>1)return w.toLowerCase().split("").map(c=>LN[c]||"").join("-");
  let x=w.toLowerCase().replace(/['’]/g,""),o="";x=x.replace(/e$/,"")||x;
  for(let i=0;i<x.length;){const d=LD.find(([k])=>x.startsWith(k,i));if(d){o+=d[1];i+=d[0].length;continue}const c=x[i];
    o+=c==="c"&&/[eiy]/.test(x[i+1]||"")?"с":c==="y"&&i===x.length-1?"и":LS1[c]||"";i++}return o};
const clean=t=>String(t).replace(/https?:\S+|www\.\S+/g,"").replace(/[A-Za-z][A-Za-z'’]*/g,latRu).replace(/[—–―]/g,",").replace(/\s*([,.:;!?…])(?:\s*,)+/g,"$1").replace(/^[\s,]+/,"").replace(/\s+/g," ").trim();
const chunks=t=>clean(t).split(/(?<=[.!?…;])\s+/).flatMap(s=>{if(s.length<=220)return [s];const out=[];let cur="";s.split(/(?<=,)\s+/).forEach(p=>{if(cur&&cur.length+p.length>200){out.push(cur);cur=p}else cur=cur?cur+" "+p:p});if(cur)out.push(cur);return out}).filter(s=>/[0-9A-Za-zА-Яа-яЁё]/.test(s));
function stop(){if(PLAY){const p=PLAY;p.dead=true;p.srcs.forEach(s=>{try{s.stop()}catch(e){}});p.tm.forEach(clearTimeout);PLAY=null}}
/* say: czyta cały tekst bez przerw (fragmenty ustawione jeden za drugim w Web Audio); done() po końcu; fail(err) gdy silnik nie działa.
   o.parts – lista zdań zamiast tekstu, o.onPart(k) – gdy zaczyna się zdanie k */
function say(text,o,done,fail){stop();const v=o.voice,ls=o.ls||1,me={dead:false,srcs:[],tm:[]};PLAY=me;const ac=ctx();
  const segs=(o.parts||[text]).flatMap((t,k)=>chunks(t).map(c=>({c,k})));
  if(!segs.length){done&&done();return}
  /* 8.65: „od pierwszego zdania” – gdy pierwsze zdanie nie jest gotowe, zaczyna od jego krótkiego początku (do przecinka) */
  if(o.fast&&segs[0].c.length>70){const key=v+"|"+ls+"|"+segs[0].c;if(!PRE.has(key)&&!CACHE.has(key)&&!(AK&&AK.has(key))){const c=segs[0].c,i=c.indexOf(", ",24);
    if(i>0&&i<c.length-20)segs.splice(0,1,{c:c.slice(0,i+1),k:segs[0].k},{c:c.slice(i+2),k:segs[0].k})}}
  const jobs=[],job=i=>jobs[i]||(jobs[i]=synthP(v,segs[i].c,ls)),sleep=ms=>new Promise(res=>me.tm.push(setTimeout(res,ms)));
  (async()=>{try{let t=0,last=-1;
      for(let i=0;i<segs.length;i++){const r=await job(i);if(me.dead)return;if(i+1<segs.length)job(i+1).catch(()=>{});
        const now=ac.currentTime;if(t<now+.03)t=now+.03;
        if(r.pcm.length){const b=ac.createBuffer(1,r.pcm.length,r.sr);b.copyToChannel?b.copyToChannel(r.pcm,0):b.getChannelData(0).set(r.pcm);
          const s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);s.start(t);me.srcs.push(s);s.onended=()=>{const q=me.srcs.indexOf(s);if(q>=0)me.srcs.splice(q,1)};
          const k=segs[i].k;if(o.onPart&&k!==last){last=k;me.tm.push(setTimeout(()=>{if(!me.dead)o.onPart(k)},Math.max(0,(t-now)*1000)))}
          t+=b.duration}
        /* do ~15 s naprzód – czyta dalej także przy wygaszonym ekranie */
        const w=(t-ac.currentTime-15)*1000;if(w>0)await sleep(w);if(me.dead)return}
      const w=(t-ac.currentTime)*1000;if(w>0)await sleep(w);if(me.dead)return;
      if(PLAY===me)PLAY=null;done&&done()}
    catch(e){if(me.dead)return;if(PLAY===me)PLAY=null;fail?fail(e):done&&done()}})()}
window.SlovoLektor={VOICES,RT_KB,VOICE_KB,have,hasRt,hasVoice,download,remove,say,preload,ready,stop,prep,purge,wipe,stored,isStored,keysOf,init:aKeys,warm:v=>boot(v).then(()=>true,()=>false),
  busy:()=>DL?DL.v:null,playing:()=>!!PLAY,unlock:()=>{try{ctx()}catch(e){}}};
})();
