const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};const P=process.argv[2]||8790;
(async()=>{const b=await chromium.launch();const errs=[];
const open=async set=>{const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo|allorigins|corsproxy|codetabs/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(s=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('settings',JSON.stringify(s))}},set);await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
 await p.evaluate(()=>{location.hash='nadzis/odm'});await p.waitForTimeout(1000);return {ctx,p}};
// zwykły tryb bez zmian
let {ctx,p}=await open({});ok("Zwykły tryb: od razu formy, 10 zdań",await p.evaluate(()=>document.querySelectorAll('.odex').length===10&&!document.querySelector('[data-oc]')&&!!document.querySelector('.kopt[data-i]')));await ctx.close();
// trening: przypadek → forma
({ctx,p}=await open({odmKind:"train",odmSteps:"case"}));
ok("Trening: najpierw pytanie o przypadek",await p.evaluate(()=>document.querySelectorAll('.odex [data-oc]').length===50&&!document.querySelector('.kopt[data-i]')));
const it0=await p.evaluate(()=>JSON.parse(localStorage.odm).items[0]);
await p.click(`[data-oc="0"][data-v="${it0.c}"]`);await p.waitForTimeout(300);
const w=await p.evaluate(()=>{const e=document.querySelector('#od0');return {why:(e.querySelector('.odwhy')||{}).textContent,form:!!e.querySelector('.kopt[data-i="0"]')}});ok("Dobry przypadek → powód i formy",w.form&&w.why&&w.why.includes("–"),w.why);
// zła forma → powtórka dziś + na jutro
await p.evaluate(a=>{const b=[...document.querySelectorAll('.kopt[data-i="0"]')].find(x=>x.dataset.v!==a);b.click()},it0.ans);await p.waitForTimeout(400);
const st=await p.evaluate(()=>({n:JSON.parse(localStorage.odm).items.length,rev:Object.keys(JSON.parse(localStorage.getItem('odm:rev')||"{}")).length,last:JSON.parse(localStorage.odm).items.slice(-1)[0].rep}));
ok("Błąd: zdanie wraca na koniec dzisiaj i do powtórek",st.n===11&&st.rev===1&&st.last===1,JSON.stringify(st));
// zły przypadek w drugim zdaniu
const it1=await p.evaluate(()=>JSON.parse(localStorage.odm).items[1]);const wrong=it1.c===1?2:1;
await p.click(`[data-oc="1"][data-v="${wrong}"]`);await p.waitForTimeout(300);ok("Zły przypadek → pokazuje poprawny",(await p.evaluate(()=>document.querySelector('#od1 .odwhy.bad').textContent)).includes("Wybrałeś"));
await p.evaluate(a=>{[...document.querySelectorAll('.kopt[data-i="1"]')].find(x=>x.dataset.v===a).click()},it1.ans);await p.waitForTimeout(300);
ok("Dobra forma przy złym przypadku = błąd (wraca)",await p.evaluate(()=>JSON.parse(localStorage.odm).items.length===12&&!JSON.parse(localStorage.odm).a[1].ok&&JSON.parse(localStorage.odm).a[1].f));
// statystyki
ok("Statystyki pod Odmianą",await p.evaluate(()=>!!document.querySelector('.odstats')&&document.body.innerText.includes("Rozpoznawanie przypadku")));
// dokończ wszystko poprawnie
for(let k=0;k<20;k++){const more=await p.evaluate(()=>{const o=JSON.parse(localStorage.odm);const i=o.items.findIndex((x,j)=>!o.a[j]);if(i<0)return false;const it=o.items[i];
  const c=document.querySelector(`[data-oc="${i}"][data-v="${it.c}"]`);if(c){c.click();return true}const f=[...document.querySelectorAll(`.kopt[data-i="${i}"]`)].find(x=>x.dataset.v===it.ans);if(f){f.click();return true}return false});if(!more)break;await p.waitForTimeout(120)}
await p.waitForTimeout(900);const fin=await p.evaluate(()=>({cel:!!document.querySelector('.celebr'),n:JSON.parse(localStorage.odm).items.length,txt:(document.querySelector('.celebr .sub')||{}).textContent}));
ok("Koniec zestawu (z powtórkami) → podsumowanie",fin.cel&&fin.txt.includes(String(fin.n)),JSON.stringify(fin));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/odtr_end.png'});
// jutro: powtórki na początku
await p.evaluate(()=>{const rv=JSON.parse(localStorage.getItem('odm:rev'));Object.values(rv).forEach(x=>x.due=0);localStorage.setItem('odm:rev',JSON.stringify(rv));const o=JSON.parse(localStorage.odm);o.day=1;localStorage.odm=JSON.stringify(o)});
await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.evaluate(()=>{location.hash='nadzis/odm'});await p.waitForTimeout(900);
const nx=await p.evaluate(()=>{const o=JSON.parse(localStorage.odm);return {n:o.items.length,rv:o.items.filter(x=>x.rv).length,first:!!o.items[0].rv}});ok("Następny dzień: powtórki błędów na początku, razem 10",nx.n===10&&nx.rv===2&&nx.first,JSON.stringify(nx));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/odtr_next.png'});await ctx.close();
// powód
({ctx,p}=await open({odmKind:"train",odmSteps:"reason"}));const it=await p.evaluate(()=>JSON.parse(localStorage.odm).items[0]);await p.click(`[data-oc="0"][data-v="${it.c}"]`);await p.waitForTimeout(200);
ok("Tryb z powodem: pytanie „Dlaczego?” (powód jeszcze ukryty)",await p.evaluate(()=>document.querySelectorAll('#od0 [data-or]').length===4&&!document.querySelector('#od0 .odwhy')));await p.click('#od0 [data-or]');await p.waitForTimeout(200);ok("Po powodzie – formy",await p.evaluate(()=>!!document.querySelector('.kopt[data-i="0"]')));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/odtr_reason.png'});await ctx.close();
// tylko wybrane przypadki
({ctx,p}=await open({odmKind:"train",odmCases:"pick",odmC1:false,odmC2:false,odmC3:false,odmC5:false}));ok("Wybrane: tylko narzędnik",await p.evaluate(()=>JSON.parse(localStorage.odm).items.every(x=>x.c===4)&&JSON.parse(localStorage.odm).items.length===10));await ctx.close();
({ctx,p}=await open({odmKind:"train",odmSteps:"form",odmLevel:"easy",odmCases:"pick",odmC1:false,odmC2:false,odmC3:false,odmC4:false}));ok("Łatwy + tylko miejscownik, od razu formy",await p.evaluate(()=>JSON.parse(localStorage.odm).items.every(x=>x.c===5)&&JSON.parse(localStorage.odm).items.length===10&&!!document.querySelector('.kopt[data-i]')));await ctx.close();
({ctx,p}=await open({odmKind:"train",odmCases:"auto"}));ok("Wg błędów: 10 zdań",await p.evaluate(()=>JSON.parse(localStorage.odm).items.length===10));
await p.evaluate(()=>{location.hash='ustawienia/dzis'});await p.waitForTimeout(800);await p.evaluate(()=>[...document.querySelectorAll('h3')].find(h=>/Odmiana dnia – tryb/.test(h.textContent))?.scrollIntoView());await p.waitForTimeout(200);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/odtr_set.png'});
ok("Ustawienia: tryb i opcje treningu",await p.evaluate(()=>["Trening przypadków","Przypadek, potem forma","Więcej tych, w których się mylisz"].every(t=>document.body.innerText.includes(t))));await ctx.close();
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
