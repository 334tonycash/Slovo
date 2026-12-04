const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:393,height:852}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8771/index.html');await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await p.evaluate(()=>{location.hash='gr'});await p.waitForTimeout(800);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/gr1.png'});
await p.evaluate(()=>{location.hash='rozkaz'});await p.waitForTimeout(1200);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/gr2.png',fullPage:true});
const tabs=await p.evaluate(()=>[...document.querySelectorAll('.tab')].map(t=>t.dataset.tab));console.log(tabs);
for(const t of tabs){await p.click(`.tab[data-tab="${t}"]`);await p.waitForTimeout(700);console.log(t,(await p.evaluate(t=>document.getElementById(t).innerText.length,t)))}
await p.click('.tab[data-tab="cwiczenia"]');await p.waitForTimeout(600);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/gr3.png',fullPage:true});
console.log(await p.evaluate(()=>document.getElementById('cwiczenia').innerText.slice(0,900)));
await p.evaluate(()=>{location.hash='imwszy'});await p.waitForTimeout(1000);await p.click('.tab[data-tab="cwiczenia"]');await p.waitForTimeout(600);
console.log(await p.evaluate(()=>/Przetłumacz na rosyjski – imiesłowy/.test(document.getElementById('cwiczenia').innerText)));
console.log("errs:",errs.join("|")||"none");await b.close()})();
