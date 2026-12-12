// 10.1: ruch i dźwięk „papier i pióro” – reakcja na dotyk, przejścia, sukcesy, dźwięki – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const page=async(o)=>{const c=await b.newContext({viewport:{width:430,height:900},hasTouch:true,reducedMotion:o&&o.rm?'reduce':'no-preference'});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true,sound:true}))});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});return p};
const go=async(p,h,ms=900)=>{await p.evaluate(x=>location.hash=x,h);await p.waitForTimeout(ms)};
const R=path.join(__dirname,'..');
try{
const p=await page();
const tok=await p.evaluate(()=>{const cs=getComputedStyle(document.documentElement);return ['--avease','--e-drawer','--e-io'].map(k=>cs.getPropertyValue(k).trim())});
ok("Krzywe ruchu: ease-out, szuflada, in-out",tok[0].includes(".23")&&tok[1].includes(".32")&&tok[2].includes(".77"),JSON.stringify(tok));
const css=await p.evaluate(()=>[...document.styleSheets].map(s=>{try{return [...s.cssRules].map(r=>r.cssText).join("\n")}catch(e){return ""}}).join("\n"));
ok("Wciśnięcie kafelków: scale .97",/:active\s*\{\s*scale:\s*0?\.97/.test(css));
ok("Dobra odpowiedź: kreska pióra pod przyciskiem",/kopt\.right::after/.test(css)&&/@keyframes zspen/.test(css));
ok("Ocena: odręczne wpisanie i medal",/@keyframes zswrite/.test(css)&&/@keyframes zsmedal/.test(css));
ok("Bez ease-in w ruchu interfejsu",!/transition:[^;}]*\bease-in\b(?!-out)/.test(css));
const ts=await p.evaluate(()=>getComputedStyle(document.getElementById('toast')).transitionDuration);
ok("Komunikat: wejście 0,3–0,4 s",/0\.3s|0\.4s/.test(ts),ts);
await go(p,'gry',700);
const st=await p.evaluate(()=>{window.__fx("sfx","stamp");return 1});
/* dźwięki: każdy gra bez błędów, przez wspólną szynę, z rozsądną głośnością */
const snd=await p.evaluate(async()=>{const out={};for(const k of ["tap","flip","swipe","ok","no","combo","done","gold","badge","stamp","ring"]){out[k]=0}
  const C=window.AudioContext,P=C.prototype.createBufferSource,Q=C.prototype.createOscillator;let nb=0,no=0;C.prototype.createBufferSource=function(){nb++;return P.call(this)};C.prototype.createOscillator=function(){no++;return Q.call(this)};
  const r={};for(const k of Object.keys(out)){await new Promise(z=>setTimeout(z,1000));nb=0;no=0;window.__fx("sfx",k,2);r[k]=[nb,no]}C.prototype.createBufferSource=P;C.prototype.createOscillator=Q;return r});
ok("Stuknięcie i kartka to szum (bez tonów)",snd.tap[1]===0&&snd.tap[0]===1&&snd.flip[0]===1&&snd.flip[1]===0&&snd.swipe[1]===0,JSON.stringify(snd));
ok("Dobra odpowiedź: ptaszek ołówkiem i ciepła nuta",snd.ok[0]===2&&snd.ok[1]>=2);
ok("Zła odpowiedź: jedna cicha nuta, bez szumu",snd.no[0]===0&&snd.no[1]>=1&&snd.no[1]<=3);
ok("Ukończenie: szelest kartki i akord",snd.done[0]===1&&snd.done[1]>=8&&snd.gold[1]>snd.done[1]);
ok("Pieczątka: stuk i plaśnięcie papieru",snd.stamp[0]===1&&snd.stamp[1]===1);
const off=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('settings'));return 1});
await go(p,'ustawienia/tlo',900);await p.evaluate(()=>{const t=[...document.querySelectorAll('.bgt')].find(x=>/mapa/i.test(x.outerHTML))||document.querySelectorAll('.bgt')[1];t&&t.click()});await p.waitForTimeout(700);const u0=p.url();
const sv=await p.evaluate(()=>{const b=[...document.querySelectorAll('.irow,button')].find(x=>/Pobierz obecne tło/.test(x.textContent));if(!b)return [...document.querySelectorAll('.irow')].map(x=>x.textContent.trim().slice(0,20)).join('|');b.click();return 1});await p.waitForTimeout(1500);
ok("„Pobierz obecne tło” nie opuszcza aplikacji",sv===1&&p.url()===u0&&await p.evaluate(()=>!!document.getElementById('app')),String(sv).slice(0,300)+' '+p.url().slice(-30));
const src=fs.readFileSync(path.join(R,'www/app.js'),'utf8');
ok("Węzły audio odłączane po odtworzeniu",(src.match(/onended=\(\)=>\{[a-z]\.disconnect\(\)/g)||[]).length>=4);
ok("Bez nieużywanego popAt",!/function popAt\(/.test(src));
ok("Wersja 10.1 lub nowsza",/const VERSION="10\.\d+"/.test(src));
await p.context().close();
const q=await page({rm:true});
const rm=await q.evaluate(()=>{const d=document.createElement('div');d.className='avstamp';d.innerHTML='<b>5</b>';document.body.append(d);const b=getComputedStyle(d.querySelector('b'));const r=[b.clipPath,b.animationName];d.remove();return r});
ok("Ograniczony ruch: pieczątka bez wpisywania",rm[0]==="none"||rm[1]==="none",JSON.stringify(rm));
await q.context().close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",!errs.length,errs.slice(0,3).join(" | "));
console.log(fails?"\nBŁĘDY: "+fails:"\nWSZYSTKO OK");await b.close();process.exit(fails?1:0)})();
