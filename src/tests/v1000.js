// 10.0: wygląd „Zeszyt” – papier i atrament, PT Serif w tytułach, słowo dnia odręcznie na liniaturze z marginesem,
// „Начать” jako kleks atramentu, ocena nauczyciela po ukończeniu, nowe logo i ikony, kolor powiadomień – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const page=async(th)=>{const c=await b.newContext({viewport:{width:430,height:900},colorScheme:th,hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(t=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true,theme:t}))},th);
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);return p};
const ready=p=>p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
const go=async(p,h,ms=900)=>{await p.evaluate(x=>location.hash=x,h);await p.waitForTimeout(ms)};
const R=path.join(__dirname,'..');
try{
const p=await page('light');await p.waitForTimeout(300);
ok("Ekran ładowania: odręczne С i linia marginesu",await p.evaluate(()=>!!document.querySelector('#splash .avlogo path.c')&&!!document.querySelector('#splash .avlogo path.m')));
await ready(p);await p.waitForTimeout(400);
const tk=await p.evaluate(()=>{const cs=getComputedStyle(document.documentElement);return ['--bg','--surface','--ink','--accent','--margin'].map(k=>cs.getPropertyValue(k).trim())});
ok("Jasny: papier, grafit, atrament, czerwony margines",JSON.stringify(tk)===JSON.stringify(["#F4F6F9","#FFFFFF","#1D2230","#2747B8","#D0463E"]),JSON.stringify(tk));
const fonts=await p.evaluate(async()=>{const r=[];for(const w of [400,700]){const L=await document.fonts.load(w+' 20px "ZS Serif"','Сегодня Zażółć');r.push(L.length>=2&&L.every(x=>x.status==="loaded"))}return r});
ok("PT Serif wczytany (łacina z polskimi znakami i cyrylica)",fonts.every(Boolean),JSON.stringify(fonts));
const st=await p.evaluate(()=>{const c=document.querySelector('.c-start');return {bg:getComputedStyle(c).backgroundColor,ff:getComputedStyle(c.querySelector('b')).fontFamily}});
ok("„Начать”: kleks atramentu z odręcznym napisem",st.bg==="rgb(39, 71, 184)"&&/Marck Script/.test(st.ff),JSON.stringify(st));
await go(p,'nadzis',1100);
const wd=await p.evaluate(()=>{const w=document.querySelector('.wotd'),b=w.querySelector('b'),cs=getComputedStyle(w);return {img:cs.backgroundImage,ff:getComputedStyle(b).fontFamily,col:getComputedStyle(b).color,h2:getComputedStyle(document.querySelector('.sechead h2')).fontFamily}});
ok("Słowo dnia: odręcznie atramentem na liniaturze z marginesem",/repeating-linear-gradient/.test(wd.img)&&/Marck Script/.test(wd.ff)&&wd.col==="rgb(39, 71, 184)",JSON.stringify(wd).slice(0,200));
ok("Tytuły w PT Serif",/ZS Serif/.test(wd.h2),wd.h2);
const base=await p.evaluate(()=>{const w=document.querySelector('.wotd'),r=w.getBoundingClientRect(),s=document.createElement('span');s.style.cssText='display:inline-block;width:0;height:0';w.querySelector('b').appendChild(s);const y=s.getBoundingClientRect().top-r.top;s.remove();return y});
ok("Słowo dnia stoi na linii zeszytu",Math.abs(base-95)<=3,String(base));
ok("Bez klinów i wchodzenia kart po kolei",await p.evaluate(()=>getComputedStyle(document.querySelector('.wotd'),'::after').content==="none"&&!document.querySelector('.avin')&&getComputedStyle(document.querySelector('.screen>.appbar'),'::after').content==="none"));
await go(p,'odmiana',1000);
ok("Gra: nagłówek na liniaturze, bez numeru i etykiety",await p.evaluate(()=>{const g=document.querySelector('.gq2');return !!g&&/repeating-linear-gradient/.test(getComputedStyle(g).backgroundImage)&&!g.querySelector('.gnum,.gkick')&&getComputedStyle(g,'::before').content==="none"}));
await go(p,'ustawienia/adv',1000);
ok("Kolor akcentu „Atrament” domyślny",await p.evaluate(()=>{const s=document.querySelector('.swatch[data-v="av"]');return !!s&&s.getAttribute('aria-pressed')==="true"&&/Atrament/.test(s.getAttribute('aria-label')||s.title||s.textContent)}));
const d=await page('dark');await ready(d);await d.waitForTimeout(400);
const dk=await d.evaluate(()=>{const cs=getComputedStyle(document.documentElement);return ['--bg','--surface','--ink','--accent','--on-accent'].map(k=>cs.getPropertyValue(k).trim())});
ok("Ciemny: nocny granat i jasny atrament",JSON.stringify(dk)===JSON.stringify(["#0F1218","#171B23","#E7EAF2","#8EA6FF","#0F1218"]),JSON.stringify(dk));
const css=fs.readFileSync(path.join(R,'www/index.html'),'utf8');
ok("Ocena po ukończeniu: czerwony atrament odręcznie",/\.avstamp\{[^}]*color:var\(--margin\)/.test(css)&&/\.avstamp b\{[^}]*font-family:var\(--hand\)/.test(css));
ok("Bez Unbounded i klina w stylach",!/unbounded/i.test(css)&&!/AV Display/.test(css)&&!/clip-path:polygon/.test(css.slice(css.indexOf('10.0 „Zeszyt”'))),'');
ok("Pliki PT Serif są, Unbounded usunięty",['latin','latin-ext','cyrillic'].every(s=>[400,700].every(w=>fs.existsSync(path.join(R,`www/fonts/pt-serif-${s}-${w}-normal.woff2`))))&&!fs.readdirSync(path.join(R,'www/fonts')).some(f=>/unbounded/.test(f)));
const icons=['android/res/mipmap-xxxhdpi/ic_launcher.png','android/res/mipmap-xxxhdpi/ic_launcher_fg.png','android/res/mipmap-xxxhdpi/ic_launcher_bg.png','pwa/icons/icon-512.png','pwa/icons/apple-touch-icon.png','pwa/icons/icon-maskable.png'].map(f=>path.join(R,f));
ok("Nowe ikony aplikacji (Android i PWA)",icons.every(f=>fs.existsSync(f)&&fs.statSync(f).mtimeMs>Date.parse("2026-12-06")));
ok("Ikona powiadomień: odręczne С, kolor atramentu",/Zeszyt/.test(fs.readFileSync(path.join(R,'android/res/drawable/ic_notif.xml'),'utf8'))&&/-0xd8b848/.test(fs.readFileSync(path.join(R,'android/smali/pl/oskar/rosyjski/Notif.smali'),'utf8'))&&/0xFF2747B8/.test(fs.readFileSync(path.join(R,'native/src/pl/oskar/rosyjski/Notif.java'),'utf8')));
ok("Wersja 10.x",/const VERSION="10\.\d+"/.test(fs.readFileSync(path.join(R,'www/app.js'),'utf8')));
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWSZYSTKO OK");process.exit(fails?1:0)})();
