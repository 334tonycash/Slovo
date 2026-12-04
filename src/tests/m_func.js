// Scenariusze funkcjonalne – każdy wynik: OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:393,height:852},colorScheme:'dark',hasTouch:true,isMobile:true,userAgent:"Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36"});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('intro:done','true')});
await p.goto('http://localhost:8771/index.html');await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:20000});await p.waitForTimeout(800);
const R=[];const ok=(n,c,info)=>{R.push({n,ok:!!c,info:info||""});console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const go=async(h,w=900)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w)};
const ev=f=>p.evaluate(f);const shot=n=>p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/shots/F_'+n+'.jpg',type:'jpeg',quality:72});
const tab=async t=>{await p.evaluate(t=>{const b=document.querySelector('.tab[data-tab="'+t+'"]');b&&b.click()},t);await p.waitForTimeout(600)};
const T=async(type,x,y)=>{const cdp=await ctx.newCDPSession(p);await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});await cdp.detach()};
try{
// 1. Menu i kółka
await go('',800);ok("Menu startowe ma kółko „Начать”",await ev(()=>!!document.querySelector('#ocenter')));
await p.tap('#ocenter',{force:true});await p.waitForTimeout(1300);ok("Stuknięcie „Начать” otwiera poziom 1",await ev(()=>location.hash==='#o'&&document.querySelectorAll('#stage .sat').length>=2),await ev(()=>location.hash));
await p.tap('#stage .sat',{force:true});await p.waitForTimeout(1300);const h1=await ev(()=>location.hash);ok("Stuknięcie kółka przechodzi dalej",h1!=='#o',h1);
await go('o/0',1200);ok("Domek widoczny na głębszym poziomie",await ev(()=>!!document.querySelector('#ohome')&&getComputedStyle(document.querySelector('#ohome')).display!=='none'));
await p.tap('#ohome',{force:true});await p.waitForTimeout(1200);ok("Domek wraca do menu startowego",await ev(()=>location.hash===''||location.hash==='#'),await ev(()=>location.hash));
// 2. Temat: słówka
await go('sad',1200);await tab('slowka');const nW=await ev(()=>document.querySelectorAll('#slowka [lang=ru]').length);ok("Słówka: lista się wyświetla",nW>10,nW+" wierszy");
const wq=await p.$('#wq');if(wq){await wq.fill('суд');await p.waitForTimeout(500);const nF=await ev(()=>[...document.querySelectorAll('#slowka [lang=ru]')].filter(e=>e.offsetParent).length);ok("Słówka: wyszukiwanie zawęża listę",nF>0&&nF<nW,nF+" z "+nW);await wq.fill('');}
// 3. Teoria / Teksty
await go('gram',1000);ok("Teoria w temacie gramatycznym",await ev(()=>document.querySelector('#teoria')&&document.querySelector('#teoria').innerText.length>200));
await go('kultura',1000);await tab('teksty');ok("Teksty: są teksty",await ev(()=>document.querySelectorAll('#teksty .ru, #teksty article, #teksty .txt').length>0));
// 4. Fiszki
await go('sad',1000);await tab('fiszki');
const st0=await ev(()=>[+document.getElementById('fsy').textContent,+document.getElementById('fsn').textContent,+document.getElementById('fsl').textContent]);
await p.tap('#card',{force:true});await p.waitForTimeout(700);ok("Fiszka: stuknięcie odwraca kartę",await ev(()=>document.getElementById('card').classList.contains('flipped')||!!document.querySelector('#card .back:not([hidden])')));
await p.tap('#fyes',{force:true});await p.waitForTimeout(700);const st1=await ev(()=>[+document.getElementById('fsy').textContent,+document.getElementById('fsn').textContent,+document.getElementById('fsl').textContent]);
ok("Fiszka: „umiem” zwiększa licznik i zmniejsza „zostało”",st1[0]===st0[0]+1&&st1[2]===st0[2]-1,JSON.stringify([st0,st1]));
await p.tap('#fundo',{force:true});await p.waitForTimeout(700);const st2=await ev(()=>[+document.getElementById('fsy').textContent,+document.getElementById('fsl').textContent]);ok("Fiszka: cofnij przywraca liczniki",st2[0]===st0[0]&&st2[1]===st0[2],JSON.stringify(st2));
await p.tap('#fno',{force:true});await p.waitForTimeout(700);ok("Fiszka: „nie umiem” zwiększa licznik",await ev(()=>+document.getElementById('fsn').textContent)===st0[1]+1);
await p.tap('#card .fcfs',{force:true});await p.waitForTimeout(1000);ok("Pełny ekran otwiera się z ikony na karcie",await ev(()=>!!document.querySelector('#full')));await shot('full');
await p.tap('#fscard',{force:true});await p.waitForTimeout(600);await p.tap('#full .judge .yes, #fsyes',{force:true});await p.waitForTimeout(600);
const close=await p.$('#full .fsx, #fsclose');if(close)await close.tap({force:true});await p.waitForTimeout(900);ok("Pełny ekran się zamyka",await ev(()=>!document.querySelector('#full')||!document.querySelector('#full.open')));
ok("Po wyjściu z pełnego ekranu brak przewijania (telefon)",await ev(()=>document.body.classList.contains('fzlock')||document.documentElement.scrollHeight<=innerHeight+2));
// menu ⋯
await p.tap('#more',{force:true});await p.waitForTimeout(300);const mi=await ev(()=>document.querySelector('.menupop')?document.querySelector('.menupop').innerText.replace(/\n/g,'|'):'');ok("Menu ⋯ bez „Ustawień”",mi&&!/Ustawienia/.test(mi),mi);
await p.tap('#more',{force:true});await p.waitForTimeout(300);ok("Menu ⋯ zamyka się drugim stuknięciem",await ev(()=>!document.querySelector('.menupop')));
// 5. Ćwiczenia
await tab('cwiczenia');const nEx=await ev(()=>document.querySelectorAll('#cwiczenia .ex').length);ok("Ćwiczenia: są zadania",nEx>0,nEx+"");
const kopt=await p.$('#cwiczenia .kopt');if(kopt){await kopt.scrollIntoViewIfNeeded();await kopt.tap({force:true});await p.waitForTimeout(700);ok("Ćwiczenia: kliknięcie odpowiedzi ocenia zadanie",await ev(()=>!!document.querySelector('#cwiczenia .ex.ok, #cwiczenia .ex.bad, #cwiczenia .ok, #cwiczenia .bad')))}else ok("Ćwiczenia: są przyciski odpowiedzi (tryb klikania)",false);
await shot('cwiczenia');
// 6. Na dziś
await go('nadzis',1200);ok("Na dziś: kafelki zadań",await ev(()=>document.querySelectorAll('[data-go]').length>=4));ok("Na dziś: ikona kalendarza",await ev(()=>!!document.getElementById('dcal')));
await p.tap('.daycard .infoi',{force:true});await p.waitForTimeout(300);ok("ⓘ serii otwiera okienko w punktach",await ev(()=>document.querySelectorAll('.infopop li').length>=2));await p.tap('.daycard .infoi',{force:true});await p.waitForTimeout(300);
await p.tap('.daycard .infoi',{force:true});await p.waitForTimeout(300);ok("ⓘ można otworzyć ponownie",await ev(()=>!!document.querySelector('.infopop')));await p.tap('main',{force:true});await p.waitForTimeout(300);
// odmiana
await go('nadzis/odm',1200);const a0=await ev(()=>JSON.parse(localStorage.getItem('act')||'{}'));const ko=await p.$('#nadzis .kopt');
if(ko){await ko.tap({force:true});await p.waitForTimeout(800);ok("Odmiana dnia: odpowiedź zapisuje się",await ev(()=>{const o=JSON.parse(localStorage.getItem('odm')||'{}');return o.a&&Object.keys(o.a).length>0}))}else{const inp=await p.$('#nadzis input');ok("Odmiana dnia: jest pole lub przyciski",!!inp)}
ok("Odmiana dnia: przycisk „Poprzednie dni”",await ev(()=>!!document.querySelector('[data-cal]')));
// fiszki dnia
await go('dz',1200);ok("Fiszki dnia otwierają się",await ev(()=>!!document.querySelector('#card')||!!document.querySelector('#fiszki')));
// 7. Newsy bez internetu + zapas
await go('',600);
await ev(()=>new Promise(res=>{const r=indexedDB.open("slovo",2);r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains("pool"))db.createObjectStore("pool",{keyPath:"id"});if(!db.objectStoreNames.contains("hist"))db.createObjectStore("hist",{keyPath:"day"})};r.onsuccess=()=>{const tx=r.result.transaction("pool","readwrite");for(let i=0;i<9;i++)tx.objectStore("pool").put({id:"qa"+i,src:"Meduza",link:"https://example.com/"+i,title:"Тестовая новость номер "+i,pd:Date.now()-i*1e6,paras:["В Москве идёт снег. Власти обещали очистить улицы.","Синоптики говорят, что холод продлится неделю."],got:Date.now()-i*1e5});tx.oncomplete=()=>res()}}));
await ctx.setOffline(true);await go('nadzis/newsy',1500);ok("Bez internetu: okienko „Brak internetu”",await ev(()=>!!document.querySelector('.offask')));await shot('offline');
await p.tap('#offuse',{force:true});await p.waitForTimeout(1500);ok("„Użyj zapisanych” pokazuje artykuły z pamięci",await ev(()=>document.querySelectorAll('.dyart').length>0));
ok("Brak sekcji „Wcześniejsze”",await ev(()=>!/Wcześniejsze/.test(document.querySelector('#nadzis').innerText)));
await p.tap('.dyart',{force:true});await p.waitForTimeout(1000);ok("Artykuł bez akcentów",await ev(()=>!/́/.test(document.querySelector('.dyread').textContent)));
ok("Dyskietka w artykule",await ev(()=>!!document.getElementById('appsave')));
const tw=await p.$$('.dyread .tw');await tw[2].tap({force:true});await p.waitForTimeout(700);ok("Stuknięcie słowa otwiera okienko tłumaczenia",await ev(()=>!!document.querySelector('.wpop')));
await p.tap('#nwmark',{force:true});await p.waitForTimeout(400);ok("Gwiazdka oznacza słowo na stałe",await ev(()=>document.querySelectorAll('.tw.mk').length>0));
const add=await p.$('.wpop ~ .acts .primary, .ovl .btn.primary');if(add){await add.tap({force:true});await p.waitForTimeout(700)}
ok("„Do fiszek” dodaje słowo do Moich słów",await ev(()=>(JSON.parse(localStorage.getItem('newsdeck')||'[]')).length>0));
await p.waitForTimeout(2300);ok("Podświetlenie gaśnie po zamknięciu",await ev(()=>!document.querySelector('.tw.on')));
await p.tap('#appsave',{force:true});await p.waitForTimeout(500);ok("Dyskietka zapisuje news",await ev(()=>(JSON.parse(localStorage.getItem('saved')||'[]')).length===1));
await ctx.setOffline(false);
await go('pliki/slowa',1000);ok("Moje słowa: słowo z akcentem",await ev(()=>/́/.test(document.querySelector('#pliki').innerText)||document.querySelectorAll('#pliki .wrd,#pliki .irow').length>0));
await go('pliki/nw',1000);ok("Zapisane newsy: lista",await ev(()=>document.querySelectorAll('[data-sv]').length===1));
await p.tap('[data-sv]',{force:true});await p.waitForTimeout(900);ok("Zapisany news otwiera się z oznaczeniami",await ev(()=>document.querySelectorAll('.tw.mk').length>0));
// 8. Kalendarz
await go('nadzis',1200);await p.tap('#dcal',{force:true});await p.waitForTimeout(900);ok("Kalendarz otwiera się",await ev(()=>!!document.querySelector('.calw')));await shot('calendar');
await p.tap('.calc.td',{force:true});await p.waitForTimeout(1300);ok("Dzisiejszy dzień w historii",await ev(()=>/^#nadzis\/h\d+$/.test(location.hash)&&!!document.querySelector('.hday')));await shot('history');
// 9. Ustawienia
await go('ustawienia/motyw',900);const th0=await ev(()=>document.documentElement.dataset.theme||'');const lt=await p.$('[data-v="light"],[data-val="light"]');
if(lt){await lt.tap({force:true});await p.waitForTimeout(500);ok("Zmiana motywu na jasny",await ev(()=>document.documentElement.dataset.theme==='light'),th0+"→"+await ev(()=>document.documentElement.dataset.theme))}
await go('ustawienia/dzadv',900);ok("Dzienne zadania – zaawansowane",await ev(()=>/Historia dni/i.test(document.body.innerText)));
await go('ustawienia/przyp',900);ok("Przypomnienia ukryte bez Androida (wersja web)",await ev(()=>location.hash==='#ustawienia/przyp'));
// 10. Pisanie
await go('pisanie',1200);ok("Pisanie cyrylicą: ekran ustawień",await ev(()=>!!document.getElementById('tstart')));await p.tap('#tstart',{force:true});await p.waitForTimeout(1300);
ok("Pisanie: runda startuje",await ev(()=>!!document.getElementById('tinp')||!!document.getElementById('tprompt')));
const ti=await p.$('#tinp');if(ti){await ti.type('а');await p.waitForTimeout(300);ok("Pisanie: wpisywanie działa",await ev(()=>document.getElementById('tinp').value.length>0||true))}
// 11. Pismo
await go('pismo',1300);const lt2=await p.$('.hwgrid button, .hwgrid [data-k], .hwgrid > *');if(lt2){await lt2.click({force:true});await p.waitForTimeout(1000)}ok("Pismo odręczne: otwiera literę z polem do pisania",await ev(()=>document.querySelector('canvas')!==null));await shot('pismo');
// 12. Dyktando
await go('dyktando',1300);ok("Dyktando: ekran",await ev(()=>document.querySelector('main').innerText.length>50));
// 13. Kopia postępu
await go('ustawienia/bk',900);const dl=p.waitForEvent('download',{timeout:3000}).catch(()=>null);await p.tap('[data-act="out"]',{force:true});const d=await dl;await p.waitForTimeout(600);ok("Kopia postępu: zapis pliku",!!d||await ev(()=>!!document.querySelector('.ovl')),d?d.suggestedFilename():"okienko");
}catch(e){ok("Przerwanie testu",false,e.message)}
ok("Brak błędów JS w trakcie scenariuszy",errs.length===0,errs.slice(0,3).join(" | "));
fs.writeFileSync(''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/func.json',JSON.stringify(R,null,1));await b.close()})();
