// 10.4: aplikacja dopasowana do okna – wysokość z rzeczywistego rozmiaru, bez przesuwania krótkich ekranów – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
try{
for(const [w,h] of [[412,915],[800,1280],[1280,800]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true}))});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(700);
  const st=()=>p.evaluate(()=>({h:getComputedStyle(document.documentElement).getPropertyValue('--app-h').trim(),ih:innerHeight,over:document.scrollingElement.scrollHeight-innerHeight,ob:getComputedStyle(document.documentElement).overscrollBehaviorY}));
  let s=await st();ok(`${w}×${h}: wysokość aplikacji = wysokość okna`,s.h===s.ih+"px",JSON.stringify(s));
  ok(`${w}×${h}: menu nie wystaje poza ekran`,s.over<=0,JSON.stringify(s));
  const hh0=await p.evaluate(()=>({home:document.querySelector('.home3').getBoundingClientRect().height,ih:innerHeight}));
  ok(`${w}×${h}: menu zajmuje całą wysokość okna (nie jest przesunięte w górę)`,Math.abs(hh0.home-hh0.ih)<1,JSON.stringify(hh0));
  ok(`${w}×${h}: bez systemowego „rozciągania” strony`,s.ob==="none",JSON.stringify(s));
  /* paski systemowe wracają (okno niższe o 48 px), potem znikają */
  for(const hh of [h-48,h]){await p.setViewportSize({width:w,height:hh});await p.waitForTimeout(600);s=await st();
    const hm=await p.evaluate(()=>document.querySelector(".home3").getBoundingClientRect().height);ok(`${w}×${hh}: po zmianie wysokości okna menu dalej pasuje`,s.h===hh+"px"&&s.over<=0&&Math.abs(hm-hh)<1,JSON.stringify(s)+" home "+hm)}
  for(const r of ['nadzis/s0','gry']){await p.evaluate(x=>location.hash=x,r);await p.waitForTimeout(900);s=await st();ok(`${w}×${h} ${r}: bez zbędnego przewijania`,s.over<=0,JSON.stringify(s))}
  await c.close()}
}catch(e){ok("wyjątek",false,e.message)}
ok("Bez błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
