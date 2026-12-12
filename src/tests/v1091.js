// 10.9: „Начать” stoi na środku – przy wejściu, przy wciśnięciu i po powrocie z menu – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
try{
  for(const [w,h] of [[393,852],[800,1280]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true}))});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);
  /* środek kółka względem środka sceny, próbki co 40 ms od pojawienia się */
  const off=()=>p.evaluate(()=>{const o=document.querySelector('.c-start'),s=o&&o.closest('.stage');if(!o||!s)return null;const r=o.getBoundingClientRect(),q=s.getBoundingClientRect();if(!r.width)return null;return Math.round(Math.hypot(r.left+r.width/2-(q.left+q.width/2),r.top+r.height/2-(q.top+q.height/2)))});
  await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
  let mx=0;for(let i=0;i<25;i++){const d=await off();if(d!=null)mx=Math.max(mx,d);await p.waitForTimeout(40)}
  ok(w+"px: przy wejściu kółko nie przesuwa się z boku",mx<=2,"maks. odchylenie "+mx+" px");
  const r=await p.evaluate(()=>{const b=document.querySelector('.c-start').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}});
  await p.mouse.move(r.x,r.y);await p.mouse.down();await p.waitForTimeout(250);const d1=await off();
  ok(w+"px: przy wciśnięciu kółko zostaje na środku",d1!=null&&d1<=2,d1+" px");
  await p.mouse.up();await p.waitForTimeout(900);
  await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(100);
  let mx2=0;for(let i=0;i<20;i++){const d=await off();if(d!=null)mx2=Math.max(mx2,d);await p.waitForTimeout(40)}
  ok(w+"px: po powrocie do menu kółko na środku",mx2<=2,mx2+" px");
  /* długie przytrzymanie (wolne kółko), przeciągnięcie i puszczenie – wraca na środek */
  await p.waitForFunction(()=>document.querySelector('.c-start')&&document.querySelector('.stage.on'),null,{timeout:5000});await p.waitForTimeout(600);
  const r2=await p.evaluate(()=>{const b=document.querySelector('.c-start').getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}});
  await p.mouse.move(r2.x,r2.y);await p.mouse.down();await p.waitForTimeout(600);await p.mouse.move(r2.x+60,r2.y+40,{steps:6});await p.waitForTimeout(100);await p.mouse.up();await p.waitForTimeout(2500);
  const d3=await off();ok(w+"px: po przytrzymaniu i puszczeniu kółko wraca na środek",d3!=null&&d3<=2,d3+" px; "+(await p.evaluate(()=>location.hash)));
  await c.close()}
}catch(e){fails++;console.log("BŁĄD wyjątek – "+e.message)}
ok("Brak błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
