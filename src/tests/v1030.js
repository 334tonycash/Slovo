// 10.3: efekty w kolorach Zeszytu, kartka nie przewija się podczas pisania, przybory chowają się na czas pisania, nowy ekran Słuchania – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
const TX="Президент выступил с речью. Эксперты обсуждают новые меры. Решение примут завтра.";
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const page=async(set,o={})=>{const ctx=await b.newContext({viewport:{width:o.w||430,height:o.h||900},colorScheme:'light',hasTouch:true});
  await ctx.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await ctx.addInitScript(([s,tx])=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify(s));
    const d=Math.floor((Date.now()-new Date().getTimezoneOffset()*60000)/864e5);
    localStorage.setItem('sl:today',JSON.stringify({day:d,list:[1,2,3].map(i=>({id:"p"+i,src:"Swoboda",link:"https://x/"+i,title:"Речь",pd:Date.now(),text:tx,full:1})),t:Date.now()}));
    localStorage.setItem('sl:notes',JSON.stringify({p2:{r:"3"}}))},[Object.assign({v868:true,voice:"sys",slMode:"pen"},set),TX]);
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(500);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||900)};
const src=fs.readFileSync(path.join(__dirname,'../www/app.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../www/index.html'),'utf8');
try{
/* --- efekty --- */
ok("Uderzenie kółka: obrys w kolorze atramentu, nie czerwony",/function flash\(el\)\{[^\n]*var\(--accent\)/.test(src)&&!/function flash\(el\)\{[^\n]*var\(--red\)/.test(src));
ok("Dźwięk uderzenia: stuk ołówka (tapF), bez dzwonka chimeF",/function tapF\(/.test(src)&&!/chimeF/.test(src));
ok("Seria: odręczne ×N bez gradientu",/\.combo\{[^}]*font-family:var\(--hand\)/.test(css)&&!/\.combo\{[^}]*gradient/.test(css));
ok("Kalendarz tygodnia bez gradientu",!/\.dweek \.on i\{[^}]*gradient/.test(css));
let p=await page({});await go(p,'',800);
await p.evaluate(()=>{window.__fx("hit",523,.8);window.__fx("combo",5);["tick","stamp","ok","no"].forEach(k=>{try{window.__fx("sfx",k)}catch(e){}})});await p.waitForTimeout(500);
ok("Seria ×5: krój odręczny i kolor atramentu",await p.evaluate(()=>{const c=document.querySelector('.combo');if(!c)return false;const s=getComputedStyle(c);return /Marck/.test(s.fontFamily)&&s.backgroundImage==="none"}));
ok("Pasek ładowania domyślnie ukryty",await p.evaluate(()=>!document.documentElement.classList.contains('ldbar')));
await go(p,'ustawienia/adv',700);ok("Zaawansowane: przełącznik „Pasek ładowania”",!!(await p.$('[data-sw="ldBar"]')));
/* --- Słuchanie dnia --- */
await go(p,'nadzis/s0',1300);
ok("Słuchanie: karta odtwarzacza z podpisami",await p.evaluate(()=>!!document.querySelector('.slcard #slp')&&/Od początku/.test(document.getElementById('sls').textContent)&&/Kartka/.test(document.getElementById('slk').textContent)));
ok("Słuchanie: kropki newsów (bieżący, oceniony)",await p.evaluate(()=>document.querySelectorAll('.slpip').length===3&&document.querySelector('.slpip.on').dataset.sli==="0"&&document.querySelector('.slpip.done').dataset.sli==="1"));
ok("Słuchanie: pusta kartka zamiast podpowiedzi",await p.evaluate(()=>!!document.querySelector('#slkart.slpaper')&&!/przycisk obok odtwarzacza/.test(document.body.textContent)));
ok("„Pokaż tekst newsa” – przycisk drugoplanowy",await p.evaluate(()=>!document.getElementById('slshow').classList.contains('primary')));
await p.click('.slpip[data-sli="2"]');await p.waitForTimeout(900);
ok("Kropka przełącza news",await p.evaluate(()=>location.hash==="#nadzis/s2"&&/News 3 z 3/.test(document.querySelector('.slhead').textContent)));
await p.ctx.close();
p=await page({ldBar:true});ok("Pasek ładowania po włączeniu w ustawieniach",await p.evaluate(()=>document.documentElement.classList.contains('ldbar')));await p.ctx.close();
/* --- kartka na tablecie z rysikiem --- */
p=await page({},{w:800,h:1280});await p.evaluate(()=>localStorage.setItem('hw:pen','true'));await go(p,'nadzis/s0',1000);await p.click('#slk');await p.waitForTimeout(1300);
ok("Kartka: płótno bez przewijania gestem (touch-action: none)",await p.evaluate(()=>getComputedStyle(document.getElementById('kcv')).touchAction==="none"&&document.getElementById('kpage').classList.contains('wide')));
const pen=await p.evaluate(async()=>{const cv=document.getElementById('kcv'),pg=document.getElementById('kpage'),r=cv.getBoundingClientRect(),o=document.getElementById('kart');
  pg.scrollTop=40;const n0=window.__pis()._dbg.kdoc().pages[0].st.length;
  const ev=(t,x,y,ty,w)=>cv.dispatchEvent(new PointerEvent(t,{pointerType:ty,pointerId:ty==="pen"?7:9,clientX:r.left+x,clientY:r.top+y,bubbles:true,cancelable:true,width:w||1,height:w||1,buttons:1,isPrimary:true}));
  ev('pointerdown',100,300,'pen');for(let i=1;i<12;i++)ev('pointermove',100+i*12,300+i*20,'pen');
  await new Promise(r=>setTimeout(r,250));const hid=o.classList.contains('writing')&&getComputedStyle(document.getElementById('ktools')).opacity<.5;
  ev("pointerup",240,520,"pen");const top0=pg.scrollTop,n1=window.__pis()._dbg.kdoc().pages[0].st.length;
  await new Promise(r=>setTimeout(r,1000));const back=!o.classList.contains('writing');
  ev('pointerdown',300,600,'touch',90);for(let i=1;i<8;i++)ev('pointermove',300,600-i*30,'touch',90);ev('pointerup',300,390,'touch',90);const palmTop=pg.scrollTop;
  await new Promise(r=>setTimeout(r,1000));
  ev('pointerdown',300,600,'touch',10);for(let i=1;i<8;i++)ev('pointermove',300,600-i*30,'touch',10);const fTop=pg.scrollTop;ev('pointerup',300,390,'touch',10);
  return {top0,n0,n1,hid,back,palmTop,fTop,max:pg.scrollHeight-pg.clientHeight}});
ok("Pisanie rysikiem nie przesuwa kartki",pen.n1===pen.n0+1&&pen.top0===40,JSON.stringify(pen));
ok("Przybory chowają się podczas pisania i wracają po nim",pen.hid&&pen.back,JSON.stringify(pen));
ok("Dłoń nie przewija kartki",pen.palmTop===40,JSON.stringify(pen));
ok("Palec przewija kartkę",pen.fTop>pen.palmTop&&pen.fTop>=Math.min(pen.max,250)-1,JSON.stringify(pen));
await p.ctx.close();
}catch(e){ok("wyjątek",false,e.message)}
ok("Bez błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
