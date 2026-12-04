// 8.66: wygląd „Awangarda” (konstruktywizm), nowe logo, miękkie dźwięki, gumka na kartce – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v866_'+n+'.png'});
const page=async(ls,cs)=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:cs||'dark',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com|googleapis/,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))},ls);
  await p.goto(U);p.ctx=ctx;return p};
const ready=p=>p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||700)};
try{
/* ikony: С z czerwonym klinem na papierze */
const icons=['pwa/icons/icon-512.png','pwa/icons/icon-maskable.png','android/res/mipmap-xxxhdpi/ic_launcher.png','android/res/mipmap-xxxhdpi/ic_launcher_fg.png'].map(f=>path.join(__dirname,'..',f));
ok("Nowe ikony aplikacji (Android i PWA)",icons.every(f=>fs.existsSync(f)&&fs.statSync(f).mtimeMs>Date.parse("2026-12-04")));
/* użytkownik z wyglądem „Uniwersytecki” – po aktualizacji Awangarda */
let p=await page({settings:{design:"uj",accentC:"uj",theme:"dark",v864:true}});
await p.waitForTimeout(500);
ok("Ekran ładowania: znak С z klinem",await p.evaluate(()=>!!document.querySelector('#splash .avlogo .w')&&getComputedStyle(document.querySelector('#splash .avlogo')).display!=="none"));
await ready(p);await p.waitForTimeout(500);
const st=await p.evaluate(()=>{const r=document.documentElement,cs=getComputedStyle(r);return {av:r.classList.contains('av'),uj:r.classList.contains('uj'),acc:r.dataset.acc,set:JSON.parse(localStorage.settings),
  bg:cs.getPropertyValue('--bg').trim(),red:cs.getPropertyValue('--red').trim(),sans:getComputedStyle(document.body).fontFamily,map:!!document.getElementById('ujmap')||!!window.EURAZJA}});
ok("Po aktualizacji: Awangarda zamiast Uniwersyteckiego",st.av&&!st.uj&&st.acc==="av"&&st.set.design==="av"&&st.set.accentC==="av",JSON.stringify([st.acc,st.set.design]));
ok("Ciemny: grafit i jedna czerwień",st.bg==="#141415"&&st.red==="#E5483B",st.bg+" "+st.red);
ok("Bez mapy i medalionów UJ",!st.map);
ok("Tekst w kroju Onest",/^"AV Sans"/.test(st.sans),st.sans);
const fonts=await p.evaluate(async()=>{const r=[];for(const [f,ws] of [["AV Sans",[400,500,600]],["AV Display",[400,500]]])for(const w of ws){const L=await document.fonts.load(w+' 16px "'+f+'"','Начать Zażółć').catch(()=>[]);r.push(L.length>=3&&L.every(x=>x.status==="loaded"))}return r});
ok("Czcionki Onest i Unbounded wczytane (łacina z polskimi znakami i cyrylica)",fonts.every(Boolean),JSON.stringify(fonts));
const cs=await p.evaluate(()=>{const c=document.querySelector('.c-start'),a=getComputedStyle(c,'::after');return {bg:getComputedStyle(c).backgroundColor,ff:getComputedStyle(c.querySelector('b')).fontFamily,w:a.backgroundColor,clip:a.clipPath,anim:getComputedStyle(c).animationName}});
ok("„Начать” – koło przecięte czerwonym klinem, napis Unbounded, bez pulsowania",cs.bg==="rgb(237, 237, 237)"&&/AV Display/.test(cs.ff)&&cs.w==="rgb(229, 72, 59)"&&/polygon/.test(cs.clip)&&cs.anim==="none",JSON.stringify(cs));
await shot(p,"home_dark");
await p.click('.c-start');await p.waitForTimeout(1000);
const orb=await p.evaluate(()=>{const o=[...document.querySelectorAll('.orb.col')].find(x=>!x.classList.contains('c-start')&&!x.classList.contains('center'));if(!o)return null;const c=getComputedStyle(o);return {bg:c.backgroundColor,ic:getComputedStyle(o.querySelector('.ic')).color}});
ok("Kółka menu płaskie, ikony w kolorze tekstu",orb&&orb.bg==="rgb(28, 28, 30)"&&orb.ic==="rgb(237, 237, 237)",JSON.stringify(orb));
await go(p,'nadzis',1000);
const wd=await p.evaluate(()=>{const w=document.querySelector('.wotd');if(!w)return null;const a=getComputedStyle(w,'::after');return {ff:getComputedStyle(w.querySelector('b')).fontFamily,wedge:a.backgroundColor,h2:getComputedStyle(document.querySelector('.sechead h2')).fontFamily}});
ok("Słowo dnia jak mały plakat: Unbounded i czerwony klin; tytuły w Unbounded",wd&&/AV Display/.test(wd.ff)&&wd.wedge==="rgb(229, 72, 59)"&&/AV Display/.test(wd.h2),JSON.stringify(wd));
await shot(p,"nadzis_dark");
/* dźwięki: wszystkie przez wspólną szynę z kompresorem, bez błędów */
const snd=await p.evaluate(()=>{const C=window.AudioContext;let comp=0,osc=0;const P1=C.prototype.createDynamicsCompressor,P2=C.prototype.createOscillator;
  C.prototype.createDynamicsCompressor=function(){comp++;return P1.call(this)};C.prototype.createOscillator=function(){osc++;return P2.call(this)};
  let err="";for(const k of ["tap","flip","ok","no","combo","done","gold","badge","stamp","ring","swipe"]){try{__fx("sfx",k,2)}catch(e){err+=k+":"+e.message}}return {comp,osc,err}});
ok("Nowe dźwięki (marimba, bańka, miękki akord) grają bez błędów",!snd.err&&snd.osc>=20,JSON.stringify(snd));
/* ukończenie: plakatowy pasek „Зачёт” i geometryczne konfetti */
await p.evaluate(()=>__fx("c",true,["Зачёт","zadania dnia"]));await p.waitForTimeout(600);
const fx=await p.evaluate(()=>({st:!!document.querySelector('.avstamp'),txt:(document.querySelector('.avstamp b')||{}).textContent,conf:!!document.querySelector('canvas.avconf'),old:!!document.querySelector('.ujstamp,canvas.confetti')}));
ok("Ukończenie: pasek „Зачёт” z klinem i geometryczne konfetti",fx.st&&fx.txt==="Зачёт"&&fx.conf&&!fx.old,JSON.stringify(fx));
await shot(p,"stamp");
await p.waitForTimeout(3200);
ok("Pasek i konfetti znikają same",await p.evaluate(()=>!document.querySelector('.avstamp')&&!document.querySelector('canvas.avconf')));
/* Klasyczny – poprzedni wygląd */
await go(p,'ustawienia/wyglad',900);
ok("Ustawienia: Styl Awangarda / Klasyczny",await p.evaluate(()=>!!document.querySelector('#sg-design button[data-v="av"][aria-pressed="true"]')));
await p.click('#sg-design button[data-v="classic"]');await p.waitForTimeout(600);
const cl=await p.evaluate(()=>({av:document.documentElement.classList.contains('av'),d:JSON.parse(localStorage.settings).design,ff:getComputedStyle(document.body).fontFamily}));
ok("„Klasyczny” przywraca poprzedni wygląd",!cl.av&&cl.d==="classic"&&!/AV Sans/.test(cl.ff),JSON.stringify(cl));
await p.ctx.close();
/* jasny: papier i czerwień z białym napisem */
p=await page({settings:{theme:"light"}},'light');await ready(p);await p.waitForTimeout(500);
const lt=await p.evaluate(()=>{const cs=getComputedStyle(document.documentElement),c=getComputedStyle(document.querySelector('.c-start'));return {bg:cs.getPropertyValue('--bg').trim(),acc:cs.getPropertyValue('--accent').trim(),on:cs.getPropertyValue('--on-accent').trim(),start:c.backgroundColor}});
ok("Jasny: papier, czarne koło, czerwień z białym napisem",lt.bg==="#F4F1EA"&&lt.start==="rgb(28, 26, 23)"&&lt.on==="#fff",JSON.stringify(lt));
await shot(p,"home_light");
/* gumka na kartce */
await p.evaluate(()=>{__pis().startKartka(null,null,{t:"Notatka",say:"Тест."});location.hash="pismo/kartka"});await p.waitForTimeout(1200);
ok("Kartka: przycisk gumki obok „Cofnij”",await p.evaluate(()=>{const u=document.getElementById('kundo'),e=document.getElementById('ker');return !!e&&u.nextElementSibling===e}));
const box=await p.evaluate(()=>{const r=document.getElementById('kcv').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width}});
const line=async(x0,y0,x1,y1)=>{await p.mouse.move(box.x+x0,box.y+y0);await p.mouse.down();for(let i=1;i<=12;i++)await p.mouse.move(box.x+x0+(x1-x0)*i/12,box.y+y0+(y1-y0)*i/12);await p.mouse.up()};
const n=()=>p.evaluate(()=>__pis()._dbg.kdoc().pages[0].st.length);
await line(40,80,240,80);await line(40,160,240,160);
ok("Rysowanie: dwie kreski",await n()===2);
await p.click('#ker');
ok("Stuknięcie włącza gumkę",await p.evaluate(()=>document.getElementById('ker').classList.contains('on')));
await line(140,50,140,110);
ok("Gumka (cała kreska) zmazuje przeciętą kreskę",await n()===1,String(await n()));
await shot(p,"gumka");
await p.click('#kundo');await p.waitForTimeout(150);
ok("„Cofnij” przywraca zmazaną kreskę",await n()===2,String(await n()));
const kb=await p.evaluate(()=>{const r=document.getElementById('ker').getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}});
await p.mouse.move(kb.x,kb.y);await p.mouse.down();await p.waitForTimeout(700);await p.mouse.up();await p.waitForTimeout(200);
ok("Przytrzymanie gumki: tryb „fragment”",await p.evaluate(()=>document.getElementById('ker').dataset.m==="part"&&document.getElementById('ker').classList.contains('on')&&JSON.parse(localStorage.getItem('hw:erm'))==="part"));
await line(140,130,140,190);
const parts=await p.evaluate(()=>__pis()._dbg.kdoc().pages[0].st.map(s=>s.length));
ok("Gumka (fragment) przecina kreskę na dwie części",parts.length===3,JSON.stringify(parts));
await p.click('#ker');
ok("Drugie stuknięcie wyłącza gumkę",await p.evaluate(()=>!document.getElementById('ker').classList.contains('on')));
await line(40,240,240,240);
ok("Po wyłączeniu gumki znów się rysuje",await n()===4,String(await n()));
await p.ctx.close();
/* klasyczny zostaje klasycznym */
p=await page({settings:{design:"classic",accentC:"purple",v864:true,v866:true}});await p.waitForTimeout(600);
ok("Klasyczny po restarcie – bez znaku Awangardy",await p.evaluate(()=>!document.documentElement.classList.contains('av')&&getComputedStyle(document.querySelector('#splash .avlogo')).display==="none"));
await p.ctx.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWszystko OK");process.exit(fails?1:0)})();
