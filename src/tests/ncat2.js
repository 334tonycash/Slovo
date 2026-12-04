const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};const P=process.argv[2]||8790;
const W=[["всё","zawsze, cały; wszystko","Он всё время говорит о политике и выборах.","Zaimki"],["распространяется","obowiązuje","Закон распространяется на всех граждан.","Czasowniki"],["роспотребнадзора","Federalnej Służby ds. Ochrony Praw Konsumentów","Роспотребнадзор сообщил о вспышке.","Zdrowie i medycyna"],
["ссылка","odsyłacz; zsyłka","Ссылка на источник.","Media i internet"],["количество","ilość","Количество туристов выросло.","Czas i liczby"],["население","ludność, populacja","Население города сократилось.","Społeczeństwo"],["вместе","razem, wspólnie","Мы пошли вместе.","Opisowe"],
["вич","HIV","Число людей с ВИЧ растёт.","Zdrowie i medycyna"],["случай","wypadek, zdarzenie, sytuacja","В этом случае всё ясно.","Rzeczowniki"],["вдвое","dwukrotnie","Цены выросли вдвое.","Czas i liczby"],["делать","robić","Что делать?","Czasowniki"],
["голосовать","głosować","Люди пришли голосовать на выборах.","Polityka"],["однако","jednak","Однако это не так.","Słowa łączące"],["несколько","kilka","Несколько человек.","Liczebniki"],["в том числе","w tym","В том числе дети.","Wyrażenia"],["быстрый","szybki","Быстрый поезд.","Opisowe"],["надежда","nadzieja","Есть надежда.","Rzeczowniki"]];
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo|allorigins|corsproxy|codetabs/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(W=>{if(sessionStorage.x)return;sessionStorage.x=1;localStorage.setItem('newsdeck',JSON.stringify(W.map(([ru,pl,s0])=>({ru,pl,s:s0,t:"Meduza",d:1,k:"Codzienne"}))));
  localStorage.setItem('zestawy',JSON.stringify([{id:"a1",n:"Test",w:[{ru:"делать",pl:"robić",s:""}],d:1}]))},W);
await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(900);
const k=await p.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.newsdeck).map(x=>[x.ru,x.k])));
const bad=W.filter(([ru,,,e])=>k[ru]!==e).map(([ru,,,e])=>ru+": "+k[ru]+" (oczekiwane "+e+")");ok("Ponowny przydział starych słów (tematy + gramatyczne)",bad.length<=2,bad.join("; ")||"wszystkie trafne");
// edytor: szukanie i kategorie
await p.click('#zsnew');await p.waitForTimeout(600);
ok("Edytor: chipy kategorii",await p.evaluate(()=>document.querySelectorAll('#zscat .chip').length>=8));
await p.click('#zscat .chip[data-v="Czasowniki"]');await p.waitForTimeout(200);const v1=await p.evaluate(()=>document.querySelectorAll('.zsrow:not([hidden])').length);
await p.click('#zsa');const c1=await p.evaluate(()=>document.querySelectorAll('.zslist input:checked').length);ok("Filtr kategorii + „Zaznacz widoczne”",v1>=1&&c1===v1,v1+"/"+c1);
await p.click('#zscat .chip[data-v="all"]');await p.fill('#zsq','ludn');await p.waitForTimeout(200);ok("Wyszukiwanie po polsku",await p.evaluate(()=>[...document.querySelectorAll('.zsrow:not([hidden])')].map(r=>r.textContent).join()).then(t=>/население/.test(t)));
await p.fill('#zsq','вмест');await p.waitForTimeout(200);ok("Wyszukiwanie po rosyjsku",await p.evaluate(()=>document.querySelectorAll('.zsrow:not([hidden])').length===1));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/ncat2_ed.png'});await p.click('#zsok');await p.waitForTimeout(500);
ok("Zestaw utworzony",await p.evaluate(()=>JSON.parse(localStorage.zestawy).length===2));
// usuwanie z listy
await p.click('[data-zsd="a1"]');await p.waitForTimeout(500);ok("Pytanie przed usunięciem",await p.evaluate(()=>!!document.querySelector('#cyes')));await p.click('#cyes');await p.waitForTimeout(500);
ok("Usunięto z listy",await p.evaluate(()=>JSON.parse(localStorage.zestawy).length===1&&!JSON.parse(localStorage.zestawy).some(z=>z.id==="a1")));
// usuwanie z edytora
const id2=await p.evaluate(()=>JSON.parse(localStorage.zestawy)[0].id);await p.click(`[data-zse="${id2}"]`);await p.waitForTimeout(600);await p.click('#zsdel');await p.waitForTimeout(500);await p.click('#cyes');await p.waitForTimeout(500);
ok("Usunięto z edytora",await p.evaluate(()=>JSON.parse(localStorage.zestawy).length===0));
await p.evaluate(()=>{location.hash='pliki/slowa'});await p.waitForTimeout(700);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/ncat2_lista.png'});
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
