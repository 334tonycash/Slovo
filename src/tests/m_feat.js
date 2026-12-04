// Nowe funkcje 8.1–8.11 – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs');
const U='http://localhost:8771/index.html';
(async()=>{const b=await chromium.launch();const R=[];const errs=[];
const ok=(n,c,info)=>{R.push({n,ok:!!c,info:info||""});console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const page=async(set,vp,extra)=>{const ctx=await b.newContext({viewport:vp||{width:756,height:1210},colorScheme:'dark',hasTouch:true});
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(([s,x])=>{localStorage.setItem('intro:done','true');localStorage.setItem('recent',JSON.stringify({t:'ekonomia',tab:'fiszki'}));if(s)localStorage.setItem('settings',JSON.stringify(s));
    window.__f=[];try{const o=AudioContext.prototype.createOscillator;AudioContext.prototype.createOscillator=function(){const q=o.call(this);setTimeout(()=>__f.push(Math.round(q.frequency.value)),0);return q}}catch(e){}
    if(x==="hz")window.AndroidHz={set(){},max:()=>144,now:()=>144}},[set,extra]);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(500);p.ctx=ctx;return p};
const go=async(p,h,w=1000)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w)};
const shot=(p,n)=>p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/shots_min/N_'+n+'.jpg',type:'jpeg',quality:72});
const box=(p,q)=>p.evaluate(q=>{const e=document.querySelector(q);if(!e)return null;const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},q);
const drag=async(p,a,c,n=10,up=true)=>{await p.mouse.move(a[0],a[1]);await p.mouse.down();await p.waitForTimeout(450);for(let i=1;i<=n;i++){await p.mouse.move(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n);await p.waitForTimeout(16)}await p.waitForTimeout(150);if(up)await p.mouse.up()};
try{
// --- tła ---
for(const bg of ["cyr","zorza","miasto","mgla","brzozy","mapa"]){const p=await page({bg,bgAll:false});
  const st=await p.evaluate(()=>{const l=document.getElementById('bgl');if(!l)return null;const i=l.querySelector('.bgi');return {op:getComputedStyle(l).opacity,img:getComputedStyle(i).backgroundImage}});
  const loaded=st&&await p.evaluate(u=>new Promise(r=>{const m=new Image();m.onload=()=>r(m.naturalWidth);m.onerror=()=>r(0);m.src=u}),st.img.replace(/^url\("?|"?\)$/g,""));
  ok("Tło „"+bg+"” widoczne w menu i obraz się wczytuje",st&&st.op==="1"&&loaded>0,st?st.op+" / "+loaded+" px":"brak warstwy");
  await shot(p,"bg_"+bg);
  await go(p,'ustawienia');ok("Tło „"+bg+"” ukryte poza menu (gdy „Tło na wszystkich ekranach” wyłączone)",await p.evaluate(()=>getComputedStyle(document.getElementById('bgl')).opacity)==="0");
  await p.ctx.close()}
{const p=await page({bg:"mapa",bgAll:true});await go(p,'ustawienia');ok("„Tło na wszystkich ekranach” – widać w Ustawieniach",await p.evaluate(()=>getComputedStyle(document.getElementById('bgl')).opacity)==="1");await shot(p,"bgall_set");
  await go(p,'ekonomia',1200);await shot(p,"bgall_topic");await p.ctx.close()}
{const p=await page({bgBlobs:false});ok("„Kolorowe plamy” wyłączone – brak plam",await p.evaluate(()=>getComputedStyle(document.body,'::before').display)==="none");await p.ctx.close()}
{const p=await page({bg:"zorza",bgMove:false});ok("„Ruch tła” wyłączony – tło stoi",await p.evaluate(()=>getComputedStyle(document.querySelector('#bgl .bgi')).animationName)==="none");await p.ctx.close()}
{const p=await page({bg:"zorza"});ok("„Ruch tła” włączony – tło się porusza",/bgpan/.test(await p.evaluate(()=>getComputedStyle(document.querySelector('#bgl .bgi')).animationName)));await p.ctx.close()}
// --- ustawienia Tło i kółka + własne zdjęcie ---
{const p=await page({});await go(p,'ustawienia/tlo',1200);
  ok("Ustawienia → Tło i kółka: 8 kafelków tła",await p.evaluate(()=>document.querySelectorAll('.bgt').length)===8);
  ok("Przyciemnienie ukryte przy „Brak”",await p.evaluate(()=>!document.getElementById('sg-bgDim')));
  await p.click('.bgt[data-v="miasto"]');await p.waitForTimeout(700);
  ok("Wybór „Miasto” zmienia tło i pokazuje przyciemnienie",await p.evaluate(()=>JSON.parse(localStorage.settings).bg==="miasto"&&!!document.getElementById('sg-bgDim')));
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('.bgt[data-v="photo"]')]);await fc.setFiles(require('path').resolve(__dirname,'../www/bg/brzozy.webp'));await p.waitForTimeout(1500);
  ok("Moje zdjęcie: wczytuje się, zapisuje i pokazuje rozmycie",await p.evaluate(()=>JSON.parse(localStorage.settings).bg==="photo"&&(localStorage.getItem('bg:photo')||"").length>1000&&!!document.getElementById('sg-bgBlur')),await p.evaluate(()=>Math.round((localStorage.getItem('bg:photo')||"").length/1024)+" KB"));
  await shot(p,"set_tlo");
  await p.click('[data-r="orbStyle"][data-v="tint"]');await go(p,'o',1400);ok("Kółka „Szkło w kolorze”",await p.evaluate(()=>document.documentElement.classList.contains('orb-tint')&&/blur/.test(getComputedStyle(document.querySelector('.orb.col')).backdropFilter)));await shot(p,"tint_photo");
  await p.ctx.close()}
{const p=await page({bg:"cyr",orbStyle:"smoke",theme:"light"});await go(p,'o',1400);await shot(p,"smoke_light");ok("Przydymione szkło w jasnym motywie – czytelny napis",await p.evaluate(()=>{const e=document.querySelector('.orb.col b');return getComputedStyle(e).color!=="rgb(255, 255, 255)"}));await p.ctx.close()}
// --- ekran ładowania ---
{const ctx=await b.newContext({viewport:{width:393,height:852},colorScheme:'dark',hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(()=>localStorage.setItem('intro:done','true'));
  const t0=Date.now();await p.goto(U,{waitUntil:'commit'});await p.waitForTimeout(200);
  ok("Ekran ładowania widać od pierwszej chwili z paskiem",await p.evaluate(()=>!!document.getElementById('splash')&&!!document.getElementById('spbar')));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/shots_min/N_splash.jpg',type:'jpeg',quality:72});
  await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});const dt=(Date.now()-t0)/1000;
  ok("„Najwyżej 4 sekundy” – menu najpóźniej po ~4,5 s",dt<5.2,dt.toFixed(1)+" s");await ctx.close()}
{const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true});const p=await ctx.newPage();await p.addInitScript(()=>localStorage.setItem('intro:done','true'));
  const t0=Date.now();await p.goto(U);for(let i=0;i<3;i++){await p.mouse.click(200,400);await p.waitForTimeout(90)}
  await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});ok("3 stuknięcia pomijają ładowanie",(Date.now()-t0)<2600,((Date.now()-t0)/1000).toFixed(1)+" s");await ctx.close()}
{const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true});const p=await ctx.newPage();await p.addInitScript(()=>{localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({loadSkip:false}))});
  const t0=Date.now();await p.goto(U);for(let i=0;i<3;i++){await p.mouse.click(200,400);await p.waitForTimeout(90)}
  await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});ok("Pomijanie wyłączone – 3 stuknięcia nic nie robią",(Date.now()-t0)>3500,((Date.now()-t0)/1000).toFixed(1)+" s");await ctx.close()}
{const p=await page({});await go(p,'ustawienia/adv',1000);ok("Zaawansowane: grupa „Ekran ładowania” z 2 opcjami i pomijaniem",await p.evaluate(()=>document.querySelectorAll('[data-r="loadWait"]').length===2&&!!document.querySelector('[data-sw="loadSkip"]')));await p.ctx.close()}
// --- intro przy pierwszym uruchomieniu po ładowaniu ---
{const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(1200);
  ok("Pierwsze uruchomienie: brak wprowadzenia",await p.evaluate(()=>!document.querySelector('.intro, #intro')&&!localStorage.getItem("intro:done")));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/shots_min/N_intro.jpg',type:'jpeg',quality:72});await ctx.close()}
// --- motyw ---
{const p=await page({},{width:393,height:852});await go(p,'ustawienia/wyglad',1200);
  const mc=async q=>{const bb=await (await p.$(q)).boundingBox();await p.mouse.click(bb.x+60,bb.y+bb.height/2)};
  await mc('[data-r="theme"][data-v="light"]');await p.waitForTimeout(250);await shot(p,"theme_mid");
  await mc('[data-r="theme"][data-v="dark"]');await p.waitForTimeout(900);
  ok("Zmiana motywu z animacją; w trakcie nie da się zmienić",await p.evaluate(()=>document.documentElement.dataset.theme==="light"&&JSON.parse(localStorage.settings).theme==="light"));
  await p.click('[data-r="theme"][data-v="dark"]');await p.waitForTimeout(900);ok("Po animacji motyw zmienia się normalnie",await p.evaluate(()=>document.documentElement.dataset.theme==="dark"));
  ok("Płynność (Hz) ukryta bez szybkiego ekranu",await p.evaluate(()=>!document.querySelector('[data-r="hz"]')));await p.ctx.close()}
{const p=await page({},{width:393,height:852},"hz");await go(p,'ustawienia/adv',1200);ok("Płynność (Hz) widoczna przy ekranie 144 Hz",await p.evaluate(()=>document.querySelectorAll('[data-r="hz"]').length===2));await p.ctx.close()}
// --- aura i fiszki ---
{const p=await page({});await go(p,'o',1200);await go(p,'',300);ok("„Начать” bez pulsowania i poświaty (8.63; od 8.64 tylko ostre pierścienie pieczęci)",await p.evaluate(()=>{const c=getComputedStyle(document.querySelector('.c-start'));return c.animationName==="none"&&(c.boxShadow==="none"||c.boxShadow.replace(/(rgba?|color)\([^)]*\)/g,"").split(",").every(x=>{const L=x.match(/-?[\d.]+px/g)||[];return parseFloat(L[2]||0)===0}))}));await p.ctx.close()}
{const p=await page({},{width:393,height:852});await go(p,'ekonomia',1100);await p.evaluate(()=>{const t=document.querySelector('.tab[data-tab="fiszki"]');t&&t.click()});await p.waitForTimeout(900);
  await p.click('#card .front');await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{const o=[];document.querySelectorAll('#card .fc-face button').forEach(btn=>{const q=btn.getBoundingClientRect();if(!q.width)return;const e=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);const hb=e&&e.closest('button');if(btn.closest('.fc-face[aria-hidden="true"]'))return;o.push(hb===btn)});return o});
  ok("Fiszka na odwrocie: głośnik działa (nic go nie zasłania)",r.length&&r.every(Boolean),JSON.stringify(r));await p.ctx.close()}
// --- kolizje i dźwięki ---
{const p=await page({});await go(p,'o/N',1500);
  const s=await p.evaluate(()=>[...document.querySelectorAll('#stage .sat')].map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}));
  await drag(p,s[0],s[1]);await p.waitForTimeout(100);const f1=await p.evaluate(()=>__f.splice(0));ok("Zderzenie kółek gra nutę",f1.length>0,f1.join(","));await p.waitForTimeout(1600);
  const s2=await p.evaluate(()=>[...document.querySelectorAll('#stage .sat')].map(e=>{const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}));
  await drag(p,s2[0],await box(p,'#ohome'),10,false);const hl=await p.evaluate(()=>document.getElementById('ohome').getAnimations().length);const f2=await p.evaluate(()=>__f.splice(0));await p.mouse.up();
  ok("Uderzenie w domek: podświetlenie i nuta",hl>0&&f2.length>0,f2.join(","));
  await p.waitForTimeout(1800);ok("Domek widoczny po uderzeniu",await p.evaluate(()=>+getComputedStyle(document.getElementById('ohome')).opacity>.9));
  ok("Kółka wracają na orbitę",await p.evaluate(()=>![...document.querySelectorAll('#stage .sat')].some(e=>e.classList.contains('free')||+getComputedStyle(e).opacity<.9)));await p.ctx.close()}
{const p=await page({});const c=await box(p,'#ocenter'),g=await box(p,'#gear');await drag(p,c,g,10,false);const hl=await p.evaluate(()=>document.getElementById('gear').getAnimations().length);await p.mouse.up();
  ok("Menu startowe: „Начать” o ustawienia – podświetlenie",hl>0);await p.waitForTimeout(1800);ok("„Начать” wraca na środek",await p.evaluate(()=>!document.querySelector('#ocenter.free')));await p.ctx.close()}
}catch(e){ok("Przerwanie testu",false,String(e.message).slice(0,200))}
ok("Brak błędów JS w nowych funkcjach",!errs.length,errs.slice(0,3).join(" | "));
fs.writeFileSync(''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/feat.json',JSON.stringify(R,null,1));await b.close()})();
