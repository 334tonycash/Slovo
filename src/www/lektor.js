/* Slovo 8.55 – naturalny głos lektora bez internetu (Piper: sieć neuronowa ONNX + fonetyzacja espeak-ng).
   Pliki pobierane raz (silnik ~29 MB z jsDelivr, głos ~63 MB z Hugging Face) i trzymane w IndexedDB „slovo-glos”.
   Synteza w Web Workerze, żeby aplikacja nie zamierała. Odtwarzanie zdanie po zdaniu przez Web Audio. */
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
function db(){return DB||(DB=new Promise((res,rej)=>{try{const r=indexedDB.open("slovo-glos",1);r.onupgradeneeded=()=>r.result.createObjectStore("f");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}}).catch(e=>{DB=null;throw e}))}
const tx=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{const t=d.transaction("f",mode),q=fn(t.objectStore("f"));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error)}));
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
function kill(){if(W){try{W.w.terminate()}catch(e){}W.cb.forEach(f=>f.rej(new Error("stop")));W=null}}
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
async function synth(v,text,ls){const key=v+"|"+ls+"|"+text;if(CACHE.has(key))return CACHE.get(key);await boot(v);const me=W;if(!me)throw new Error("stop");
  const r=await new Promise((res,rej)=>{const id=++me.id;me.cb.set(id,{res,rej});me.w.postMessage({t:"syn",id,text,ls})});
  if(text.length<=80){CACHE.set(key,r);if(CACHE.size>150)CACHE.delete(CACHE.keys().next().value)}return r}
/* kolejne zdanie przygotowane zawczasu (bez przerwy między zdaniami); trzymamy kilka ostatnich */
const PRE=new Map;
function synthP(v,text,ls){const key=v+"|"+ls+"|"+text;if(PRE.has(key))return PRE.get(key);return synth(v,text,ls)}
function pre(text,o){const v=o.voice,ls=o.ls||1;chunks(text).forEach(c=>{const key=v+"|"+ls+"|"+c;if(PRE.has(key)||CACHE.has(key))return;
  const pr=synth(v,c,ls);pr.catch(()=>PRE.delete(key));PRE.set(key,pr);if(PRE.size>8)PRE.delete(PRE.keys().next().value)})}
/* ---------- odtwarzanie ---------- */
let AC=null,PLAY=null;
/* iPhone: bez tego przełącznik wyciszenia wycisza też lektora (Web Audio = dźwięk „otoczenia”) */
const ctx=()=>{try{if(navigator.audioSession&&navigator.audioSession.type!=="playback")navigator.audioSession.type="playback"}catch(e){}if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==="suspended")AC.resume().catch(()=>{});return AC};
const chunks=t=>String(t).replace(/\s+/g," ").trim().split(/(?<=[.!?…;])\s+/).flatMap(s=>{if(s.length<=220)return [s];const out=[];let cur="";s.split(/(?<=,)\s+/).forEach(p=>{if(cur&&cur.length+p.length>200){out.push(cur);cur=p}else cur=cur?cur+" "+p:p});if(cur)out.push(cur);return out}).filter(s=>/[0-9A-Za-zА-Яа-яЁё]/.test(s));
function stop(){if(PLAY){PLAY.dead=true;try{PLAY.src&&PLAY.src.stop()}catch(e){}PLAY=null}}
/* say: czyta cały tekst; done() po końcu; fail(err) gdy silnik nie działa (wtedy aplikacja użyje głosu telefonu) */
function say(text,o,done,fail){stop();const v=o.voice,ls=o.ls||1,parts=chunks(text),me={dead:false,src:null};PLAY=me;const ac=ctx();
  if(!parts.length){done&&done();return}
  const jobs=parts.map(()=>null),job=i=>jobs[i]||(jobs[i]=synthP(v,parts[i],ls));
  (async()=>{try{for(let i=0;i<parts.length;i++){const r=await job(i);if(me.dead)return;if(i+1<parts.length)job(i+1).catch(()=>{});
        if(r.pcm.length){const b=ac.createBuffer(1,r.pcm.length,r.sr);b.copyToChannel?b.copyToChannel(r.pcm,0):b.getChannelData(0).set(r.pcm);
          const s=ac.createBufferSource();s.buffer=b;s.connect(ac.destination);me.src=s;await new Promise(res=>{s.onended=res;s.start()});if(me.dead)return}}
      if(PLAY===me)PLAY=null;done&&done()}
    catch(e){if(me.dead)return;if(PLAY===me)PLAY=null;fail?fail(e):done&&done()}})()}
window.SlovoLektor={VOICES,RT_KB,VOICE_KB,have,hasRt,hasVoice,download,remove,say,pre,stop,warm:v=>boot(v).then(()=>true,()=>false),
  busy:()=>DL?DL.v:null,playing:()=>!!PLAY,unlock:()=>{try{ctx()}catch(e){}}};
})();
