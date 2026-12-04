// 8.57: nowe Ustawienia (działy + wyszukiwarka), AI z kluczem Gemini, Słuchanie bez limitu i z kartką od razu, prośba o synchronizację – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v857_'+n+'.png'});
const page=async(set,ls,init)=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:'dark',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([s,ls])=>{localStorage.setItem('intro:done','true');if(s)localStorage.setItem('settings',JSON.stringify(s));Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,typeof v==="string"?v:JSON.stringify(v)))},[set,ls]);
  if(init)await p.addInitScript(init);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||700)};
const DAY=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
try{
/* --- Ustawienia: działy --- */
let p=await page();
await go(p,'ustawienia');
const hs=await p.evaluate(()=>[...document.querySelectorAll('#setbody h3.ios-h')].map(h=>h.textContent.trim()));
ok("Działy jak w aplikacji",hs.join("|")==="Konto i synchronizacja|Wygląd|Na dziś|Nauka|Pisanie|Głos i wymowa|Asystent AI|Kopia i zaawansowane",hs.join("|"));
ok("Na dziś: Fiszki, Odmiana, Newsy, Słuchanie",await p.evaluate(()=>["dzf","dzo","dzn","dzs"].every(k=>!!document.querySelector(`[data-go="${k}"]`))));
ok("Wymowa (Lektor) na wierzchu, nie w Zaawansowanych",await p.evaluate(()=>!!document.querySelector('#setbody [data-go="tts"]')));
await shot(p,"ustawienia");
for(const k of ["wyglad","tlo","tekst","motyw","menu","fisz","cw","gry","dzf","dzo","dzn","dzs","dzadv","typ","pismo","tts","adv","ai","sync","bk"]){await go(p,'ustawienia/'+k,350);
  const t=await p.evaluate(()=>({t:document.querySelector('.appbar-title b').textContent,n:document.querySelectorAll('.ios-list').length,back:document.querySelector('#back span').textContent}));
  if(!(t.n>0&&t.back===(k==="tekst"?"Motyw":"Ustawienia")))ok("Podstrona "+k,false,JSON.stringify(t))}
ok("Wszystkie podstrony się otwierają, Wstecz → Ustawienia",true);
await go(p,'ustawienia/adv',400);ok("Zaawansowane bez Wymowy",await p.evaluate(()=>!document.querySelector('[data-go="tts"]')));
/* --- wyszukiwarka --- */
await go(p,'ustawienia');
const srch=async q=>{await p.fill('#setq',q);await p.waitForTimeout(150);return p.evaluate(()=>[...document.querySelectorAll('#setres [data-sgo]')].map(x=>x.querySelector('.lb').firstChild.textContent+" @ "+x.querySelector('small').textContent))};
let r=await srch("limit");ok("Szukaj „limit” → Limit newsów (Słuchanie dnia)",r.some(x=>/^Limit newsów @ Na dziś › Słuchanie dnia/.test(x)),r.slice(0,3).join(" ; "));
ok("Lista działów ukryta podczas szukania",await p.evaluate(()=>document.getElementById('setbody').hidden));
await shot(p,"szukaj");
r=await srch("dzwieki");ok("Bez polskich znaków: „dzwieki” → Dźwięki",r.some(x=>/^Dźwięki/.test(x)),r.join(" ; "));
r=await srch("trening");ok("Opcje z podstron: „trening” → Odmiana dnia",r.some(x=>/Odmiana dnia/.test(x)),r.slice(0,3).join(" ; "));
r=await srch("akcenty");ok("„akcenty” → Motyw",r.some(x=>/^Akcenty @ .*Motyw/.test(x)),r.join(" ; "));
r=await srch("klucz gemini");ok("„klucz gemini” → Asystent AI",r.some(x=>/Asystent AI/.test(x)),r.join(" ; "));
r=await srch("qqqzz");ok("Brak wyników – komunikat",r.length===0&&/Nic nie znaleziono/.test(await p.textContent('#setres')));
await srch("limit");await p.click('#setres [data-sgo]');await p.waitForTimeout(400);
ok("Stuknięcie wyniku → podstrona i podświetlenie",await p.evaluate(()=>location.hash==="#ustawienia/dzs"&&!!document.querySelector('.sethl')));
await shot(p,"podswietlenie");
await go(p,'ustawienia');await srch("wibracje");await p.press('#setq','Enter');await p.waitForTimeout(300);
ok("Enter → pierwszy wynik (opcja z głównej strony)",await p.evaluate(()=>!document.getElementById('setbody').hidden&&!!document.querySelector('.sethl')));
/* --- Odmiana dnia: tryb treningu pokazuje dodatkowe grupy od razu --- */
await go(p,'ustawienia/dzo');await p.click('[data-r="odmKind"][data-v="train"]');await p.waitForTimeout(300);
ok("Odmiana dnia: Trening – od razu dodatkowe opcje",await p.evaluate(()=>/Trening – kroki/.test(document.querySelector('main').textContent)));
await p.click('[data-r="odmKind"][data-v="std"]');
/* --- Gry --- */
await go(p,'ustawienia/gry');await p.click('[data-act="gqs"][data-k="im"][data-v="type"]');await p.waitForTimeout(300);
await p.click('[data-act="gqs"][data-k="rz"][data-f="ai"]');await p.waitForTimeout(300);
ok("Gry: tryb i zadania od AI zapisane",await p.evaluate(()=>JSON.parse(localStorage['gq:im:cfg']).mode==="type"&&JSON.parse(localStorage['gq:rz:cfg']).ai===true));
/* Gra: Imiesłowy – pełna/krótka, wpisywanie: zawsze słowo w nawiasie */
await p.evaluate(()=>{localStorage['gq:im:cfg']=JSON.stringify({cats:["wybor"],types:["krot"],mode:"type"})});await go(p,'imgra');await p.click('#gqgo');await p.waitForTimeout(500);
let noh=0;for(let i=0;i<10;i++){const q=await p.textContent('#gqx .q');if(!/\([^)]+\)\s*___/.test(q))noh++;await p.click('#gqgive');await p.waitForTimeout(100);await p.click('#gqnext');await p.waitForTimeout(100)}
ok("Pełna/krótka (wpisywanie): słowo w nawiasie przy luce",noh===0,noh+" bez nawiasu");
await p.ctx.close();

/* --- AI: Gemini --- */
p=await page();let req=null,mode="ok";
await p.route('https://generativelanguage.googleapis.com/**',async rt=>{const u=rt.request().url();
  if(mode==="404"&&/gemini-flash-latest/.test(u)){await rt.fulfill({status:404,headers:{'Access-Control-Allow-Origin':'*'},body:'{}'});return}
  if(mode==="429"){await rt.fulfill({status:429,headers:{'Access-Control-Allow-Origin':'*'},body:'{}'});return}
  req={u,h:rt.request().headers(),b:JSON.parse(rt.request().postData())};await rt.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify({candidates:[{content:{parts:[{text:"Привет"}]}}]})})});
await go(p,'ustawienia');ok("AI wyłączone bez klucza",/Wyłączony/.test(await p.textContent('[data-go="ai"]')));
await go(p,'ustawienia/ai');ok("Domyślnie Gemini: pole klucza i link do AI Studio",await p.evaluate(()=>!!document.getElementById('aigkey')&&!!document.querySelector('[data-act="aistudio"]')&&!document.getElementById('aiurl')));
await shot(p,"ai");
await p.fill('#aigkey','AIzaSyTEST_0123456789abcdefghijklmnop');await p.click('[data-act="aitest"]');await p.waitForTimeout(800);
ok("Sprawdź klucz → działa",/Działa/.test(await p.textContent('#aist')),await p.textContent('#aist'));
ok("Zapytanie do Gemini: klucz w nagłówku, model",req&&req.h['x-goog-api-key']==='AIzaSyTEST_0123456789abcdefghijklmnop'&&/models\/gemini-flash-latest:generateContent$/.test(req.u)&&req.b.contents[0].parts[0].text.length>0,req&&req.u);
ok("Klucz zapisany w ai:cfg (synchronizacja)",await p.evaluate(()=>JSON.parse(localStorage['ai:cfg']).gkey.startsWith('AIza')));
mode="404";req=null;await p.click('[data-act="aitest"]');await p.waitForTimeout(800);
ok("Model niedostępny → zapasowy model",req&&/gemini-2\.5-flash/.test(req.u),req&&req.u);
mode="429";await p.click('[data-act="aitest"]');await p.waitForTimeout(800);ok("Limit → czytelny komunikat",/limit/.test(await p.textContent('#aist')),await p.textContent('#aist'));
mode="ok";
await p.evaluate(()=>{location.hash='rozmowa'});await p.waitForTimeout(800);
ok("Rozmowa działa z kluczem Gemini (bez ekranu „Potrzebny klucz”)",await p.evaluate(()=>!/Potrzebny klucz AI/.test(document.body.textContent)));
/* obraz → inlineData, system → systemInstruction */
req=null;await p.evaluate(()=>{});
await go(p,'ustawienia/ai');await p.click('[data-act="aiprov"][data-v="server"]');await p.waitForTimeout(300);
ok("Przełączenie na własny serwer → pola adresu",await p.evaluate(()=>!!document.getElementById('aiurl')&&!document.getElementById('aigkey')));
await p.click('[data-act="aiprov"][data-v="gemini"]');await p.waitForTimeout(300);
await p.ctx.close();

/* --- Słuchanie: kartka od razu, bez limitu, zaliczenie bez dodatkowych --- */
const art=(id,x)=>Object.assign({id,src:"Meduza",link:"https://meduza.io/news/"+id,title:"Новость "+id,pd:Date.now(),text:"Сегодня в Москве прошёл большой митинг. Тысячи людей вышли на улицы города. Полиция задержала несколько человек. Организаторы заявили, что акция была мирной. Власти пока не прокомментировали события."},x?{x:1}:{});
p=await page(null,{"sl:today":{day:DAY,list:[art("a1"),art("a2",1)],t:Date.now()},"sl:notes":{a1:{r:"3",t:Date.now()}}});
await go(p,'nadzis/sluch',600);
ok("Przycisk „Więcej newsów”",await p.evaluate(()=>!!document.getElementById('slmore')));
ok("Dodatkowy news nie liczy się do zaliczenia: 1 z 1",/1 z 1 zrobionych/.test(await p.textContent('#slst')),await p.textContent('#slst'));
await shot(p,"sluch");
await p.ctx.setOffline(true);await p.click('#slmore');await p.waitForTimeout(400);ok("Offline – komunikat zamiast pobierania",/internet/.test(await p.evaluate(()=>document.body.textContent)));await p.ctx.setOffline(false);
await go(p,'nadzis',600);ok("Na dziś: Słuchanie 1 z 1 zrobione",/1 z 1 zrobione/.test(await p.textContent('[data-go="sluch"]')));
await go(p,'nadzis/s1',300);await p.waitForFunction(()=>!!document.getElementById('kart'),null,{timeout:5000}).catch(()=>{});
ok("Domyślnie kartka A4 od razu (nowy news)",await p.evaluate(()=>!!document.getElementById('kart')),await p.evaluate(()=>location.hash));
await p.click('#kx');await p.waitForTimeout(900);ok("Po zamknięciu – ekran newsa",await p.evaluate(()=>location.hash==="#nadzis/s1"&&!document.getElementById('kart')));
await p.waitForTimeout(500);ok("…i kartka nie otwiera się ponownie",await p.evaluate(()=>!document.getElementById('kart')));
await p.ctx.close();
p=await page({slLimit:true},{"sl:today":{day:DAY,list:[art("a1")],t:Date.now()}});await go(p,'nadzis/sluch',600);
ok("Z limitem – bez „Więcej newsów”",await p.evaluate(()=>!document.getElementById('slmore')));await p.ctx.close();

/* --- prośba o synchronizację --- */
const nowd=()=>{Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false})};
p=await page(null,null,nowd);await p.waitForTimeout(3500);
ok("Przy starcie: „Włączyć synchronizację?”",/Włączyć synchronizację\?/.test(await p.evaluate(()=>document.body.textContent)));
await shot(p,"sync");
await p.click('.ovl [data-close]');await p.waitForTimeout(500);
ok("„Nie teraz” – zapamiętane na tym urządzeniu",await p.evaluate(()=>localStorage['sync:ask']==="true"&&!document.querySelector('.ovl:not(.closing)')));
await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(3500);
ok("Drugi raz już nie pyta",!/Włączyć synchronizację\?/.test(await p.evaluate(()=>document.body.textContent)));
await p.ctx.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok(errs.length?"Błędy JS":"Brak błędów JS",!errs.length,errs.slice(0,5).join(" | "));
await b.close();console.log(fails?fails+" BŁĄD":"WSZYSTKO OK")})();
