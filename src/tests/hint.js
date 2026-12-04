const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();
await p.addInitScript(()=>{localStorage.setItem('gq:im:cfg',JSON.stringify({mode:"type",cats:["wybor"],types:["krot"]}));localStorage.setItem('gq:rz:cfg',JSON.stringify({mode:"type",cats:["wybor"],types:["asp"]}))});
await p.goto('http://localhost:8790/index.html');await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
for(const r of ["imgra","rzgra"])for(let i=0;i<14;i++){await p.evaluate(r=>{localStorage.removeItem('gq:im:ses');localStorage.removeItem('gq:rz:ses');location.hash=r+"/gra"+(location.hash.endsWith("gra")?"/":"")},r);await p.waitForTimeout(120);
 console.log(await p.evaluate(()=>document.querySelector('#gqx .q').textContent.replace(/́/g,"")))}
await b.close()})();
