// 8.58: synchronizacja – logowanie kodem (atrapa Google), token po ponownym uruchomieniu, pierwsza synchronizacja; Słuchanie: cały news, odtwarzacz na kartce – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v858_'+n+'.png'});
const DAY=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
/* atrapa Google: logowanie kodem + Dysk (appDataFolder) */
const G={file:null,calls:[],tokOk:true};
const google=async ctx=>{const H={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'};
  await ctx.route('https://oauth2.googleapis.com/**',async rt=>{const u=rt.request().url(),f=new URLSearchParams(rt.request().postData()||"");G.calls.push(u.replace(/^.*googleapis\.com/,"")+" "+f.get("grant_type"));
    if(/device\/code/.test(u)){await rt.fulfill({status:200,headers:H,body:JSON.stringify({device_code:"dc1",user_code:"ABCD-EFGH",verification_url:"https://www.google.com/device",expires_in:1800,interval:5})});return}
    if(f.get("grant_type")==="refresh_token"&&!G.tokOk){await rt.fulfill({status:400,headers:H,body:JSON.stringify({error:"invalid_grant"})});return}
    if(f.get("client_id")!=="tv-id"||f.get("client_secret")!=="tv-sec"){await rt.fulfill({status:401,headers:H,body:JSON.stringify({error:"invalid_client"})});return}
    await rt.fulfill({status:200,headers:H,body:JSON.stringify(Object.assign({access_token:"at-"+Date.now(),expires_in:3600},f.get("grant_type")!=="refresh_token"?{refresh_token:"rt1"}:{}))})});
  await ctx.route('https://www.googleapis.com/**',async rt=>{const q=rt.request(),u=q.url();G.calls.push(q.method()+" "+u.replace(/^.*googleapis\.com/,"").slice(0,40));
    if(!/^Bearer at-/.test(q.headers()['authorization']||"")){await rt.fulfill({status:401,headers:H,body:"{}"});return}
    if(q.method()==="GET"&&/\/files\?/.test(u)){await rt.fulfill({status:200,headers:H,body:JSON.stringify({files:G.file?[{id:"f1",name:"slovo-sync.json"}]:[]})});return}
    if(q.method()==="GET"&&/alt=media/.test(u)){await rt.fulfill({status:200,headers:H,body:JSON.stringify(G.file)});return}
    const body=q.postData()||"";G.file=JSON.parse(/^--/.test(body)?body.split(/\r\n\r\n/)[2].split(/\r\n--/)[0]:body);await rt.fulfill({status:200,headers:H,body:JSON.stringify({id:"f1"})})})};
const page=async(ls,ctx)=>{ctx=ctx||await b.newContext({viewport:{width:430,height:900},colorScheme:'dark',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com/,r=>r.abort());await google(ctx);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(ls=>{window.SLOVO_SYNC_CFG={tv:"tv-id",tvSecret:"tv-sec"};if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v)))},ls);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||700)};
try{
/* --- logowanie kodem --- */
let p=await page({"tst:x":JSON.stringify("telefon")});
await go(p,'ustawienia/sync');await p.click('[data-act="on"]');await p.waitForTimeout(1200);
ok("Okno z kodem do wpisania na google.com/device",await p.evaluate(()=>/ABCD-EFGH/.test((document.querySelector('.devcode')||{}).textContent||"")&&/google\.com\/device/.test(document.querySelector('.ovl').textContent)));
await shot(p,"kod");
await p.waitForFunction(()=>localStorage['sync:on']==="true",null,{timeout:15000}).catch(()=>{});
await p.waitForTimeout(2500);
ok("Po zgodzie w Google: połączono, token odświeżania zapisany",await p.evaluate(()=>localStorage['sync:on']==="true"&&JSON.parse(localStorage['sync:rt'])==="rt1"&&!document.querySelector('.ovl:not(.closing)')));
ok("Dane wysłane na Dysk",!!(G.file&&G.file.keys&&G.file.keys["tst:x"]),G.calls.slice(-4).join(" | "));
ok("Token odświeżania i token nie trafiają na Dysk",G.file&&!G.file.keys["sync:rt"]&&!G.file.keys["sync:tok"]);
ok("Status: zsynchronizowano",/Zsynchronizowano|przed chwilą|min/.test(await p.textContent('#syncst')),await p.textContent('#syncst'));
await shot(p,"polaczone");
/* ponowne uruchomienie – synchronizuje się samo, bez logowania */
G.calls=[];await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(1500);
ok("Po ponownym uruchomieniu – synchronizacja bez logowania",G.calls.some(c=>/^GET \/drive\/v3\/files\?/.test(c))&&!G.calls.some(c=>/device\/code/.test(c)),G.calls.join(" | "));
/* token wygasł – odświeżenie z tokenu odświeżania */
await p.evaluate(()=>{localStorage['sync:tok']=JSON.stringify({tok:"old",exp:Date.now()-1000})});G.calls=[];await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(1500);
ok("Wygasły token → nowy z tokenu odświeżania",G.calls.some(c=>/\/token refresh_token/.test(c))&&G.calls.some(c=>/^GET \/drive/.test(c)),G.calls.join(" | "));
/* odebranie dostępu – prośba o ponowne połączenie */
G.tokOk=false;await p.evaluate(()=>{localStorage['sync:tok']=JSON.stringify({tok:"old",exp:Date.now()-1000})});await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await go(p,'ustawienia/sync',300);await p.click('[data-act="now"]');await p.waitForTimeout(1500);
ok("Odebrany dostęp → „Logowanie wygasło” i „Połącz ponownie”",/Logowanie wygasło/.test(await p.textContent('main'))&&!!(await p.$('[data-act="on"]')),await p.textContent('#syncst'));
G.tokOk=true;
await p.ctx.close();
/* --- drugie urządzenie: pierwsza synchronizacja nie nadpisuje danych z chmury --- */
G.file.keys["tst:x"]=[JSON.stringify("telefon"),Date.now()-864e5];
p=await page({"tst:x":JSON.stringify("tablet-nowe"),"sync:mt":{"tst:x":Date.now()}});
await go(p,'ustawienia/sync');await p.click('[data-act="on"]');await p.waitForFunction(()=>localStorage['sync:on']==="true",null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(2500);
ok("Nowe urządzenie: przy pierwszej synchronizacji wygrywa chmura",await p.evaluate(()=>JSON.parse(localStorage['tst:x']))==="telefon",await p.evaluate(()=>localStorage['tst:x']));
/* zamknięcie okna z kodem = anulowanie */
await p.evaluate(()=>{localStorage['sync:on']="false"});await go(p,'ustawienia');await go(p,'ustawienia/sync');
await p.click('[data-act="on"]');await p.waitForTimeout(800);await p.click('.ovl .scrim');await p.waitForTimeout(1200);
ok("Zamknięcie okna z kodem – bez połączenia",await p.evaluate(()=>localStorage['sync:on']!=="true"));
await p.ctx.close();

/* --- Słuchanie: cały news (bez skracania), skracanie po włączeniu --- */
{const src=fs.readFileSync(path.join(__dirname,'../www/app.js'),'utf8');const S={};
  const f=src.match(/const SL_SKIP=[^\n]*\n/)[0]+src.match(/const slText=[^\n]*\n/)[0]+src.match(/function slShort[\s\S]*?\n  const t=out[^\n]*\n/)[0];
  const TW_RE=/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g;const slText=new Function("S","TW_RE",f+";return slText")(S,TW_RE);
  const para=i=>"Это предложение номер "+i+" о событиях в Москве и других городах России сегодня. ".repeat(3);const paras=Array.from({length:12},(_,i)=>para(i));
  const full=slText(paras);S.slCut=true;const cut=slText(paras);
  ok("Cały news – bez skracania",full.length>2100&&/номер 11/.test(full),full.length+" znaków");
  ok("„Krótsze newsy” – tylko początek",cut.length<=700&&cut.length>=260,cut.length+" znaków")}

/* --- odtwarzacz na kartce A4 --- */
const txt="Первое предложение. Второе предложение. Третье предложение. Четвёртое предложение. Пятое предложение.";
const art={id:"k1",src:"Meduza",link:"https://meduza.io/news/k1",title:"Новость",pd:Date.now(),text:txt};
p=await page({"sl:today":{day:DAY,list:[art],t:Date.now()}});
await p.evaluate(()=>{window.__said=[];const ss=window.speechSynthesis;ss.speak=u=>{window.__said.push(u.text);setTimeout(()=>u.onend&&u.onend(),150)};ss.cancel=()=>{}});
await go(p,'nadzis/s0',800);ok("Kartka nie otwiera się sama",await p.evaluate(()=>!document.getElementById('kart')&&!!document.getElementById('slp')));
await p.click('#slkart2');await p.waitForFunction(()=>!!document.getElementById('kart'),null,{timeout:5000}).catch(()=>{});
ok("Kartka A4: odtwarzacz (od początku, wstecz, start/pauza, dalej)",await p.evaluate(()=>["kp0","kpb","kpp","kpf"].every(i=>!!document.getElementById(i))&&document.getElementById('kpi').textContent==="1 / 5"),await p.evaluate(()=>(document.getElementById('kpi')||{}).textContent));
await shot(p,"kartka");
await p.click('#kpp');await p.waitForTimeout(1300);
ok("Start: czyta cały tekst jednym ciągiem",await p.evaluate(t=>window.__said.length===1&&window.__said[0]===t,txt),await p.evaluate(()=>window.__said.join(" | ")));
await p.evaluate(()=>{window.__said=[]});await p.click('#kpp');await p.waitForTimeout(1300);
ok("Można słuchać jeszcze raz (bez limitu)",await p.evaluate(()=>window.__said.length)===1);
await p.evaluate(()=>{window.__said=[];const ss=window.speechSynthesis;ss.speak=u=>{window.__said.push(u.text)}});
await p.click('#kpf');await p.waitForTimeout(250);ok("Dalej → zdanie 2",await p.evaluate(()=>window.__said[0].startsWith("Второе предложение. Третье")&&document.getElementById('kpi').textContent==="2 / 5"),await p.evaluate(()=>window.__said.join("|")));
await p.click('#kpf');await p.waitForTimeout(250);await p.click('#kpb');await p.waitForTimeout(250);ok("Wstecz → zdanie 2",await p.evaluate(()=>document.getElementById('kpi').textContent==="2 / 5"&&window.__said[window.__said.length-1].startsWith("Второе предложение.")));
await p.click('#kpp');await p.waitForTimeout(200);ok("Pauza",await p.evaluate(()=>document.getElementById('kpp').getAttribute('aria-label')==="Odsłuchaj"));
await p.click('#kp0');await p.waitForTimeout(200);ok("Od początku → 1 / 5",await p.evaluate(()=>document.getElementById('kpi').textContent==="1 / 5"));
await p.ctx.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok(errs.length?"Błędy JS":"Brak błędów JS",!errs.length,errs.slice(0,5).join(" | "));
await b.close();console.log(fails?fails+" BŁĄD":"WSZYSTKO OK")})();
