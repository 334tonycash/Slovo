const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory/,r=>r.abort());const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('gq:im:cfg',JSON.stringify({mode:"type"}));localStorage.setItem('gq:rz:cfg',JSON.stringify({mode:"type"}))});
await p.goto('http://localhost:8790/index.html');await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
for(const r of process.argv[3].split(",")){for(let i=0;i<+process.argv[2];i++){await p.evaluate(r=>{localStorage.removeItem('gq:im:ses');localStorage.removeItem('gq:rz:ses');location.hash=r+"/gra"+(location.hash.endsWith("gra")?"/":"")},r);await p.waitForTimeout(150);
  await p.click('#gqgive');await p.waitForTimeout(40);
  const d=await p.evaluate(()=>{const x=document.querySelector('#gqx');return [x.querySelector('.gqsub')?.textContent||"",x.querySelector('.q').textContent,x.querySelector('.ans')?.textContent,(x.querySelector('.tr')||{}).textContent||""]});
  console.log("•",d[0].slice(0,90),"\n  ",d[1].replace(/́/g,""),"\n   =",d[2],"|",d[3])}}
console.log("ERR",errs.join("|"));await b.close()})();
