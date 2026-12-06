// 8.68: Awangarda jedynym stylem, tło tylko na ekranie startowym, kolor akcentu w Zaawansowanych, bez pasków przewijania, nowe animacje (od 9.1 bez tła „Tramwaj”) – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v868_'+n+'.png'});
const page=async(set,cs)=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:cs||'light',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com|googleapis/,r=>r.abort());
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(s=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');if(s)localStorage.setItem('settings',JSON.stringify(s))},set);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(700);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||900)};
const bg=p=>p.evaluate(()=>{const l=document.getElementById('bgl');if(!l)return {op:"0",img:"",k:""};return {op:getComputedStyle(l).opacity,img:getComputedStyle(l.querySelector('.bgi')).backgroundImage,k:l.dataset.k}});
try{
ok("Bez plików tła „Tramwaj”",!fs.readdirSync(path.join(__dirname,'../www/bg')).some(f=>/^tram/.test(f)));
/* starszy użytkownik: bez tła, styl klasyczny, fioletowy akcent */
let p=await page({theme:"light",bg:"tram",bgDark:"night",design:"classic",accentC:"purple",bgAll:true,orbStyle:"tint",bgBlobs:true,v866:true});
const st=await p.evaluate(()=>({s:JSON.parse(localStorage.settings),av:document.documentElement.classList.contains('av'),acc:document.documentElement.dataset.acc}));
ok("Po aktualizacji: zamiast tramwaju brak tła",st.s.bg==="none"&&!("bgDark" in st.s)&&st.s.bgWhere==="start",JSON.stringify([st.s.bg,st.s.bgWhere]));
await go(p,'ustawienia/tlo',1100);await p.click('[data-act="bg"][data-v="zorza"]');await p.waitForTimeout(400);await go(p,'',1200);
ok("Po aktualizacji: Awangarda i czerwień, stare ustawienia stylu usunięte",st.av&&st.acc==="av"&&!("design" in st.s)&&!("orbStyle" in st.s)&&!("bgBlobs" in st.s)&&!("bgAll" in st.s));
let g=await bg(p);ok("Ekran startowy: tło w pełni",g.op==="1"&&/zorza\.webp/.test(g.img),JSON.stringify(g));
await shot(p,"start_jasny");
await go(p,'ustawienia');g=await bg(p);ok("„Ekran startowy” – w Ustawieniach spokojny papier",g.op==="0",g.op);
/* ustawienia tła */
await go(p,'ustawienia/tlo',1100);
ok("Ustawienia → Tło: wybór miejsca, bez Tramwaju, z przyciemnieniem",await p.evaluate(()=>!!document.querySelector('[data-r="bgWhere"][data-v="soft"]')&&!document.getElementById('sg-bgDark')&&!!document.getElementById('sg-bgDim')&&!/Tramwaj/.test(document.body.textContent)));
ok("Bez ustawień stylu kółek i kolorowych plam",await p.evaluate(()=>!document.querySelector('[data-r="orbStyle"]')&&!document.querySelector('[data-s="bgBlobs"]')&&!/Kolorowe plamy/.test(document.body.textContent)));
await p.click('[data-r="bgWhere"][data-v="soft"]');await p.waitForTimeout(600);
g=await bg(p);ok("„Start i delikatnie wszędzie” – tło przygaszone w Ustawieniach",g.op==="1"&&await p.evaluate(()=>document.documentElement.classList.contains('bgsoft')));
await shot(p,"delikatnie");
await p.click('[data-r="bgWhere"][data-v="all"]');await p.waitForTimeout(600);
ok("„Wszędzie” – tło pod każdym ekranem",await p.evaluate(()=>document.documentElement.classList.contains('bgall')&&!document.documentElement.classList.contains('bgsoft')));
/* styl: bez wyboru Klasyczny, kolor akcentu w Zaawansowanych */
await go(p,'ustawienia/wyglad');ok("Motyw: bez wyboru stylu „Klasyczny”",await p.evaluate(()=>!document.getElementById('sg-design')&&!/Klasyczny/.test(document.body.textContent)));
await go(p,'ustawienia');ok("Ekran Ustawień: bez kolorów akcentu",await p.evaluate(()=>!document.querySelector('.swatch')));
await go(p,'ustawienia/adv');ok("Zaawansowane: kolor akcentu",await p.evaluate(()=>document.querySelectorAll('.swatch').length>=5&&!!document.querySelector('.swatch[data-v="av"][aria-pressed="true"]')));
await p.click('.swatch[data-v="blue"]');await p.waitForTimeout(300);
ok("Zmiana koloru akcentu działa",await p.evaluate(()=>document.documentElement.dataset.acc==="blue"&&JSON.parse(localStorage.settings).accentC==="blue"));
await p.click('.swatch[data-v="av"]');await p.waitForTimeout(200);
/* bez pasków przewijania */
const sb=await p.evaluate(()=>{const d=document.createElement('div');d.style.cssText='width:100px;height:100px;overflow:scroll;position:absolute;top:0';d.innerHTML='<div style="width:300px;height:300px"></div>';document.body.appendChild(d);const w=d.offsetWidth-d.clientWidth,h=d.offsetHeight-d.clientHeight;d.remove();return [w,h]});
ok("Bez pasków przewijania",sb[0]===0&&sb[1]===0,JSON.stringify(sb));
/* od 10.0: ekran wchodzi jednym ruchem – bez kart wchodzących po kolei i bez cięcia pod paskiem tytułu */
await p.evaluate(()=>{location.hash="nadzis"});await p.waitForTimeout(90);
const an=await p.evaluate(()=>({n:document.querySelectorAll('.avin').length,cut:getComputedStyle(document.querySelector('.screen>.appbar'),'::after').animationName,scr:getComputedStyle(document.querySelector('.screen.enter-fwd>.sec,.screen.enter-fwd>main,.screen.enter-fwd>:not(.appbar)')||document.body).animationName}));
ok("Nowy ekran: bez kart po kolei i bez cięcia",an.n===0&&an.cut==="none",JSON.stringify(an));
await p.ctx.close();
/* ciemny motyw: nocna wersja; „Jasny” i „Bez obrazu” */
for(const [v,re] of [["night",/zorza\.webp/]]){
  p=await page({theme:"dark",bg:"zorza",v868:true},'dark');g=await bg(p);
  ok("Ciemny motyw: tło na starcie",re.test(g.img)&&g.op==="1",JSON.stringify(g));
  if(v==="night")await shot(p,"start_noc");
  if(v==="night"){/* kafelki pisma i karty trybów – bez kolorów klasycznego stylu */
    await go(p,'pismo',1000);const c=await p.evaluate(()=>{const t=document.querySelector('.hwtile'),s=document.createElement('i');s.style.color='var(--surface)';document.body.appendChild(s);const sur=getComputedStyle(s).color;s.remove();return {bg:getComputedStyle(t).backgroundColor,sur}});
    ok("Ciemny: kafelki liter spokojne (bez tęczy)",c.bg===c.sur,JSON.stringify(c));
    await go(p,'pisanie',1000);const ty=await p.evaluate(()=>[...document.querySelectorAll('.tytile')].map(t=>getComputedStyle(t).getPropertyValue('--oc').trim()+"|"+getComputedStyle(t.querySelector('.tyem')||t).backgroundColor));
    ok("Ciemny: karty trybów klawiatury bez turkusu i pomarańczu",ty.every(x=>!/64, 200, 224|255, 159, 10|48, 176, 199|255, 149, 0/.test(x)),ty.join(" ; "));}
  await p.ctx.close()}
/* spokojne sterowanie */
p=await page({theme:"light",v868:true});await go(p,'ustawienia/adv');
const ctl=await p.evaluate(()=>{const on=document.querySelector('.switch[aria-checked="true"] .tr'),i=document.querySelector('.infoi'),ink=getComputedStyle(document.body).color;return {sw:on&&getComputedStyle(on).backgroundColor,ink,info:i&&getComputedStyle(i).color}});
ok("Przełączniki w kolorze tekstu (nie zielone)",ctl.sw===ctl.ink,JSON.stringify(ctl));
await go(p,'imgra');ok("Wybrane chipy w kolorze tekstu (nie czerwone)",await p.evaluate(()=>{const c=document.querySelector('.chip[aria-pressed="true"]');return !!c&&getComputedStyle(c).backgroundColor===getComputedStyle(document.body).color}));
await shot(p,"imgra");
await p.ctx.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWSZYSTKO OK");process.exit(fails?1:0)})();
