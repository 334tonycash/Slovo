// 10.7: stuknięcie w kółko – kleks atramentu z miejsca dotyku, „Начать” nie przeskakuje przy wciśnięciu – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
try{
  const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true}))});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(1600);
  const box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}},s);
  const b0=await box('#ocenter');await p.mouse.move(b0.x,b0.y);await p.mouse.down();await p.waitForTimeout(250);const b1=await box('#ocenter');
  ok("„Начать” przy wciśnięciu zostaje na miejscu",Math.abs(b1.x-b0.x)<2&&Math.abs(b1.y-b0.y)<2,JSON.stringify([b0,b1]));
  await p.mouse.up();await p.waitForTimeout(120);
  const ink=await p.evaluate(()=>{const o=document.querySelector('#ocenter'),w=o&&o.querySelector('.inkw');return w?{inked:o.classList.contains('inked'),clip:getComputedStyle(w).overflow,blob:!!w.querySelector('.inkb')}:null});
  ok("„Начать”: kleks atramentu w kółku",!!ink&&ink.inked&&ink.clip==="hidden"&&ink.blob,JSON.stringify(ink));
  await p.waitForTimeout(1200);ok("„Начать” prowadzi do kierunków",await p.evaluate(()=>location.hash==="#o"&&document.querySelectorAll('.orb.sat').length>1));
  /* satelita: kleks z miejsca stuknięcia (lewa górna część kółka) */
  const s=await p.evaluate(()=>{const r=document.querySelector('.orb.sat').getBoundingClientRect();return {x:r.left+r.width*.3,y:r.top+r.height*.3}});
  await p.mouse.click(s.x,s.y);await p.waitForTimeout(60);
  const si=await p.evaluate(()=>{const o=document.querySelector('.orb.sat.picked');if(!o)return null;const bl=o.querySelector('.inkb'),w=o.offsetWidth;return {left:parseFloat(bl.style.left),top:parseFloat(bl.style.top),d:parseFloat(bl.style.width),w,col:getComputedStyle(o.querySelector('b')||o).color}});
  ok("Kółko: kleks zaczyna się w miejscu stuknięcia",!!si&&Math.abs(si.left+si.d/2-si.w*.3)<si.w*.12&&Math.abs(si.top+si.d/2-si.w*.3)<si.w*.12,JSON.stringify(si));
  await p.waitForTimeout(1000);ok("Kółko prowadzi dalej",await p.evaluate(()=>location.hash!=="#o"));
  /* cofanie środkiem na głębszym poziomie */
  await p.evaluate(()=>{location.hash='o'});await p.waitForTimeout(1200);
  const g=await p.evaluate(()=>{const e=document.querySelector('.orb.sat[data-k^="sec:"]');if(e)e.click();return !!e});if(g){await p.waitForTimeout(1200);await p.evaluate(()=>document.querySelector('#ocenter').click());await p.waitForTimeout(80);
    ok("Środek (wstecz): kleks",await p.evaluate(()=>!!document.querySelector('#ocenter .inkb')));await p.waitForTimeout(1000);ok("Środek cofa poziom",await p.evaluate(()=>location.hash==="#o"))}
  /* ograniczony ruch: bez kleksa */
  const c2=await b.newContext({viewport:{width:393,height:852},reducedMotion:'reduce'});await c2.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await c2.addInitScript(()=>localStorage.setItem('intro:done','true'));
  const p2=await c2.newPage();p2.on('pageerror',e=>errs.push(e.message));await p2.goto(U);await p2.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p2.waitForTimeout(1200);
  await p2.click('#ocenter');await p2.waitForTimeout(30);ok("Ograniczony ruch: bez kleksa",await p2.evaluate(()=>!document.querySelector('.inkb')));await c2.close();
  await c.close();
}catch(e){ok("wyjątek",false,e.message)}
ok("Bez błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
