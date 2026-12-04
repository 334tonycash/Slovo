// 8.65: głos bez czekania – nagrania przygotowane w tle i zapisane na stałe (Opus w IndexedDB), sprzątanie nieużywanych – OK / BŁĄD
// Pliki silnika i głosu jak w glos.js: GLOS_DIR na porcie 8811
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const U=process.env.GLOS_URL||'http://localhost:8790/index.html',G='http://localhost:8811/',GD=process.env.GLOS_DIR||'/tmp/slovo-glos';
const gs=http.createServer((q,r)=>{const f=path.join(GD,path.basename(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Length':fs.statSync(f).size});fs.createReadStream(f).pipe(r)}).listen(8811);
(async()=>{const b=await chromium.launch({args:["--autoplay-policy=no-user-gesture-required"]});const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({fullPage:true,path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v865_'+n+'.png'});
const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:'dark',hasTouch:true});
await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com|googleapis/,r=>r.abort());
await ctx.addInitScript(G=>{window.SLOVO_LEKTOR={rt:G,voice:()=>G+"voice.onnx"};if(sessionStorage.getItem("i"))return;sessionStorage.setItem("i",1);
  if(!localStorage.getItem('intro:done')){localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({voice:"piper",pvoice:"dmitri"}))}},G);
const open=async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(300);return p};
/* czas od stuknięcia do startu dźwięku */
const tapLatency=async(p,sel)=>{await p.evaluate(()=>{window.__t1=0;const o=AudioBufferSourceNode.prototype.start;if(!window.__hk){window.__hk=1;AudioBufferSourceNode.prototype.start=function(){if(!window.__t1&&this.buffer&&this.buffer.duration>.2)window.__t1=performance.now();return o.apply(this,arguments)}}});
  const t0=await p.evaluate(s=>{window.__t1=0;const t=performance.now();document.querySelector(s).click();return t},sel);
  await p.waitForFunction(()=>window.__t1>0,null,{timeout:20000}).catch(()=>{});return Math.round(await p.evaluate(t=>window.__t1?window.__t1-t:99999,t0))};
try{
let p=await open();
await p.evaluate(()=>window.SlovoLektor.download("dmitri"));
ok("Opus dostępny w przeglądarce (WebCodecs)",await p.evaluate(async()=>!!window.AudioEncoder&&(await AudioEncoder.isConfigSupported({codec:"opus",sampleRate:24000,numberOfChannels:1,bitrate:24000})).supported));
await p.close();
/* pierwsze uruchomienie z głosem: jednorazowo „wszystko” – kolejka obejmuje całe słownictwo */
p=await open();
await p.waitForFunction(()=>window.SlovoLektor.stored().all>3000,null,{timeout:30000}).catch(()=>{});
const st0=await p.evaluate(()=>window.SlovoLektor.stored());
ok("Pierwszy raz: w kolejce całe słownictwo aplikacji",st0.all>3000,JSON.stringify(st0));
const t0=Date.now();await p.waitForFunction(()=>window.SlovoLektor.stored().n>=30,null,{timeout:120000}).catch(()=>{});
const st1=await p.evaluate(()=>window.SlovoLektor.stored());
ok("Nagrania zapisują się w tle",st1.n>=30,JSON.stringify(st1)+" w "+Math.round((Date.now()-t0)/1000)+" s");
ok("Mało miejsca na nagranie (Opus)",st1.n&&st1.bytes/st1.n<12000,Math.round(st1.bytes/Math.max(1,st1.n))+" B na nagranie");
const rec=await p.evaluate(()=>new Promise(res=>{const r=indexedDB.open("slovo-glos");r.onsuccess=()=>{const t=r.result.transaction("a").objectStore("a").openCursor();t.onsuccess=()=>{const c=t.result;res(c?{k:c.key,c:c.value.c}:null)}}}));
ok("Nagranie w bazie jako Opus",rec&&rec.c==="opus",JSON.stringify(rec));
/* temat: otwarty → jego słówka nagrywają się najpierw */
await p.evaluate(()=>{location.hash="ekonomia"});await p.waitForTimeout(1500);
const w=await p.evaluate(()=>{const b=document.querySelector('[data-say]');return b&&b.dataset.say});
await p.waitForFunction(w=>window.SlovoLektor.isStored([w],{voice:"dmitri",ls:1})===1,w,{timeout:90000}).catch(()=>{});
ok("Otwarty temat – jego słówka gotowe najpierw",await p.evaluate(w=>window.SlovoLektor.isStored([w],{voice:"dmitri",ls:1})===1,w),w);
const lat1=await tapLatency(p,'[data-say]');
ok("Stuknięcie w gotowe słowo – dźwięk od razu",lat1<350,lat1+" ms");
/* przemycony „stary” wpis (inny głos) – po restarcie ma zniknąć */
await p.evaluate(()=>new Promise(res=>{const r=indexedDB.open("slovo-glos");r.onsuccess=()=>{const t=r.result.transaction("a","readwrite");t.objectStore("a").put({c:"mu",sr:16000,b:new Uint8Array(10)},"irina|1|Старая запись.");t.oncomplete=res}}));
await p.evaluate(()=>localStorage.setItem("glos:all","1"));
await p.close();
/* restart: nagrania zostały; słowo gra od razu, zanim silnik się uruchomi */
p=await open();
await p.evaluate(()=>{location.hash="ekonomia"});await p.waitForTimeout(700);
const lat2=await tapLatency(p,'[data-say]');
ok("Po ponownym uruchomieniu – zapisane słowo od razu, bez czekania na silnik",lat2<350,lat2+" ms");
await p.waitForTimeout(2500);
const gone=await p.evaluate(()=>new Promise(res=>{const r=indexedDB.open("slovo-glos");r.onsuccess=()=>{const q=r.result.transaction("a").objectStore("a").get("irina|1|Старая запись.");q.onsuccess=()=>res(!q.result)}}));
ok("Nieużywane nagrania usunięte przy starcie",gone);
const st2=await p.evaluate(()=>window.SlovoLektor.stored());
ok("Potem tylko treści dnia i otwarte tematy (nie całe słownictwo)",st2.all<3000,JSON.stringify(st2));
/* ustawienia */
await p.evaluate(()=>{location.hash="ustawienia/tts"});await p.waitForTimeout(900);
ok("Ustawienia: Bez czekania (Otwarte tematy / Wszystko), stan nagrań, Długie teksty",await p.evaluate(()=>!!document.querySelector('#sg-lkPrep button[data-v="topic"][aria-pressed="true"]')&&!!document.querySelector('#sg-lkLong button[data-v="first"][aria-pressed="true"]')&&/Gotowe nagrania: \d+/.test(document.getElementById('lkst').textContent)));
await shot(p,"settings");
await p.click('[data-act="lkall"]');await p.waitForTimeout(1500);
ok("„Nagraj wszystko teraz” – w kolejce znów całe słownictwo",await p.evaluate(()=>window.SlovoLektor.stored().all>3000&&localStorage.getItem("glos:all")!=="1"));
/* długi tekst „od pierwszego zdania”: start przed nagraniem całego pierwszego zdania */
const LONG="Сегодня утром в центре города, недалеко от главной площади, прошёл большой митинг, в котором приняли участие тысячи людей. Полиция задержала несколько человек.";
await p.evaluate(()=>{window.__t1=0});
const lat3=await p.evaluate(async T=>{const L=window.SlovoLektor;await L.warm("dmitri");let t1=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(!t1&&this.buffer&&this.buffer.duration>.2)t1=performance.now();return o.apply(this,arguments)};
  const t=performance.now();L.say(T,{voice:"dmitri",ls:1.07,fast:true},()=>{},()=>{});for(let i=0;i<200&&!t1;i++)await new Promise(r=>setTimeout(r,50));L.stop();return t1?Math.round(t1-t):99999},LONG);
const lat4=await p.evaluate(async T=>{const L=window.SlovoLektor;let t1=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){if(!t1&&this.buffer&&this.buffer.duration>.2)t1=performance.now();return o.apply(this,arguments)};
  const t=performance.now();L.say(T.replace("Сегодня","Вчера"),{voice:"dmitri",ls:1.07},()=>{},()=>{});for(let i=0;i<200&&!t1;i++)await new Promise(r=>setTimeout(r,50));L.stop();return t1?Math.round(t1-t):99999},LONG);
ok("Długi tekst od pierwszego zdania – szybszy start",lat3<lat4,"od początku zdania "+lat3+" ms, całe zdanie "+lat4+" ms");
await p.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();gs.close();console.log(fails?`\n${fails} błędów`:"\nWszystko OK");process.exit(fails?1:0)})();
