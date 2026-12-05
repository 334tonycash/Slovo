// 9.1: jedna ikona ⓘ w nagłówkach, bez rosyjskiej podpowiedzi w Odmianie, czytelne ikony trybów w grze Cyrylica,
// bez „Poprzednie dni” w Słuchaniu dnia i bez „Przepisz odręcznie” przy newsach, bez pustej kartki w Moich plikach,
// bez tła „Tramwaj”, więcej opcji własnego zdjęcia – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const page=async(th)=>{const c=await b.newContext({viewport:{width:430,height:900},colorScheme:th,hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(t=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true,theme:t}))},th);
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});return p};
const go=async(p,h,ms=900)=>{await p.evaluate(x=>location.hash=x,h);await p.waitForTimeout(ms)};
try{
const p=await page('dark');
for(const h of ['nadzis','nadzis/odm','pisanie','pisanie/opcje','pisanie/statystyki','pismo'])await go(p,h);
const ab=await p.evaluate(()=>{const a=document.querySelector('.scr-pismo .appbar-in');return [a.querySelectorAll('[data-info]').length,a.querySelector('.morebtn[data-info]').dataset.info.length]});
ok("Pismo: jedna ikona ⓘ w nagłówku po przejściach",ab[0]===1,JSON.stringify(ab));
let bad=[];for(const h of ['nadzis','nadzis/newsy','nadzis/sluch','pliki','pismo','pismo/c','pisanie','gry','ustawienia','pismo','nadzis','pismo']){await go(p,h,700);
  const n=await p.evaluate(()=>{const s=[...document.querySelectorAll('.screen')].pop(),a=s&&s.querySelector('.appbar-in');return a?a.querySelectorAll('[data-info]').length:0});if(n>1)bad.push(h+':'+n)}
ok("Żaden ekran nie ma dwóch ⓘ w nagłówku",!bad.length,bad.join(' '));
await go(p,'nadzis/odm',1200);
const hint=await p.evaluate(()=>[...document.querySelectorAll('.odhint')].map(x=>x.textContent));
ok("Odmiana dnia: podpowiedź bez rosyjskich słów",hint.length&&hint.every(t=>!/[а-яё]/i.test(t)),hint[0]);
await go(p,'pisanie',1200);
const ty=await p.evaluate(()=>[...document.querySelectorAll('.tytile .tyem')].map(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]));
ok("Gra Cyrylica (ciemny): ikony trybów nie białe na białym",ty.length===2&&ty.every(([c,bg])=>c!==bg),JSON.stringify(ty));
const src=fs.readFileSync(path.join(__dirname,'../www/app.js'),'utf8');
ok("Słuchanie dnia: bez „Poprzednie dni”",/class="dyarts">/.test(src)&&!/dyarts">[^\n]*histCalBtn/.test(src));
ok("Newsy i Słuchanie: bez „Przepisz odręcznie”",!/Przepisz odręcznie|dycopy|slcopy/.test(src));
await go(p,'pliki',1200);
ok("Moje pliki: bez tworzenia pustej kartki",await p.evaluate(()=>!document.querySelector('[data-goto="pismo/kartka"]')&&/Brak kartek/.test(document.body.textContent)));
{const c=await b.newContext({viewport:{width:430,height:900},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('bg:photo','data:image/gif;base64,R0lGODlhAQABAIAAAP8AAAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==');localStorage.setItem('settings',JSON.stringify({v868:true,bg:"tram",bgDark:"night"}))});
  const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));await q.goto(U);await q.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
  ok("Po aktualizacji: zamiast tramwaju własne zdjęcie",await q.evaluate(()=>JSON.parse(localStorage.settings).bg==="photo"&&document.getElementById('bgl').dataset.k==="photo"));
  await go(q,'ustawienia/tlo',1100);
  ok("Tło: bez Tramwaju, własne zdjęcie z opcjami",await q.evaluate(()=>!/Tramwaj/.test(document.body.textContent)&&!!document.querySelector('#sg-bgBlur [data-v="n"]')&&!!document.querySelector('#sg-bgDim [data-v="n"]')));
  await q.click('#sg-bgBlur [data-v="n"]');await q.waitForTimeout(300);
  ok("Zdjęcie bez rozmycia",await q.evaluate(()=>document.getElementById('bgl').style.getPropertyValue('--blur')==="0px"));
  await c.close()}
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWSZYSTKO OK");process.exit(fails?1:0)})();
