// 8.55: naturalny głos (Piper) i notatka rysikiem w Słuchaniu dnia – OK / BŁĄD
// Pliki silnika i głosu z lokalnego serwera: GLOS_DIR (ort.wasm.min.js, ort-wasm-simd.wasm, piper_phonemize.*, voice.onnx, voice.onnx.json) na porcie 8811
const {chromium}=require('playwright');const http=require('http');
const U=process.env.GLOS_URL||'http://localhost:8790/index.html',G='http://localhost:8811/',fs=require('fs'),path=require('path'),GD=process.env.GLOS_DIR||'/tmp/slovo-glos';
const gs=http.createServer((q,r)=>{const f=path.join(GD,path.basename(q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
  r.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Length':fs.statSync(f).size});fs.createReadStream(f).pipe(r)}).listen(8811);
(async()=>{const b=await chromium.launch({args:["--autoplay-policy=no-user-gesture-required"]});const errs=[];
const ok=(n,c,info)=>console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""));
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/glos_'+n+'.png'});
const page=async(set,ls)=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:'dark',hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([s,ls,G])=>{window.SLOVO_LEKTOR={rt:G,voice:()=>G+"voice.onnx"};localStorage.setItem('intro:done','true');if(s)localStorage.setItem('settings',JSON.stringify(s));Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v)))},[set,ls,G]);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);p.ctx=ctx;return p};
const go=async(p,h,w=900)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w)};
try{
/* --- głos --- */
{const p=await page({});await go(p,'ustawienia/tts');
  ok("Wymowa: wybór głosu i lista głosów naturalnych",await p.evaluate(()=>!!document.querySelector('[data-r="voice"][data-v="piper"]')&&document.querySelectorAll('[data-act="lkpick"]').length===4));
  ok("Przed pobraniem – informacja o rozmiarze",/do pobrania – ok\. 9\d MB/.test(await p.textContent('[data-act="lkpick"][data-v="dmitri"]')));
  await p.click('[data-act="lkpick"][data-v="dmitri"]');await p.waitForTimeout(400);await shot(p,"confirm");
  await p.click('#lkyes');
  await p.waitForFunction(()=>window.SlovoLektor.hasVoice("dmitri"),null,{timeout:60000}).catch(()=>{});
  ok("Głos pobrany i zapisany",await p.evaluate(()=>window.SlovoLektor.hasVoice("dmitri")));
  await p.waitForTimeout(6000);
  ok("Po pobraniu: wybrany, z ✓",await p.evaluate(()=>document.querySelector('[data-act="lkpick"][data-v="dmitri"]').getAttribute('aria-pressed')==="true"));
  ok("Informacja: działa bez internetu",/Naturalny głos „Dmitri”/.test(await p.textContent('main')));
  await shot(p,"settings");
  await p.evaluate(()=>{window.__ac=0;const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(){window.__ac++;return o.apply(this,arguments)}});
  await p.click('[data-act="tts"]');await p.waitForFunction(()=>window.__ac>0,null,{timeout:20000}).catch(()=>{});
  ok("„Posłuchaj” czyta naturalnym głosem",await p.evaluate(()=>window.__ac>0));
  await go(p,'ekonomia',1500);await p.evaluate(()=>{window.__ac=0});const sb=await p.$('[data-say]');
  if(sb){await sb.click();await p.waitForFunction(()=>window.__ac>0,null,{timeout:20000}).catch(()=>{})}
  ok("🔊 przy słówku też naturalnym głosem",await p.evaluate(()=>window.__ac>0));
  /* Słuchanie: nagranie newsa gotowe zawczasu, czytanie jednym ciągiem (fragmenty jeden za drugim) */
  const DY=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),TX="Сегодня в Москве прошёл большой митинг. Тысячи людей вышли на улицы города. Полиция задержала несколько человек.";
  await p.evaluate(([d,t])=>localStorage.setItem('sl:today',JSON.stringify({day:d,list:[{id:"p1",src:"Meduza",link:"https://meduza.io/news/p",title:"Т",pd:Date.now(),text:t,full:1}],t:Date.now()})),[DY,TX]);
  await go(p,'nadzis/s0',500);
  await p.waitForFunction(t=>window.SlovoLektor.ready(t.split(/(?<=[.!?…])\s+/),{voice:"dmitri",ls:1})===1,TX,{timeout:60000}).catch(()=>{});
  ok("Nagranie newsa przygotowane zawczasu",await p.evaluate(t=>window.SlovoLektor.ready(t.split(/(?<=[.!?…])\s+/),{voice:"dmitri",ls:1}),TX)===1);
  await p.evaluate(()=>{window.__st=[];const o=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(t){if(this.buffer&&this.buffer.duration>.2)window.__st.push([t,this.buffer.duration]);return o.apply(this,arguments)}});
  const t0=Date.now();await p.click('#slp');await p.waitForFunction(()=>window.__st.length>=3,null,{timeout:5000}).catch(()=>{});
  ok("Start od razu, wszystkie zdania ustawione jedno za drugim",await p.evaluate(()=>window.__st.length===3&&window.__st.every((x,i)=>!i||Math.abs(x[0]-(window.__st[i-1][0]+window.__st[i-1][1]))<.01)),(Date.now()-t0)+" ms, "+JSON.stringify(await p.evaluate(()=>window.__st.map(x=>x.map(y=>+y.toFixed(2))))));
  await p.waitForTimeout(3600);const pr=await p.evaluate(()=>+getComputedStyle(document.querySelector('#slp')).getPropertyValue('--p'));ok("Kółko zapełnia się w trakcie czytania",pr>15&&pr<=100,String(pr));
  await p.click('#slp');await p.waitForTimeout(300);ok("Pauza zatrzymuje",await p.evaluate(()=>!window.SlovoLektor.playing()));
  /* 8.62: zdania, na których espeak padał („, —”, łacinka) – czyta wszystkie po kolei bez awarii */
  const bad=await p.evaluate(async()=>{const L=window.SlovoLektor,out=[];for(const t of ["«Это не первый случай», — заявил он.","Это. — Тест.","Компания Apple и сервис YouTube, VPN.","Обычное предложение после них."])
    out.push(await new Promise(res=>L.say(t,{voice:"dmitri",ls:1},()=>res("ok"),e=>res("FAIL "+(e&&e.message)))));return out});
  ok("Myślniki i łacinka nie wywracają naturalnego głosu",bad.every(x=>x==="ok"),bad.join(" | "));
  await go(p,'ustawienia/tts');await p.click('[data-act="lkdel"]');await p.waitForTimeout(300);await p.click('#cyes');await p.waitForTimeout(800);
  ok("Usuń pobrane głosy",await p.evaluate(()=>!window.SlovoLektor.hasVoice("dmitri")&&window.SlovoLektor.have().length===0));
  await p.ctx.close()}
/* --- Słuchanie: kartka rysikiem --- */
const DAY=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const art={id:"t1",src:"Meduza",link:"https://meduza.io/news/x",title:"Тестовая новость",pd:Date.now(),text:"Сегодня в Москве прошёл большой митинг. Тысячи людей вышли на улицы города. Полиция задержала несколько человек."};
const GK="AIzaSyTEST_0123456789abcdefghijklmnop",LS={"sl:today":{day:DAY,list:[art],t:Date.now()},"ai:cfg":{gkey:GK}};
/* atrapa Gemini: obraz kartki (inlineData) → odczytany tekst; porównanie z oryginałem → ocena */
const gem=async p=>p.route('https://generativelanguage.googleapis.com/**',async rt=>{const j=JSON.parse(rt.request().postData()),parts=j.contents.flatMap(c=>c.parts),img=parts.some(x=>x.inlineData&&x.inlineData.mimeType==="image/jpeg"&&x.inlineData.data.length>100),u=parts.map(x=>x.text||"").join("\n");
  const out=img?"В Москве был митинг. Тысячи людей вышли на улицу.":/Oryginał:/.test(u)?"**Dobrze:** митинг w Moskwie.\n- Pominąłeś: zatrzymania.":"ok";
  await rt.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify({candidates:[{content:{parts:[{text:out}]}}]})})});
for(const withAI of [true,false]){const ls=Object.assign({},LS);if(!withAI)delete ls["ai:cfg"];const p=await page({slMode:"pen"},ls);await gem(p);
  let gReq=null;await p.route('https://inputtools.google.com/**',async rt=>{gReq=JSON.parse(rt.request().postData());await rt.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify(["SUCCESS",gReq.requests.map((x,i)=>["id"+i,["строка "+(i+1)]])])})});
  await go(p,'nadzis/s0',1500);
  ok((withAI?"[AI] ":"[Google] ")+"Tryb rysika: najpierw zwykły ekran newsa",await p.evaluate(()=>!document.getElementById('kart')&&!!document.getElementById('slp')));
  await p.click('#slk');await p.waitForFunction(()=>!!document.getElementById('kart'),null,{timeout:5000}).catch(()=>{});
  ok((withAI?"[AI] ":"[Google] ")+"„Pisz na kartce A4” otwiera kartkę",await p.evaluate(()=>!!document.getElementById('kart')&&location.hash==="#pismo/kartka"));
  const cv=await p.$('#kcv'),bb=await cv.boundingBox();
  for(let line=0;line<2;line++)for(let w=0;w<3;w++){const y=bb.y+90+line*45,x=bb.x+40+w*90;await p.mouse.move(x,y);await p.mouse.down();for(let i=1;i<=8;i++)await p.mouse.move(x+i*7,y+(i%2?-10:6));await p.mouse.up()}
  await p.waitForTimeout(900);await shot(p,"kartka");await p.click('#kx');await p.waitForTimeout(1300);
  ok("Po zamknięciu kartki – ekran newsa (bez ponownego otwierania)",await p.evaluate(()=>location.hash==="#nadzis/s0"&&!document.getElementById('kart')&&!!document.getElementById('slk')));
  ok("Tusz zapisany w sl:ink, nie w Kartkach A4",await p.evaluate(()=>{const o=JSON.parse(localStorage['sl:ink']||'{}');return !!(o.t1&&o.t1[0].st.length===6)&&!(JSON.parse(localStorage['hw:notes']||'[]')).length}));
  ok("Miniatura kartki i „Rozpoznaj pismo”",await p.evaluate(()=>!!document.querySelector('#slkart img')&&!!document.getElementById('slocr')));
  await p.click('#slocr');await p.waitForFunction(()=>!document.getElementById('slnote').hidden&&document.getElementById('slnote').value,null,{timeout:15000}).catch(()=>{});
  const txt=await p.inputValue('#slnote');
  if(withAI)ok("AI odczytuje pismo z obrazu kartki",/митинг/.test(txt),txt);
  else{ok("Bez AI: rozpoznawanie Google z ruchów rysika, 2 linie",gReq&&gReq.requests.length===2&&/строка 1\nстрока 2/.test(txt),gReq?gReq.requests.length+" / "+JSON.stringify(txt):"brak zapytania");
    ok("Google: kreski w formacie [[x…],[y…]]",gReq&&gReq.requests[0].ink.length===3&&gReq.requests[0].ink[0].length===2&&gReq.requests[0].language==="ru")}
  await p.click('#slshow');await p.waitForTimeout(800);
  ok("Porównanie z oryginałem (podkreślone słowa)",await p.evaluate(()=>!!document.querySelector('.slorig .slhit')),await p.evaluate(()=>(document.querySelector('.slhit')||{}).textContent));
  if(withAI){ok("Przycisk „Ocena AI”",await p.evaluate(()=>!!document.getElementById('slai')));await p.click('#slai');await p.waitForTimeout(1200);
    ok("Ocena AI się pokazuje i zapisuje",await p.evaluate(()=>/Pominąłeś/.test(document.getElementById('slaibox').textContent)&&/Pominąłeś/.test(JSON.parse(localStorage['sl:notes']).t1.ai)));await shot(p,"ocena")}
  await p.evaluate(()=>{history.back()});await p.waitForTimeout(600);
  await p.ctx.close()}
}catch(e){console.log("BŁĄD wyjątek: "+e.message)}
ok(errs.length?"Błędy JS":"Brak błędów JS",!errs.length,errs.slice(0,5).join(" | "));
gs.close();await b.close()})();
