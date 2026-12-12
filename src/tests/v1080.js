// 10.8: Awarie i katastrofy (Rosjoznawstwo), dźwięki bez nakładania, plik z kopią poza aplikacją (Zaawansowane) – OK / BŁĄD
const {chromium}=require('playwright');
const U=process.env.APP_URL||'http://localhost:8790/index.html';
(async()=>{const b=await chromium.launch();const errs=[];let fails=0;
const ok=(n,c,info)=>{if(!c)fails++;console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""))};
try{
  const c=await b.newContext({viewport:{width:393,height:852},hasTouch:true});await c.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
  await c.addInitScript(()=>{if(sessionStorage.i)return;sessionStorage.i=1;localStorage.setItem('intro:done','true');localStorage.setItem('settings',JSON.stringify({v868:true}))});
  /* każdy efekt ma jeden głos (GainNode → kompresor); liczymy głosy */
  await c.addInitScript(()=>{window.__v=[];const o=AudioNode.prototype.connect;AudioNode.prototype.connect=function(d,...a){if(this instanceof GainNode&&d instanceof DynamicsCompressorNode)window.__v.push(performance.now());return o.call(this,d,...a)}});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(500);
  /* nowy temat */
  await p.evaluate(()=>{location.hash='katastrofy'});await p.waitForTimeout(700);
  const t=await p.evaluate(()=>document.body.textContent);
  ok("Rosjoznawstwo: temat „Awarie i katastrofy” z 55 słowami",/Awarie i katastrofy/.test(t)&&/55 słów/.test(t));
  await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(300);
  /* dźwięki */
  const voices=async(fn,ms=500)=>{await p.evaluate(()=>{window.__v=[]});await fn();await p.waitForTimeout(ms);return p.evaluate(()=>window.__v.length)};
  await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(700);
  ok("Jedno stuknięcie przycisku = jeden dźwięk",await voices(()=>p.evaluate(()=>document.querySelector('.irow[data-act="setout"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))))===1);
  const n5=await voices(()=>p.evaluate(()=>{const r=[...document.querySelectorAll('.irow')].slice(0,5);r.forEach(x=>x.dispatchEvent(new MouseEvent('click',{bubbles:true})))}));
  ok("Seria stuknięć naraz nie nakłada dźwięków",n5===1,String(n5));
  await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(300);
  /* plik z kopią – bez Androida tylko informacja */
  await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(600);
  ok("Zaawansowane: sekcja „Plik z kopią” (bez Androida – informacja)",await p.evaluate(()=>{const h=[...document.querySelectorAll('h3,.sgh,.gh,h2')].some(e=>/Plik z kopią/.test(e.textContent));return h&&/Kopia postępu/.test(document.body.textContent)&&!document.querySelector('[data-act="kpnew"]')}));
  await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(300);
  /* Android: atrapa AndroidPick */
  const p2=await c.newPage();p2.on('pageerror',e=>errs.push(e.message));
  await p2.addInitScript(()=>{const S={uri:null,file:"",st:0,res:null,w:0};window.__kp=S;
    window.AndroidPick={state:()=>S.st,take:()=>{const r=S.res;S.st=0;return r},pickFile(){},saveFile(){},
      keep(n,d){S.uri="primary:Documents/"+n;S.file=d;S.st=2;S.res="ok"},link(){S.uri="primary:Documents/stara.json";S.st=2;S.res=S.file},
      keepWrite(d){if(!S.uri)return 0;S.file=d;S.w++;return 1},keepRead:()=>S.file,keepName:()=>S.uri||"",keepClear(){S.uri=null}}});
  await p2.goto(U);await p2.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p2.waitForTimeout(400);
  await p2.evaluate(()=>{location.hash='ustawienia/adv'});await p2.waitForTimeout(600);
  ok("Android: „Utwórz nowy plik” i „Połącz z istniejącym plikiem”",await p2.evaluate(()=>!!document.querySelector('[data-act="kpnew"]')&&!!document.querySelector('[data-act="kplink"]')));
  await p2.evaluate(()=>document.querySelector('[data-act="kpnew"]').click());await p2.waitForTimeout(1200);
  const f=await p2.evaluate(()=>{let d=null;try{d=JSON.parse(window.__kp.file)}catch(e){}return {app:d&&d.app,name:document.body.textContent.includes("slovo-kopia.json"),off:!!document.querySelector('[data-act="kpoff"]')}});
  ok("Android: nowy plik ma pełną kopię i pokazuje się w ustawieniach",f.app==="rosyjski-backup"||(!!f.app&&f.name&&f.off),JSON.stringify(f));
  /* zmiana postępu → zapis sam, a przy wyjściu od razu */
  const w0=await p2.evaluate(()=>window.__kp.w);
  await p2.evaluate(()=>{localStorage.setItem('newsdeck','[]');const s=JSON.parse(localStorage.getItem('saved')||'[]');s.push({t:"test",d:1});localStorage.setItem('saved',JSON.stringify(s))});
  for(let i=0;i<2;i++){await p2.evaluate(()=>window.__appHidden());await p2.waitForTimeout(500)}const w1=await p2.evaluate(()=>window.__kp.w);
  ok("Android: wyjście z aplikacji zapisuje zmiany w pliku",w1>w0,w0+" → "+w1);
  await p2.evaluate(()=>{location.hash='nadzis/newsy'});await p2.waitForTimeout(500);
  await p2.evaluate(()=>{location.hash='ustawienia/adv'});await p2.waitForTimeout(500);
  await p2.evaluate(()=>document.querySelector('[data-act="kpnow"]').click());await p2.waitForTimeout(600);
  ok("Android: „Zapisz teraz” zapisuje kopię",await p2.evaluate(w=>window.__kp.w>w&&JSON.parse(window.__kp.file).data.saved.includes("test"),w0));
  /* odłączenie i ponowne połączenie (jak po reinstalacji) – propozycja wczytania */
  await p2.evaluate(()=>document.querySelector('[data-act="kpoff"]').click());await p2.waitForTimeout(400);await p2.evaluate(()=>document.querySelector('#cyes').click());await p2.waitForTimeout(600);
  ok("Android: odłączenie pliku",await p2.evaluate(()=>!window.__kp.uri&&!!document.querySelector('[data-act="kplink"]')));
  await p2.evaluate(()=>document.querySelector('[data-act="kplink"]').click());await p2.waitForTimeout(900);
  ok("Android: połączenie z plikiem z kopią proponuje wczytanie",await p2.evaluate(()=>/Wczytać postęp z pliku/.test(document.body.textContent)&&!!document.querySelector('#cyes')));
  await p2.evaluate(()=>{window.__kp.file='{"x":1}';document.querySelector('.sheet [data-close]').click()});await p2.waitForTimeout(500);
  await p2.evaluate(()=>document.querySelector('[data-act="kpoff"]').click());await p2.waitForTimeout(300);await p2.evaluate(()=>document.querySelector('#cyes').click());await p2.waitForTimeout(500);
  await p2.evaluate(()=>document.querySelector('[data-act="kplink"]').click());await p2.waitForTimeout(900);
  ok("Android: obcy plik nie zostaje połączony",await p2.evaluate(()=>!window.__kp.uri&&window.__kp.file==='{"x":1}'));
}catch(e){fails++;console.log("BŁĄD wyjątek – "+e.message)}
ok("Brak błędów JS",!errs.length,errs.slice(0,3).join(" | "));
await b.close();console.log(fails?"BŁĘDY: "+fails:"WSZYSTKO OK");process.exit(fails?1:0)})();
