// 10.9: liczniki fiszek liczą karty, nie przesunięcia („nie umiem” nie rośnie bez końca) – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
try{
  const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true,celebrate:false}))});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(500);
  await p.evaluate(()=>{location.hash='katastrofy'});await p.waitForTimeout(900);await p.evaluate(()=>document.querySelector('.tabnav [data-tab="fiszki"],.tabnav [data-t="fiszki"]').click());await p.waitForTimeout(1200);
  const cnt=()=>p.evaluate(()=>({n:+document.querySelector('#fsn').textContent,l:+document.querySelector('#fsl').textContent,y:+document.querySelector('#fsy').textContent,f:(document.querySelector('#card .front')||{}).textContent||""}));
  const c0=await cnt();ok("Start: 0 | 55 | 0",c0.n===0&&c0.l===55&&c0.y===0,JSON.stringify(c0));
  const tap=async sel=>{await p.evaluate(s=>document.querySelector(s).click(),sel);await p.waitForTimeout(300)};
  await tap('#fno');const c1=await cnt();
  ok("„Nie umiem” na pierwszej karcie: 1 | 54 | 0",c1.n===1&&c1.l===54&&c1.y===0,JSON.stringify(c1));
  /* tylko pierwsza karta: odłożona trafia na koniec – przechodzimy całą talię w prawo, aż wróci */
  for(let i=0;i<54;i++)await tap('#fyes');
  const c2=await cnt();ok("Po talii zostaje tylko odłożona karta: 1 | 0 | 54",c2.n===1&&c2.l===0&&c2.y===54,JSON.stringify(c2));
  for(let i=0;i<5;i++)await tap('#fno');
  const c3=await cnt();ok("Ta sama karta 5× w lewo dalej liczy się raz",c3.n===1&&c3.l===0&&c3.y===54,JSON.stringify(c3));
  await tap('#fundo');const c4=await cnt();ok("Cofnięcie nie psuje liczników",c4.n===1&&c4.y===54,JSON.stringify(c4));
  await tap('#fyes');const c5=await cnt();ok("Gdy ją umiesz, przechodzi na „umiem”: 0 | 0 | 55",c5.n===0&&c5.l===0&&c5.y===55,JSON.stringify(c5));
}catch(e){fails++;console.log("BŁĄD wyjątek – "+e.message)}
ok("Brak błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
