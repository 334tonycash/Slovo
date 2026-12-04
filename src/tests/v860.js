// 8.60: Słuchanie – cały news (dociągnięcie pełnej treści dla skróconych), nagłówek ukryty do pokazania oryginału – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/v860_'+n+'.png'});
const DAY=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const S1=["Первое предложение статьи о погоде в городе.","Второе предложение рассказывает о людях на улице.","Третье предложение говорит о новых планах мэрии.","Четвёртое предложение объясняет причины решения.","Пятое предложение заканчивает этот длинный рассказ."];
const PARAS=[S1.slice(0,2).join(" "),S1.slice(2,4).join(" "),S1[4]+" Шестое предложение добавляет ещё немного подробностей о событии."];
const HTML=`<html><body><div class="wsw">${PARAS.map(p=>`<p>${p}</p>`).join("")}</div></body></html>`;
const TITLE="Секретный заголовок новости";
const short={id:"https://www.svoboda.org/a/1.html",src:"Swoboda",link:"https://www.svoboda.org/a/1.html",title:TITLE,pd:Date.now(),text:S1.slice(0,2).join(" ")+" Ещё одно короткое предложение для проверки текста."};
const page=async ls=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:'dark',hasTouch:true});
  await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|mymemory|accounts\.google\.com|googleapis/,r=>r.abort());
  await ctx.route(/svoboda\.org\/a\/1\.html/,r=>r.fulfill({status:200,headers:{'Access-Control-Allow-Origin':'*','Content-Type':'text/html'},body:HTML}));
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await ctx.addInitScript(ls=>{if(sessionStorage.getItem("init"))return;sessionStorage.setItem("init","1");localStorage.setItem('intro:done','true');Object.entries(ls||{}).forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)))},ls);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);p.ctx=ctx;return p};
const go=async(p,h,w)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w||700)};
try{
/* klawiatura: news zapisany w skrócie → dociąga całość ze strony artykułu */
let p=await page({"sl:today":{day:DAY,list:[short],t:Date.now()},settings:{slMode:"kbd",v857:true}});
await p.waitForFunction(()=>JSON.parse(localStorage['sl:today']).list[0].full===1,null,{timeout:20000}).catch(()=>{});
ok("Cały news pobrany już przy starcie aplikacji (przed wejściem w news)",await p.evaluate(()=>location.hash.indexOf("nadzis/s")<0&&JSON.parse(localStorage['sl:today']).list[0].full===1));
await go(p,'nadzis/s0',1500);
ok("Bez „Pobieram cały news…” po wejściu",await p.evaluate(()=>!/Pobieram cały news/.test(document.body.textContent)));
const t=await p.evaluate(()=>JSON.parse(localStorage['sl:today']).list[0]);
ok("Skrócony news uzupełniony całą treścią",t.full===1&&/Шестое предложение/.test(t.text)&&/Третье/.test(t.text),t.text.length+" zn.");
ok("Nagłówek ukryty przed odsłuchaniem",await p.evaluate(T=>!document.body.textContent.includes(T),TITLE));
await p.evaluate(()=>{window.__said=[];const ss=window.speechSynthesis;ss.speak=u=>{window.__said.push(u.text);setTimeout(()=>u.onend&&u.onend(),60)};ss.cancel=()=>{}});
await p.click('#slp');await p.waitForTimeout(1500);
ok("Lektor czyta cały news jednym ciągiem (głos telefonu)",await p.evaluate(()=>window.__said.length===1&&/^Первое.*Шестое предложение/.test(window.__said[0])),await p.evaluate(()=>window.__said.length+" wypowiedzi"));
ok("Kółko bez pulsowania",await p.evaluate(()=>getComputedStyle(document.getElementById('slp')).animationName==="none"));
await shot(p,"news");
await p.click('#slshow');await p.waitForTimeout(400);
ok("Nagłówek widoczny po „Pokaż oryginał”",await p.evaluate(T=>document.getElementById('slorig').textContent.includes(T),TITLE));
await p.ctx.close();
/* rysik: kartka A4 bez nagłówka, z całym tekstem do czytania */
p=await page({"sl:today":{day:DAY,list:[short],t:Date.now()}});
await go(p,'nadzis/s0',300);await p.waitForFunction(()=>!!document.getElementById('slkart2'),null,{timeout:12000}).catch(()=>{});
ok("Rysik: zostaje ekran newsa (bez kartki)",await p.evaluate(()=>!document.getElementById('kart')));
await p.click('#slkart2');await p.waitForFunction(()=>!!document.getElementById('kpi'),null,{timeout:5000}).catch(()=>{});
ok("Kartka: bez nagłówka newsa",await p.evaluate(T=>!!document.getElementById('kpi')&&!document.body.textContent.includes(T),TITLE),await p.evaluate(()=>(document.querySelector('.kbar .kt')||{}).textContent));
ok("Kartka: odtwarzacz ma wszystkie zdania",await p.evaluate(()=>document.getElementById('kpi').textContent==="1 / 6"),await p.evaluate(()=>document.getElementById('kpi').textContent));
await shot(p,"kartka");await p.ctx.close();
/* „Krótsze newsy” włączone – bez dociągania */
p=await page({"sl:today":{day:DAY,list:[short],t:Date.now()},settings:{slMode:"kbd",v857:true,slCut:true}});
await go(p,'nadzis/s0',1200);
ok("Krótsze newsy – zostaje skrót",await p.evaluate(()=>!JSON.parse(localStorage['sl:today']).list[0].full));
await p.ctx.close();
}catch(e){fails++;console.log("BŁĄD wyjątek: "+e.message)}
ok(errs.length?"Błędy JS":"Brak błędów JS",!errs.length,errs.slice(0,5).join(" | "));
await b.close();console.log(fails?fails+" BŁĄD":"WSZYSTKO OK")})();
