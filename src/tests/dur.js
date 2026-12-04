const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.clock.install();await p.goto('http://localhost:8771/index.html');await p.clock.runFor(8000);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000}).catch(()=>{});
// stara Odmiana z poprzedniej sesji: przerwa 7 godzin nie może się liczyć
await p.evaluate(()=>{location.hash='nadzis/odm'});await p.clock.runFor(1500);
for(let i=0;i<10;i++){await p.clock.runFor(i===3?7*3600e3:4000);await p.evaluate(()=>{const ex=[...document.querySelectorAll('.odex')].find(e=>!e.classList.contains('ok')&&!e.classList.contains('bad'));const k=ex&&ex.querySelector('.kopt');if(k)k.click()});await p.clock.runFor(300)}
await p.clock.runFor(1500);const t=await p.evaluate(()=>{const c=document.querySelector('.celebr .cstats');return c?c.textContent:null});
ok("Odmiana: czas aktywny (bez 7-godzinnej przerwy)",t&&/(\d+ min \d+ s|\d+ s|\d min)czas/.test(t)&&!/\d{3} min/.test(t),t);
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/dur.png'});ok("Brak błędów JS",errs.length===0,errs.join("|"));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
