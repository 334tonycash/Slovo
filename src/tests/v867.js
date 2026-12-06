// 8.67: bez fioletu, kółka tematów w stylu Awangardy, tłumaczenie od razu + AI, kartka jak aplikacja do pisania na tablecie – OK / BŁĄD
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v867_'+n+'.png'});
const page=async(ls,o)=>{o=o||{};const ctx=await b.newContext({viewport:o.vp||{width:430,height:900},colorScheme:o.cs||'dark',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory|accounts\.google\.com|googleapis/,r=>r.abort());
  if(o.routes)await o.routes(ctx);
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))},ls);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||800)};
/* fiolet na ekranie: odcień 235–300°, wyraźnie nasycony */
const purple=p=>p.evaluate(()=>{const hue=s=>{const m=s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/);if(!m||(m[4]!=null&&+m[4]<.15))return null;const [r,g,b]=[+m[1],+m[2],+m[3]].map(x=>x/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b);if(mx-mn<.25)return null;
    let h=mx===r?(g-b)/(mx-mn):mx===g?2+(b-r)/(mx-mn):4+(r-g)/(mx-mn);h*=60;if(h<0)h+=360;return h};
  const out=[];document.querySelectorAll('body *').forEach(el=>{const r=el.getBoundingClientRect();if(!r.width||!r.height)return;const cs=getComputedStyle(el);
    for(const k of ["color","backgroundColor","borderTopColor"]){const h=hue(cs[k]);if(h!=null&&h>=235&&h<=300&&(k!=="borderTopColor"||parseFloat(cs.borderTopWidth)>0)&&(k!=="color"||el.textContent.trim()||el.querySelector('svg')))out.push(el.className+" "+k+" "+cs[k])}
    const bi=cs.backgroundImage;if(bi&&bi!=="none"){const m=bi.match(/rgba?\([^)]+\)/g)||[];m.forEach(c=>{const h=hue(c);if(h!=null&&h>=235&&h<=300)out.push(el.className+" bg-image")})}});return out.slice(0,5)});
try{
const src=fs.readFileSync(path.join(__dirname,'../www/app.js'),'utf8')+fs.readFileSync(path.join(__dirname,'../www/index.html'),'utf8');
ok("W kodzie nie ma fioletowych kolorów",!/#(5856D6|5E5CE6|AF52DE|BF5AF2)/i.test(src));
ok("„Poprzednie dni” bez ikony kalendarza",/data-cal>Poprzednie dni<\/button>/.test(src));
let p=await page({});
for(const [h,n] of [["o","menu"],["o/N","nauka"],["ustawienia","ustawienia"],["ustawienia/ai","ai"]]){await go(p,h);const pu=await purple(p);ok("Bez fioletu: "+n,!pu.length,pu.join(" | "))}
/* kółka tematów: płaskie, jak reszta Awangardy */
const gi=await p.evaluate(()=>{const b=[...document.querySelectorAll('.orb.sat')].find(x=>/^g\d+$/.test(x.dataset.k));return b?b.dataset.k.slice(1):"0"});
await go(p,"o/"+gi,1200);
const orb=await p.evaluate(()=>{const o=document.querySelector('.orb.b-topic');if(!o)return null;const cs=getComputedStyle(o),root=getComputedStyle(document.documentElement);
  const sur=document.createElement('i');sur.style.color='var(--surface)';document.body.appendChild(sur);const s=getComputedStyle(sur).color;sur.remove();
  return {bg:cs.backgroundColor,img:cs.backgroundImage,sur:s,border:cs.borderTopColor,bw:cs.borderTopWidth,ring:o.classList.contains('ring')}});
ok("Kółka tematów: tło jak karta, bez niebieskiego",orb&&(orb.bg===orb.sur||/rgb\(28, 28, 30\)/.test(orb.img))&&!/0, 1[23]\d, 2\d\d|26, 147|47, 166/.test(orb.img+orb.border),JSON.stringify(orb));
const pu2=await purple(p);ok("Bez fioletu i niebieskich obwódek na poziomie tematów",!pu2.length,pu2.join(" | "));
await shot(p,"tematy");
await p.ctx.close();

/* tłumaczenie: najpierw szybkie (Google), potem AI zastępuje wynik */
let gemBody=null;
p=await page({"ai:cfg":{gkey:"A".repeat(30)}},{routes:async ctx=>{
  await ctx.route(/translate\.googleapis\.com/,r=>{const q=new URL(r.request().url()).searchParams.get('q');r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify(q.includes(' ')?[[["Szybkie zdanie.",q]]]:[[["kwiczeć",q]],[["czasownik",["kwiczeć","piszczeć"]]]])})});
  await ctx.route(/generativelanguage\.googleapis\.com/,async r=>{gemBody={url:r.request().url(),b:JSON.parse(r.request().postData())};await new Promise(z=>setTimeout(z,1500));
    const one=!/Przetłumacz:/.test(JSON.stringify(gemBody.b));r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'},body:JSON.stringify({candidates:[{content:{parts:[{text:one?"piszczeć, kwiczeć":"Zdanie od AI."}]}}]})})})}});
const t0=Date.now();await p.evaluate(()=>window.__fx("word","зюзюкать","Поросёнок зюзюкать начал."));
await p.waitForFunction(()=>/kwiczeć/.test((document.getElementById('nwres')||{}).textContent||""),null,{timeout:5000}).catch(()=>{});
const q1=await p.evaluate(()=>({t:document.getElementById('nwres').textContent}));
ok("Słowo: szybkie tłumaczenie od razu, z dopiskiem „AI poprawia…”",/kwiczeć, piszczeć/.test(q1.t)&&/AI poprawia/.test(q1.t)&&Date.now()-t0<1500,q1.t+" · "+(Date.now()-t0)+" ms");
await shot(p,"slowo_szybkie");
await p.waitForFunction(()=>/tłumaczenie AI/.test(document.getElementById('nwres').textContent),null,{timeout:6000}).catch(()=>{});
const q2=await p.evaluate(()=>document.getElementById('nwres').textContent);
ok("Słowo: po chwili tłumaczenie z AI zastępuje szybkie",/piszczeć, kwiczeć/.test(q2)&&/tłumaczenie AI/.test(q2)&&!/AI poprawia/.test(q2),q2);
ok("AI: szybki model bez myślenia i z limitem długości",gemBody&&/flash-lite/.test(gemBody.url)&&gemBody.b.generationConfig.maxOutputTokens>0,gemBody&&gemBody.url.split('/').pop()+" "+JSON.stringify(gemBody.b.generationConfig));
await p.click('#nwsent');await p.waitForTimeout(400);
ok("Zdanie: od razu szybkie tłumaczenie",/Szybkie zdanie\./.test(await p.evaluate(()=>document.getElementById('nwsentpl').textContent)));
await p.waitForFunction(()=>/Zdanie od AI/.test(document.getElementById('nwsentpl').textContent),null,{timeout:6000}).catch(()=>{});
ok("Zdanie: potem wersja AI",/Zdanie · AI\s*Zdanie od AI\./.test(await p.evaluate(()=>document.getElementById('nwsentpl').textContent)));
const btn=await p.evaluate(()=>{const g=[...document.querySelectorAll('.wpop .nwlinks .btn')].map(x=>getComputedStyle(x)),pr=getComputedStyle(document.getElementById('nwadd')),cl=getComputedStyle(document.querySelector('.wpop [data-close]'));
  const sur=document.createElement('i');sur.style.color='var(--surface)';document.body.appendChild(sur);const s=getComputedStyle(sur).color;sur.remove();return {sec:g.map(x=>x.backgroundColor).concat(cl.backgroundColor),s,pr:pr.backgroundColor}});
ok("Okienko słowa: przyciski spokojne, tylko „Do fiszek” w kolorze atramentu",btn.sec.every(x=>x===btn.s)&&/142, 166, 255/.test(btn.pr),JSON.stringify(btn));
await shot(p,"slowo_ai");
/* drugi raz – z pamięci, od razu wersja AI */
await p.evaluate(()=>document.querySelector('.wpop [data-close]').click());await p.waitForTimeout(500);gemBody=null;
await p.evaluate(()=>window.__fx("word","зюзюкать",""));await p.waitForTimeout(300);
ok("Drugi raz: tłumaczenie AI z pamięci, bez pytania sieci",/tłumaczenie AI/.test(await p.evaluate(()=>document.getElementById('nwres').textContent))&&!gemBody);
await p.ctx.close();
/* bez internetu do tłumaczy – komunikat zamiast wiecznego „Tłumaczę…” */
p=await page({});const t1=Date.now();await p.evaluate(()=>window.__fx("word","зюзюкать",""));
await p.waitForFunction(()=>/Nie znalazłem/.test(document.getElementById('nwres').textContent),null,{timeout:20000}).catch(()=>{});
ok("Tłumacz nie odpowiada – jasny komunikat",/Nie znalazłem/.test(await p.evaluate(()=>document.getElementById('nwres').textContent)),(Date.now()-t1)+" ms");
await p.ctx.close();

/* kartka: jasny papier w ciemnym motywie, pływający pasek narzędzi */
for(const [vp,n] of [[{width:430,height:900},"telefon"],[{width:1024,height:1366},"tablet"]]){
p=await page({},{vp});
await p.evaluate(()=>{__pis().startKartka(null,null,{t:"Notatka",say:"Тест. Второе."});location.hash="pismo/kartka"});await p.waitForTimeout(1200);
const ui=await p.evaluate(()=>{const tb=document.getElementById('ktools'),r=tb.getBoundingClientRect(),cv=document.getElementById('kcv'),c=cv.getContext('2d').getImageData(cv.width-6,cv.height-6,1,1).data;
  return {ids:["kpen","khl","ker","kundo","kredo"].every(i=>tb.querySelector('#'+i)),pos:getComputedStyle(tb).position,bottom:innerHeight-r.bottom,paper:[...c].slice(0,3),
    ply:!!document.querySelector('#kply #kpp'),pager:!!document.querySelector('.kbar #kpager #kpn')}});
ok("Kartka ("+n+"): pasek narzędzi na dole, pióro, zakreślacz, gumka, cofnij, ponów",ui.ids&&ui.pos==="fixed"&&ui.bottom>8&&ui.bottom<60,JSON.stringify(ui));
ok("Kartka ("+n+"): papier jasny także w ciemnym motywie",ui.paper.every(x=>x>235),ui.paper.join(","));
ok("Kartka ("+n+"): odtwarzacz w kapsule, strony na górnym pasku",ui.ply&&ui.pager);
const box=await p.evaluate(()=>{const r=document.getElementById('kcv').getBoundingClientRect();return {x:r.left,y:r.top,w:r.width}});
const line=async(y0)=>{await p.mouse.move(box.x+40,box.y+y0);await p.mouse.down();for(let i=0;i<20;i++)await p.mouse.move(box.x+40+i*8,box.y+y0+Math.sin(i/3)*6);await p.mouse.up()};
await line(100);
if(n==="telefon"){await p.click('#kpen');await p.waitForTimeout(250);ok("Telefon: drugie stuknięcie pióra pokazuje kolory i grubość",await p.evaluate(()=>getComputedStyle(document.getElementById('kpens')).display!=="none"))}
else ok("Tablet: kolory i grubość widać od razu na pasku",await p.evaluate(()=>getComputedStyle(document.getElementById('kpens')).display!=="none"));
await p.click('[data-pc="r"]');await p.click('[data-pw="3"]');await line(180);
await p.click('#khl');await line(105);
const d1=await p.evaluate(()=>{const pg=__pis()._dbg.kdoc().pages[0];return {n:pg.st.length,sm:pg.sm,lines:__pis().inkLines([pg]).reduce((a,l)=>a+l.ink.length,0)}});
ok("Kolor, grubość i zakreślacz zapisane przy kreskach",d1.n===3&&JSON.stringify(d1.sm)==='["k2","r3","h"]',JSON.stringify(d1.sm));
ok("Zakreślacz nie trafia do rozpoznawania pisma",d1.lines===2,d1.lines+" kresek");
const pix=await p.evaluate(b=>{const cv=document.getElementById('kcv'),k=cv.width/b.w,c=cv.getContext('2d');let red=0,yel=0;
  for(let x=40;x<190;x+=2)for(let y=96;y<196;y+=2){const d=c.getImageData(Math.round(x*k),Math.round(y*k),1,1).data;if(d[0]>150&&d[1]<90&&d[2]<90)red++;if(d[0]>200&&d[1]>170&&d[2]<150)yel++}return {red,yel}},box);
ok("Czerwone pióro i żółty zakreślacz widać na kartce",pix.red>5&&pix.yel>5,JSON.stringify(pix));
await p.click('#kundo');await p.click('#kundo');
ok("Cofnij ×2",await p.evaluate(()=>__pis()._dbg.kdoc().pages[0].st.length===1));
await p.click('#kredo');
ok("Ponów przywraca kreskę z jej kolorem",await p.evaluate(()=>{const pg=__pis()._dbg.kdoc().pages[0];return pg.st.length===2&&pg.sm[1]==="r3"}));
await p.click('#kredo');
ok("Ponów ×2",await p.evaluate(()=>__pis()._dbg.kdoc().pages[0].st.length===3));
await p.click('#ker');await line(180);
ok("Gumka na nowym pasku zmazuje kreskę (styl reszty zostaje)",await p.evaluate(()=>{const pg=__pis()._dbg.kdoc().pages[0];return pg.st.length===2&&pg.sm.length===2&&pg.sm[1]==="h"}));
await p.click('#ker');
/* dwa palce: powiększenie, a rozpoczęta kreska znika */
const n0=await p.evaluate(()=>__pis()._dbg.kdoc().pages[0].st.length);
await p.evaluate(b=>{const cv=document.getElementById('kcv'),ev=(t,id,x,y)=>cv.dispatchEvent(new PointerEvent(t,{pointerId:id,pointerType:"touch",clientX:x,clientY:y,bubbles:true,cancelable:true,isPrimary:id===11,width:10,height:10}));
  const cx=b.x+b.w/2,cy=b.y+300;ev("pointerdown",11,cx-40,cy);ev("pointermove",11,cx-45,cy+4);ev("pointerdown",12,cx+40,cy);
  for(let i=1;i<=10;i++){ev("pointermove",11,cx-40-i*8,cy);ev("pointermove",12,cx+40+i*8,cy)}ev("pointerup",11,cx-120,cy);ev("pointerup",12,cx+120,cy)},box);
await p.waitForTimeout(200);
const z=await p.evaluate(()=>({tr:document.getElementById('kcv').style.transform,pill:!document.getElementById('kzoom').hidden&&document.getElementById('kzoom').textContent,n:__pis()._dbg.kdoc().pages[0].st.length}));
ok("Dwa palce powiększają kartkę, widać procent",/scale\((1\.[5-9]|2)/.test(z.tr)&&/%/.test(z.pill),JSON.stringify(z));
ok("Kreska zaczęta pierwszym palcem nie zostaje",z.n===n0,z.n+" vs "+n0);
await shot(p,"kartka_zoom_"+n);
await p.click('#kzoom');await p.waitForTimeout(350);
ok("Stuknięcie w procent – cała strona",await p.evaluate(()=>!document.getElementById('kcv').style.transform&&document.getElementById('kzoom').hidden));
await shot(p,"kartka_"+n);
if(n==="telefon"){/* zapis: styl kresek wraca po ponownym otwarciu */
  await p.evaluate(()=>{__pis().kclose();const d=__pis()._dbg.kdoc();__pis().startKartka(null,null,{t:"Notatka",sl:"x",ink:d.pages.map(p=>({st:p.st,sm:p.sm,paper:p.paper}))});location.hash="pismo/kartka"});await p.waitForTimeout(900);
  ok("Wczytana notatka zachowuje kolory i zakreślacz",await p.evaluate(()=>JSON.stringify(__pis()._dbg.kdoc().pages[0].sm)==='["k2","h"]'))}
await p.ctx.close()}
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok("Brak błędów JS",errs.length===0,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?`\n${fails} błędów`:"\nWSZYSTKO OK");process.exit(fails?1:0)})();
