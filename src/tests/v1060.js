// 10.6: zadania „Forma” zawsze w zdaniu, polskie zdanie pod rosyjskim (po stuknięciu, domyślnie wyłączone, osobno w każdej grze) – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
try{
  const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true}))});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(500);
  const cur=()=>p.evaluate(()=>{const x=document.querySelector('#gqx');const v=x&&x.querySelector('.plv');return {sub:(x&&x.querySelector('.gqsub')||{}).textContent||"",q:x?x.querySelector('.q').textContent:"",pl:v?v.dataset.plv:null}});
  const next=async()=>{const tiles=await p.evaluate(()=>!!document.querySelector('#gqx .ktiles'));
    if(tiles)await p.evaluate(()=>{document.querySelector('#gqx .kpool .ktile').click();document.querySelector('[data-kchk]').click()});else await p.click('#gqx .kopt >> nth=0');
    await p.waitForTimeout(60);await p.click('#gqnext');await p.waitForTimeout(60)};
  for(const [kind,route] of [["im","imgra"],["rz","rzgra"]]){
    /* tylko „Forma od bezokolicznika” – każde zadanie to zdanie z luką */
    await p.evaluate(k=>{localStorage.setItem('gq:'+k+':cfg',JSON.stringify({cats:["forma"],mode:"click"}));localStorage.removeItem('gq:'+k+':ses')},kind);
    await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(300);await p.evaluate(r=>{location.hash=r},route);await p.waitForTimeout(700);
    ok(kind+": przełącznik „Zdanie po polsku” w ustawieniach gry, domyślnie wyłączony",await p.evaluate(()=>{const b=document.querySelector('#gqpl');return !!b&&b.getAttribute('aria-pressed')==="false"}));
    await p.click('#gqgo');await p.waitForTimeout(700);
    let bad=[],veil=0;for(let i=0;i<25;i++){const s=await cur();if(!/___/.test(s.q)||s.q.trim().split(/\s+/).length<3||/→/.test(s.q))bad.push(s.q);if(s.pl!==null)veil++;await next()}
    ok(kind+": „Forma” – słowo zawsze w zdaniu (25 zadań)",!bad.length,bad.slice(0,3).join(" | "));
    ok(kind+": bez przełącznika nie ma polskiego zdania",veil===0,String(veil));
    /* włączenie w ustawieniach gry */
    await p.evaluate(()=>history.back());await p.waitForTimeout(600);await p.evaluate(k=>{localStorage.removeItem('gq:'+k+':cfg')},kind);await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(300);await p.evaluate(r=>{location.hash=r},route);await p.waitForTimeout(700);
    await p.click('#gqpl');await p.waitForTimeout(300);
    ok(kind+": przełącznik włącza się",await p.evaluate(k=>JSON.parse(localStorage['gq:'+k+':cfg']).pl===true&&document.querySelector('#gqpl').getAttribute('aria-pressed')==="true",kind));
    await p.click('#gqgo');await p.waitForTimeout(700);
    let miss=[],seen=0;for(let i=0;i<25;i++){const s=await cur();if(/___/.test(s.q)&&!/→/.test(s.q)){if(!s.pl)miss.push(s.q);else seen++}await next()}
    ok(kind+": pod każdym zdaniem polskie zdanie",!miss.length&&seen>10,seen+" "+miss.slice(0,2).join(" | "));
    const v=await p.evaluate(()=>{const v=document.querySelector('#gqx .plv');const t=v.querySelector('.plt');return {hid:getComputedStyle(t).display==="none",lab:v.querySelector('.plh').textContent}});
    ok(kind+": polskie zdanie zasłonięte do stuknięcia",v.hid&&v.lab==="Pokaż po polsku",JSON.stringify(v));
    await p.tap('#gqx .plv');await p.waitForTimeout(300);
    const o=await p.evaluate(()=>{const v=document.querySelector('#gqx .plv'),t=v.querySelector('.plt');return {on:v.classList.contains('on'),vis:getComputedStyle(t).display!=="none",t:t.textContent,ar:v.getAttribute('aria-expanded')}});
    ok(kind+": stuknięcie pokazuje całe zdanie po polsku",o.on&&o.vis&&o.ar==="true"&&/^[A-ZĄĆĘŁŃÓŚŹŻ].*[.!?]$/.test(o.t),JSON.stringify(o));
    await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(400)}
  /* Odmiana: osobny przełącznik, domyślnie wyłączony */
  await p.evaluate(()=>{localStorage.removeItem('odx:st');location.hash='odmiana'});await p.waitForTimeout(700);
  ok("Odmiana: przełącznik w ustawieniach gry, domyślnie wyłączony",await p.evaluate(()=>document.querySelector('#oxpl')?.getAttribute('aria-pressed')==="false"));
  await p.click('#oxgo');await p.waitForTimeout(700);
  ok("Odmiana: bez przełącznika brak polskiego zdania",await p.evaluate(()=>!document.querySelector('#odmx .plv')&&!document.querySelector('#odmx .odtr')));
  await p.evaluate(()=>history.back());await p.waitForTimeout(600);await p.click('#oxpl');await p.waitForTimeout(300);
  ok("Odmiana: przełącznik nie zeruje gry",await p.evaluate(()=>!!document.querySelector('#oxgo')&&JSON.parse(localStorage['odx:cfg']).odmPl===true));
  await p.click('#oxgo');await p.waitForTimeout(700);
  const od=await p.evaluate(()=>{const v=document.querySelector('#odmx .plv');return v?{t:v.dataset.plv,q:document.querySelector('#odmx .q').textContent}:null});
  ok("Odmiana: polskie zdanie z odmienionym słowem (bez „…”)",!!od&&!/…/.test(od.t)&&/^[A-ZĄĆĘŁŃÓŚŹŻ].*[.!?]$/.test(od.t),JSON.stringify(od));
  /* Odmiana dnia: wyłączone domyślnie, włącza się w Ustawieniach */
  await p.evaluate(()=>{location.hash='nadzis/odm'});await p.waitForTimeout(900);
  ok("Odmiana dnia: domyślnie bez polskiego zdania",await p.evaluate(()=>!!document.querySelector('.odex')&&!document.querySelector('.odex .plv')&&!document.querySelector('.odex .odtr')));
  await p.evaluate(()=>{location.hash='ustawienia/dzo'});await p.waitForTimeout(800);
  const sw=await p.$('[data-sw="odmPl"]');ok("Ustawienia Odmiany dnia: przełącznik „Zdanie po polsku”",!!sw&&await sw.getAttribute('aria-checked')==="false");
  if(sw){await sw.click();await p.waitForTimeout(300)}
  await p.evaluate(()=>{location.hash='nadzis/odm'});await p.waitForTimeout(900);
  ok("Odmiana dnia: po włączeniu polskie zdania pod zdaniami",await p.evaluate(()=>document.querySelectorAll('.odex .plv').length>=5));
  /* Ustawienia › Gry */
  await p.evaluate(()=>{location.hash='ustawienia/gry'});await p.waitForTimeout(800);
  ok("Ustawienia › Gry: przełączniki „Zdanie po polsku” dla Imiesłowów i Rozkazu",await p.evaluate(()=>document.querySelectorAll('[data-act="gqs"][data-f="pl"]').length===2));
  /* poprawność polskiej odmiany (próbki) */
  await p.evaluate(()=>{localStorage.setItem('gq:im:cfg',JSON.stringify({cats:["forma"],types:["cprz"],pl:true,mode:"click"}));localStorage.removeItem('gq:im:ses');location.hash='imgra/gra'});await p.waitForTimeout(800);
  let kt=[];for(let i=0;i<10;i++){const s=await cur();kt.push(s.pl);await next()}
  ok("Imiesłów czynny przeszły: polskie „który/która/które/którzy”",kt.every(t=>/, któr(y|a|e|zy) /.test(t)),kt.filter(t=>!/, któr(y|a|e|zy) /.test(t)).slice(0,2).join(" | "));
  await c.close();
}catch(e){ok("wyjątek",false,e.message)}
ok("Bez błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
