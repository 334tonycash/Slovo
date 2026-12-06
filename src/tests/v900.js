// 9.0: Słuchanie dnia (przełączniki tekstu i tłumaczenia, osobna talia ze słuchania, przycisk kartki, Odczytaj ponownie, Wyczyść z cofnięciem, bez liczników),
// kartka na cały ekran z ochroną przed dłonią, próbki głosów, nowy wygląd gier, ikona powiadomień – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v900_'+n+'.png'});
const TX="Президент выступил с речью. Эксперты обсуждают новые меры. Решение примут завтра.";
const page=async(set,o={})=>{const ctx=await b.newContext({viewport:{width:o.w||430,height:o.h||900},colorScheme:'light',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com|googleapis|inputtools|rhasspy|githubusercontent/,r=>r.abort());
  if(o.tr)await ctx.route(/translate\.googleapis\.com/,r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify([[["Prezydent wygłosił przemówienie. ","x"]]])}));
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(([s,tx])=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify(s));
    const d=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/864e5);
    localStorage.setItem('sl:today',JSON.stringify({day:d,list:[{id:"p1",src:"Meduza",link:"https://meduza.io/news/p",title:"Речь президента",pd:Date.now(),text:tx,full:1}],t:Date.now()}))},[Object.assign({v868:true,voice:"sys"},set),TX]);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(600);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||900)};
const day=p=>p.evaluate(()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/864e5));
try{
/* --- Słuchanie dnia: odtwarzacz i przyciski --- */
let p=await page({slMode:"pen"},{tr:true});await go(p,'nadzis/s0',1200);
ok("Bez licznika odsłuchań i zdań",await p.evaluate(()=>!document.getElementById('slcnt')&&!/Odsłuchano|Najpierw posłuchaj|Zdanie \d+ z/.test(document.getElementById('dy')?.textContent||document.body.textContent)));
ok("Obok Play przycisk kartki (zamiast pełnego ekranu)",await p.evaluate(()=>!!document.querySelector('#slk .ic')&&!document.getElementById('slfs')&&/Pisz na kartce/.test(document.getElementById('slk').getAttribute('aria-label'))));
ok("Bez przycisku „Pisz na kartce A4”",await p.evaluate(()=>!/Pisz na kartce A4/.test(document.body.textContent)&&!document.getElementById('slkart2')));
ok("Przycisk „Pokaż tekst newsa”",await p.evaluate(()=>document.getElementById('slshow').textContent.trim()==="Pokaż tekst newsa"&&document.getElementById('slorig').hidden));
await p.click('#slshow');await p.waitForTimeout(500);
ok("Tekst newsa się pokazuje, przycisk – „Ukryj tekst newsa”",await p.evaluate(()=>!document.getElementById('slorig').hidden&&!!document.querySelector('.slorig .tw')&&document.getElementById('slshow').textContent.trim()==="Ukryj tekst newsa"));
await p.click('#sltr');await p.waitForTimeout(900);
ok("Tłumaczenie się pokazuje",await p.evaluate(()=>{const x=document.getElementById('sltrpl');return !x.hidden&&/Prezydent/.test(x.textContent)&&document.getElementById('sltr').getAttribute('aria-pressed')==="true"}));
await p.click('#sltr');await p.waitForTimeout(200);
ok("Drugie stuknięcie chowa tłumaczenie",await p.evaluate(()=>document.getElementById('sltrpl').hidden&&document.getElementById('sltr').getAttribute('aria-pressed')==="false"));
await p.click('#sltr');await p.waitForTimeout(200);ok("Trzecie – pokazuje znowu (bez ponownego tłumaczenia)",await p.evaluate(()=>!document.getElementById('sltrpl').hidden&&/Prezydent/.test(document.getElementById('sltrpl').textContent)));
/* słowo z tekstu newsa → ☆ → Fiszki ze słuchania dnia */
await p.click('.slorig .sn .tw');await p.waitForTimeout(700);
ok("Słowo z tekstu: okienko z „Do fiszek” i ☆",await p.evaluate(()=>!!document.getElementById('nwadd')&&!!document.getElementById('nwmark')));
await p.click('#nwmark');await p.waitForTimeout(300);
const D=await day(p);
const st=await p.evaluate(d=>({sf:JSON.parse(localStorage.sfd||"{}")[d],nf:JSON.parse(localStorage.nfd||"{}")[d]}),D);
ok("Oznaczone słowo trafia do osobnej talii ze słuchania (nie do newsów czytanych)",!!st.sf&&st.sf.w.length===1&&!st.nf,JSON.stringify(st));
await p.click('#nwadd');await p.waitForTimeout(500);
ok("„Do fiszek” dodaje do talii „Z newsów”",await p.evaluate(()=>JSON.parse(localStorage.newsdeck||"[]").length===1));
await p.click('#slshow');await p.waitForTimeout(250);ok("„Ukryj tekst newsa” chowa tekst",await p.evaluate(()=>document.getElementById('slorig').hidden));
await go(p,'nadzis/sluch',1000);
ok("Lista Słuchania: „Fiszki ze słuchania dnia”",await p.evaluate(()=>!!document.querySelector('[data-sf]')&&/Fiszki ze słuchania dnia/.test(document.body.textContent)));
await shot(p,"lista");
await p.click('[data-sf]');await p.waitForTimeout(1200);
ok("Fiszki ze słuchania otwierają się jak temat",await p.evaluate(()=>/^#sf-\d+/.test(location.hash)&&/Fiszki ze słuchania/.test(document.body.textContent)),await p.evaluate(()=>location.hash));
/* kartka: odczyt ponowny i czyszczenie z cofnięciem */
await p.evaluate(()=>{localStorage.setItem('sl:ink',JSON.stringify({p1:[{st:[[[.2,.2],[.3,.25],[.4,.2]]],sm:["k2"],bl:[],next:0}]}));
  const n=JSON.parse(localStorage.getItem('sl:notes')||'{}');n.p1=Object.assign({},n.p1,{note:"Президент выступил",by:"ai",ed:1});localStorage.setItem('sl:notes',JSON.stringify(n))});
const nk=await p.evaluate(()=>Object.keys(localStorage).filter(k=>/^sl:/.test(k)));
await go(p,'nadzis/s0',1200);
ok("Po odczycie: „Odczytaj ponownie” i „Wyczyść”",await p.evaluate(()=>/Odczytaj ponownie/.test(document.getElementById('slocr')?.textContent||"")&&!!document.getElementById('slclr')),JSON.stringify(nk));
await p.click('#slocr');await p.waitForTimeout(500);
ok("Poprawiony tekst – pytanie przed nadpisaniem",await p.evaluate(()=>/Odczytać kartkę od nowa/.test(document.body.textContent)&&!!document.getElementById('cyes')));
await p.click('[data-close]');await p.waitForTimeout(500);
await shot(p,"pen");
await p.click('#slclr');await p.waitForTimeout(500);await p.click('#cyes');await p.waitForTimeout(600);
ok("Wyczyść: kartka i tekst usunięte",await p.evaluate(()=>!JSON.parse(localStorage.getItem('sl:ink')||'{}').p1&&!(JSON.parse(localStorage.getItem('sl:notes')||'{}').p1||{}).note&&!document.getElementById('slclr')));
ok("Toast z „Cofnij”",await p.evaluate(()=>!!document.querySelector('#toast.show .tundo')));
await p.click('#toast .tundo');await p.waitForTimeout(500);
ok("Cofnij przywraca kartkę i tekst",await p.evaluate(()=>!!JSON.parse(localStorage.getItem('sl:ink')||'{}').p1&&(JSON.parse(localStorage.getItem('sl:notes')||'{}').p1||{}).note==="Президент выступил"&&!!document.getElementById('slclr')));
/* kartka: pełny ekran i ochrona przed dłonią */
await p.click('#slk');await p.waitForTimeout(1200);
ok("Przycisk kartki otwiera kartkę",await p.evaluate(()=>!!document.getElementById('kart')));
const blocked=await p.evaluate(async()=>{const o=document.getElementById('kart'),x=document.getElementById('kx');
  o.dispatchEvent(new PointerEvent('pointermove',{pointerType:'pen',bubbles:true}));
  x.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true,cancelable:true,width:20,height:20}));x.click();
  await new Promise(r=>setTimeout(r,300));return !!document.getElementById('kart')});
ok("Rysik przy ekranie: dotyk dłoni nie zamyka kartki",blocked);
const palm=await p.evaluate(async()=>{await new Promise(r=>setTimeout(r,1000));const x=document.getElementById('kx');
  x.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true,cancelable:true,width:90,height:90}));x.click();
  await new Promise(r=>setTimeout(r,300));return !!document.getElementById('kart')});
ok("Duży dotyk (dłoń) nie wciska przycisków",palm);
const user=await p.evaluate(async()=>{const x=document.getElementById('kx');x.dispatchEvent(new PointerEvent('pointerdown',{pointerType:'touch',bubbles:true,cancelable:true,width:20,height:20}));x.click();
  await new Promise(r=>setTimeout(r,600));return !document.getElementById('kart')});
ok("Zwykłe stuknięcie palcem zamyka kartkę",user);
await p.ctx.close();
/* kartka na tablecie z rysikiem – strona na całą szerokość */
p=await page({slMode:"pen"},{w:800,h:1280});await p.evaluate(()=>localStorage.setItem('hw:pen','true'));await go(p,'nadzis/s0',1000);await p.click('#slk');await p.waitForTimeout(1200);
const kw=await p.evaluate(()=>({cv:document.getElementById('kcv').getBoundingClientRect().width,w:innerWidth}));
ok("Rysik: strona kartki na całą szerokość ekranu",kw.cv>=kw.w-20,JSON.stringify(kw));
await shot(p,"kartka_tablet");
await go(p,'ustawienia/pismo');ok("Ustawienia: Na cały ekran i Ochrona przed przypadkowym dotknięciem",await p.evaluate(()=>!!document.querySelector('[data-sw="hwKFull"]')&&!!document.querySelector('[data-sw="hwKGuard"]')));
await p.ctx.close();
/* próbki głosów */
p=await page({voice:"piper"});const req=[];await p.ctx.route(/rhasspy|githubusercontent/,r=>{req.push(r.request().url());r.abort()});
await go(p,'ustawienia/tts',1200);
ok("Lektor: próbki 4 głosów",await p.evaluate(()=>document.querySelectorAll('.lksmp [data-act="lksample"]').length===4));
await p.click('.lksmp [data-v="ruslan"]');await p.waitForTimeout(1500);
ok("Próbka z galerii głosów (z zapasowym adresem)",req.some(u=>/piper-samples\/samples\/ru\/ru_RU\/ruslan\/medium\/speaker_0\.mp3$/.test(u))&&req.length>=2,req.join(" "));
await p.ctx.close();p=await page({voice:"piper",pvoice:"ruslan"});await p.evaluate(()=>{window.SlovoLektor.hasVoice=v=>v==="ruslan"||v==="dmitri"});await go(p,'ustawienia/tts',1000);
ok("Wybrany głos: ✓ i „wybrany”",await p.evaluate(()=>{const r=document.querySelector('[data-act="lkpick"][data-v="ruslan"]');return !!r&&r.getAttribute('aria-checked')==="true"&&getComputedStyle(r.querySelector('.tick')).visibility==="visible"&&/wybrany/.test(r.textContent)&&!/wybrany/.test(document.querySelector('[data-act="lkpick"][data-v="dmitri"]').textContent)}));
await p.evaluate(()=>{window.speechSynthesis.speak=u=>{};});await p.click('[data-act="tts"]');await p.waitForTimeout(300);
ok("„Posłuchaj: Добрый день” – bez pulsowania",await p.evaluate(()=>{const b=document.querySelector('[data-act="tts"]');return getComputedStyle(b).animationName==="none"}));
await shot(p,"probki");await p.ctx.close();
/* gry */
p=await page({ansMode:"click"});await p.evaluate(()=>{localStorage.setItem('gq:rz:ses',JSON.stringify({n:14,ok:11,streak:3,pend:[],recent:[]}));localStorage.setItem('gq:rz:exam',JSON.stringify({p:85}))});
await go(p,'gry',1000);ok("Gry: kafelki z wynikiem, bez numerów (od 10.0)",await p.evaluate(()=>document.querySelectorAll('.gtile').length===5&&!document.querySelector('.gtile .gn')&&/11\/14 dobrze · egzamin 85%/.test(document.querySelector('[data-h="rzgra"]').textContent)));
await go(p,'rzgra',1000);
ok("Gra: nagłówek z tytułem, wynikami i dwoma przyciskami",await p.evaluate(()=>document.querySelector('.gq2 .gtitle').textContent==="Rozkaz"&&document.querySelectorAll('.gq2 .gstats>div').length===3&&!!document.querySelector('.gq2 #gqgo')&&!!document.querySelector('.gq2 #gqexam')&&!document.querySelector('#gq .sechead')));
await shot(p,"rzgra");
await p.click('#gqgo');await p.waitForTimeout(1200);await p.click('.kopt');await p.waitForTimeout(500);
ok("W grze: „Następne” na całą szerokość",await p.evaluate(()=>{const b=document.getElementById('gqnext'),a=document.getElementById('gqnx');return b.offsetWidth>=a.offsetWidth-2}));
await go(p,'odmiana',1000);ok("Odmiana: ten sam nagłówek gry",await p.evaluate(()=>document.querySelector('.gq2 .gtitle').textContent==="Odmiana"&&!!document.getElementById('oxgo')));
ok("Wersja 9.x lub nowsza",/const VERSION="(9|1\d)\.\d+"/.test(fs.readFileSync(path.join(__dirname,'../www/app.js'),'utf8')));
await p.ctx.close();
/* fiszki: obrót – jeden dźwięk, bez cienia „karty pod spodem”, tył nie prześwituje */
p=await page({sound:true});await p.ctx.addInitScript(()=>{window.__snd=0;[AudioBufferSourceNode,OscillatorNode].forEach(C=>{const P=C.prototype,o=P.start;P.start=function(){window.__snd++;return o.apply(this,arguments)}})});
await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await go(p,'ekonomia',1200);
const tb=await p.$('.tabnav [data-tab="fiszki"],.tabnav [data-t="fiszki"]');if(tb)await tb.click();else await p.evaluate(()=>location.hash='ekonomia/fiszki');await p.waitForTimeout(1200);
await p.evaluate(()=>window.__snd=0);await p.tap('#card');await p.waitForTimeout(700);
ok("Obrót fiszki – jeden dźwięk",await p.evaluate(()=>window.__snd)===1,String(await p.evaluate(()=>window.__snd)));
ok("Obrót fiszki – bez cienia drugiej karty, bez przeskoku",await p.evaluate(()=>{const c=document.getElementById('card');return getComputedStyle(c,'::after').content==="none"&&!/1\.2|1\.3/.test(getComputedStyle(c.querySelector('.fc-inner')).transitionTimingFunction)&&getComputedStyle(c.querySelector('.fc-face')).backfaceVisibility==="hidden"}));
await p.ctx.close();
/* powiadomienia: ikona С z klinem, bez emoji */
const ic=fs.readFileSync(path.join(__dirname,'../android/res/drawable/ic_notif.xml'),'utf8');
ok("Ikona powiadomień: odręczne С (od 10.0)",/Zeszyt/.test(ic)&&/fillColor="#FFFFFFFF"/.test(ic)&&!/strokeWidth/.test(ic));
const nt=fs.readFileSync(path.join(__dirname,'../www/data/powiadomienia.js'),'utf8');
ok("Treści powiadomień bez emoji",!/[\u{1F000}-\u{1FAFF}☀-➿⌀-⏿]/u.test(nt));
ok("Kolor powiadomień – atrament (od 10.0)",/-0xd8b848/.test(fs.readFileSync(path.join(__dirname,'../android/smali/pl/oskar/rosyjski/Notif.smali'),'utf8')));
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWSZYSTKO OK");process.exit(fails?1:0)})();
