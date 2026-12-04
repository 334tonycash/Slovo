const {chromium}=require('playwright');const P=process.argv[2]||8790;let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo/,r=>r.abort());
let FILE=null;
await ctx.exposeFunction('__drive',(m,u,body)=>{if(u.includes("files?spaces=appDataFolder"))return JSON.stringify({s:200,t:JSON.stringify({files:FILE?[{id:"F1"}]:[]})});
  if(u.includes("F1?alt=media"))return JSON.stringify({s:FILE?200:404,t:FILE||""});
  if(u.includes("uploadType=multipart")){FILE=body.split("\r\n\r\n")[2].split("\r\n--")[0];return JSON.stringify({s:200,t:'{"id":"F1"}'})}
  if(u.includes("F1?uploadType=media")&&m==="PATCH"){FILE=body;return JSON.stringify({s:200,t:"{}"})}return JSON.stringify({s:404,t:""})});
const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.SLOVO_SYNC_CFG={android:"x.apps.googleusercontent.com",androidSecret:"s"};let st=0,res=null;window.__login=0;
 window.AndroidSync={state(){return st},take(){const r=res;res=null;st=0;return r},linked(){return true},logout(){window.__lo=1},
  login(c,s){__login++;st=1;setTimeout(()=>{res="ok";st=2},300)},req(m,u,b,ct){st=1;window.__drive(m,u,b).then(r=>{res=r;st=2})}}});
await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.evaluate(()=>{location.hash='nadzis'});await p.waitForTimeout(1200);
await p.evaluate(()=>{location.hash='ustawienia/sync'});await p.waitForTimeout(700);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/sync_and0.png'});await p.click('[data-act="on"]');await p.waitForTimeout(2500);
ok("Android: logowanie i pierwszy zapis",await p.evaluate(()=>__login===1)&&FILE&&JSON.parse(FILE).keys["daily:set"]);
ok("Android: status",(await p.evaluate(()=>document.getElementById('syncst').textContent)).includes("Zsynchronizowano"));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/sync_and.png'});
// zmiana przez aplikację → po 15 s wysyłka
const f0=FILE;await p.evaluate(()=>{location.hash='o'});await p.waitForTimeout(500);
await p.evaluate(()=>{location.hash='nadzis'});await p.waitForTimeout(800);
// restart: synchronizacja przy starcie
FILE=JSON.stringify(Object.assign(JSON.parse(FILE),{keys:Object.assign(JSON.parse(FILE).keys,{"srs:inne":[JSON.stringify({pl:{q:[1,99999]},ru:{}}),Date.now()+1000]})}));
await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(500);
ok("Android: przy starcie pobiera zmiany z innych urządzeń",await p.evaluate(()=>!!localStorage.getItem('srs:inne')));
ok("Brak błędów JS",errs.length===0,errs.join("|"));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
