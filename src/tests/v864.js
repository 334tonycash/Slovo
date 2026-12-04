// 8.64: wygląd „Uniwersytecki” (UJ – studia eurazjatyckie i rosjoznawstwo): kolory, czcionki, mapa, dźwięki, pieczątka – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v864_'+n+'.png'});
const page=async(ls,cs)=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:cs||'dark',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com|googleapis/,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))},ls);
  await p.goto(U);p.ctx=ctx;return p};
const ready=p=>p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||700)};
try{
/* stare ustawienia (fioletowy akcent sprzed 8.64) – po aktualizacji wygląd Uniwersytecki */
let p=await page({settings:{accentC:"purple",theme:"dark",v863:true}});
await p.waitForTimeout(700);
ok("Ekran ładowania: mapa Eurazji rysuje się pod powitaniem",await p.evaluate(()=>!!document.querySelector('#splash .ujm .ml')));
await ready(p);await p.waitForTimeout(500);
const st=await p.evaluate(()=>{const r=document.documentElement,cs=getComputedStyle(r);return {uj:r.classList.contains('uj'),acc:r.dataset.acc,set:JSON.parse(localStorage.settings),
  bg:cs.getPropertyValue('--bg').trim(),gold:cs.getPropertyValue('--gold').trim(),sans:getComputedStyle(document.body).fontFamily}});
ok("Po aktualizacji: wygląd Uniwersytecki i akcent UJ",st.uj&&st.acc==="uj"&&st.set.design==="uj"&&st.set.accentC==="uj",JSON.stringify([st.acc,st.set.design]));
ok("Ciemny: granatowe tło i złoto",st.bg==="#0A1424"&&st.gold==="#E9B949",st.bg+" "+st.gold);
ok("Tekst w kroju Ubuntu (UJ Sans)",/^"UJ Sans"/.test(st.sans),st.sans);
ok("Mapa Eurazji z Krakowem pod ekranem startowym",await p.evaluate(()=>{const m=document.getElementById('ujmap');return !!m&&getComputedStyle(m).opacity==="1"&&!!m.querySelector('.mk')}));
const fonts=await p.evaluate(async()=>{const r=[];for(const f of ["UJ Sans","UJ Serif"])for(const w of [400,700]){const L=await document.fonts.load(w+' 16px "'+f+'"','Начать Zażółć').catch(()=>[]);r.push(L.length>=3&&L.every(x=>x.status==="loaded"))}return r});
ok("Czcionki UJ wczytane (łacina z polskimi znakami i cyrylica)",fonts.every(Boolean),JSON.stringify(fonts));
const seal=await p.evaluate(()=>{const c=document.querySelector('.c-start');const cs=getComputedStyle(c),b=getComputedStyle(c.querySelector('b'));return {bg:cs.backgroundColor,ff:b.fontFamily,anim:cs.animationName}});
ok("„Начать” – złota pieczęć z szeryfowym napisem",seal.bg==="rgb(233, 185, 73)"&&/UJ Serif/.test(seal.ff),JSON.stringify(seal));
await shot(p,"home_dark");
await p.click('.c-start');await p.waitForTimeout(1200);
const orb=await p.evaluate(()=>{const o=[...document.querySelectorAll('.orb.col')].find(x=>!x.classList.contains('c-start')&&!x.classList.contains('center'));if(!o)return null;const cs=getComputedStyle(o);return {bg:cs.backgroundColor,sh:cs.boxShadow,ff:getComputedStyle(o.querySelector('b')).fontFamily}});
ok("Kółka menu – medaliony z podwójnym pierścieniem",orb&&orb.bg==="rgb(17, 30, 51)"&&(orb.sh.match(/inset/g)||[]).length>=3&&/UJ Serif/.test(orb.ff),orb&&orb.bg);
await shot(p,"menu_dark");
await go(p,'nadzis',900);
ok("Nagłówki szeryfowe",await p.evaluate(()=>/UJ Serif/.test(getComputedStyle(document.querySelector('.sechead h2')).fontFamily)));
/* dźwięki: struna, dzwony, pieczątka – syntezowane bez błędów */
const snd=await p.evaluate(()=>{const C=window.AudioContext;let made=0;const P=C.prototype.createBufferSource;C.prototype.createBufferSource=function(){made++;return P.call(this)};
  let err="";for(const k of ["tap","flip","ok","no","combo","done","gold","badge","stamp","ring","swipe"]){try{__fx("sfx",k,2)}catch(e){err+=k+":"+e.message}}return {made,err}});
ok("Dźwięki UJ (struna, dzwony, kartka, pieczątka) grają bez błędów",!snd.err&&snd.made>=6,JSON.stringify(snd));
/* pieczątka „Зачёт” i złoty pył za ukończony dzień */
await p.evaluate(()=>__fx("c",true,["Зачёт","задания дня"]));await p.waitForTimeout(700);
const fx=await p.evaluate(()=>({st:!!document.querySelector('.ujstamp'),txt:(document.querySelector('.ujstamp b')||{}).textContent,dust:!!document.querySelector('canvas.ujdust'),conf:!!document.querySelector('canvas.confetti')}));
ok("Pieczątka „Зачёт” i złoty pył zamiast kolorowego konfetti",fx.st&&fx.txt==="Зачёт"&&fx.dust&&!fx.conf,JSON.stringify(fx));
await shot(p,"stamp");
await p.waitForTimeout(3600);
ok("Pieczątka i pył znikają same",await p.evaluate(()=>!document.querySelector('.ujstamp')&&!document.querySelector('canvas.ujdust')));
/* przełączenie na Klasyczny – poprzedni wygląd, bez mapy i pieczątki */
await go(p,'ustawienia/wyglad',900);
await p.click('#sg-design button[data-v="classic"]');await p.waitForTimeout(600);
const cl=await p.evaluate(()=>({uj:document.documentElement.classList.contains('uj'),map:!!document.getElementById('ujmap'),d:JSON.parse(localStorage.settings).design,ff:getComputedStyle(document.body).fontFamily}));
ok("„Klasyczny” przywraca poprzedni wygląd",!cl.uj&&!cl.map&&cl.d==="classic"&&!/UJ Sans/.test(cl.ff),JSON.stringify(cl));
await p.evaluate(()=>__fx("c",true,["Зачёт",""]));await p.waitForTimeout(300);
ok("W Klasycznym zwykłe konfetti, bez pieczątki",await p.evaluate(()=>!document.querySelector('.ujstamp')&&!!document.querySelector('canvas.confetti')));
await p.ctx.close();
/* jasny: papier i niebieski UJ z białym napisem */
p=await page({settings:{theme:"light"}},'light');await ready(p);await p.waitForTimeout(500);
const lt=await p.evaluate(()=>{const cs=getComputedStyle(document.documentElement),c=getComputedStyle(document.querySelector('.c-start'));return {bg:cs.getPropertyValue('--bg').trim(),acc:c.backgroundColor,fg:c.color}});
ok("Jasny: papierowe tło, pieczęć w niebieskim UJ z białym napisem",lt.bg==="#F4F1EA"&&lt.acc==="rgb(0, 92, 167)"&&lt.fg==="rgb(255, 255, 255)",JSON.stringify(lt));
await shot(p,"home_light");
await p.ctx.close();
/* klasyczny zostaje klasycznym po ponownym uruchomieniu (bez mapy na ekranie ładowania) */
p=await page({settings:{design:"classic",accentC:"purple",v864:true}});await p.waitForTimeout(600);
ok("Klasyczny po restarcie – bez mapy na ekranie ładowania",await p.evaluate(()=>!document.querySelector('.ujm')&&!document.documentElement.classList.contains('uj')));
await p.ctx.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWszystko OK");process.exit(fails?1:0)})();
