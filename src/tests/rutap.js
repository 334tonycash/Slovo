const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true});await ctx.route(/open-meteo|mymemory|allorigins|corsproxy|codetabs/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8771/index.html');await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await p.evaluate(()=>{location.hash='nadzis/odm'});await p.waitForTimeout(1200);
const n=await p.evaluate(()=>document.querySelectorAll('.rutap .q .tw').length);ok("Odmiana: słowa w zdaniach da się stuknąć",n>20,n);
const w=await p.evaluate(()=>{const t=[...document.querySelectorAll('.rutap .q .tw')].find(x=>x.textContent.length>4);t.scrollIntoView({block:"center"});return t.textContent});
await p.evaluate(()=>{const t=[...document.querySelectorAll('.rutap .q .tw')].find(x=>x.textContent.length>4);t.click()});await p.waitForTimeout(1500);
const sh=await p.evaluate(()=>{const o=document.querySelector('.ovl:not(.closing) .wpop');return o?{pw:o.querySelector('.pw').textContent,mark:!!o.querySelector('#nwmark'),add:!!o.querySelector('#nwadd'),res:o.querySelector('#nwres').textContent}:null});
ok("Okienko słowa z tłumaczeniem i „Do fiszek”",sh&&sh.add&&!sh.mark,JSON.stringify(sh));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/rutap_pop.png'});
await p.evaluate(()=>{const a=document.querySelector('#nwadd');if(a.disabled){const i=document.querySelector('#nwpl');if(i)i.value="test"}a.disabled=false;a.click()});await p.waitForTimeout(600);
const dk=await p.evaluate(()=>JSON.parse(localStorage.getItem('newsdeck')||"[]")[0]);ok("Dodane do fiszek ze źródłem i zdaniem",dk&&dk.t==="Odmiana dnia"&&dk.s&&dk.s.length>10&&!/^\d/.test(dk.s),JSON.stringify(dk));
// odpowiedź nadal działa
await p.evaluate(()=>{const k=document.querySelector('.kopt');k.click()});await p.waitForTimeout(500);ok("Odpowiedź w Odmianie dalej działa i słowa są dalej klikalne",await p.evaluate(()=>!!document.querySelector('.odex.ok,.odex.bad')&&document.querySelectorAll('.rutap .odans .tw').length>0));
const D=await p.evaluate(()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5));
await p.evaluate(d=>{location.hash='nadzis/h'+d},D);await p.waitForTimeout(1500);const hn=await p.evaluate(()=>document.querySelectorAll('.rutap .tw').length);ok("Historia dnia: słowa klikalne",hn>10,hn);
await p.evaluate(()=>{const t=document.querySelector('.rutap .odex .tw')||document.querySelector('.rutap .tw');t.scrollIntoView({block:"center"});t.click()});await p.waitForTimeout(1200);
ok("Historia dnia: okienko słowa",await p.evaluate(()=>!!document.querySelector('.ovl:not(.closing) .wpop')));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/rutap_hist.png'});
ok("Brak błędów JS",errs.length===0,errs.join("|"));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
