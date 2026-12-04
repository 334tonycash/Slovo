// Asystent AI (Gemini, atrapa generateContent): ustawienia, Rozmowa, zadania od AI, Wyjaśnij – OK / BŁĄD
const {chromium}=require('playwright');
const U='http://localhost:8790/index.html',KEY='AIzaSyTEST_0123456789abcdefghijklmnop';let calls=[];
/* atrapa Gemini (generateContent): tekst systemowy + treść rozmowy → odpowiedź */
function answer(j){const tx=p=>(p||[]).map(x=>x.text||"").join("\n"),sys=tx(j.systemInstruction&&j.systemInstruction.parts),all=[sys,...(j.contents||[]).map(c=>tx(c.parts))].join("\n");calls.push(all);
  if(/Tłumaczysz/.test(sys))return /Słowo:/.test(all)?'"kot, kotek"':'To jest tłumaczenie.';
  if(/Ułóż 6 zadań/.test(all))return '```json\n'+JSON.stringify([1,2,3,4,5,6].map(i=>({q:`Он (читать) ___ книгу ${i}.`,a:'читающий',bad:['читавший','читаемый','читая'],pl:'On czyta książkę.',why:'Od 3 os. lm. читают: -ют → -ющий.'})))+'\n```';
  if(/rozmówcą/.test(sys))return JSON.stringify({ru:'Привет! Как дела в университете?',fix:/я хочу говорит /.test(all)?'я хочу говорить по-русски':'',why:/я хочу говорит /.test(all)?'Po хочу – bezokolicznik: говорить.':''});
  if(/Wyjaśnij/.test(all))return '**Reguła:** imiesłów czynny teraźniejszy tworzymy od 3 os. lm.\n- читают → читающий';
  return 'Привет'}
const gemini=async ctx=>ctx.route('https://generativelanguage.googleapis.com/**',async rt=>{const H={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'};
  if(rt.request().headers()['x-goog-api-key']!==KEY){await rt.fulfill({status:400,headers:H,body:JSON.stringify({error:{status:"INVALID_ARGUMENT",message:"API key not valid. Please pass a valid API key.",details:[{reason:"API_KEY_INVALID"}]}})});return}
  await rt.fulfill({status:200,headers:H,body:JSON.stringify({candidates:[{content:{parts:[{text:answer(JSON.parse(rt.request().postData()))}]}}]})})});
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,c,info)=>console.log((c?"OK   ":"BŁĄD ")+n+(info?" – "+info:""));
const shot=(p,n)=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/ai_'+n+'.png'});
const page=async(cfg)=>{const ctx=await b.newContext({viewport:{width:430,height:900},colorScheme:'dark',hasTouch:true});await gemini(ctx);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(c=>{localStorage.setItem('intro:done','true');if(c)localStorage.setItem('ai:cfg',JSON.stringify(c))},cfg);
  await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);p.ctx=ctx;return p};
const go=async(p,h,w=900)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w)};
try{
{const p=await page(null);await go(p,'ustawienia');ok("Ustawienia: pozycja „Asystent AI – Wyłączony”",await p.evaluate(()=>/Asystent AI\s*Wyłączony/.test(document.querySelector('[data-go="ai"]').textContent)));
  await go(p,'ustawienia/ai');await p.fill('#aigkey','AIzaSyZLY_KLUCZ_0123456789abcdefghij');await p.click('[data-act="aitest"]');await p.waitForTimeout(1200);
  ok("Zły klucz – komunikat o kluczu",/Klucz AI nie działa/.test(await p.textContent('#aist')),await p.textContent('#aist'));
  await p.fill('#aigkey',KEY);await p.click('[data-act="aitest"]');await p.waitForTimeout(1200);
  ok("Dobry klucz – „Działa”",/Działa/.test(await p.textContent('#aist')),await p.textContent('#aist'));await shot(p,"settings");
  ok("Bez pól własnego serwera",!(await p.$('#aiurl'))&&!(await p.$('[data-act="aiprov"]')));
  ok("Konfiguracja zapisana w ai:cfg",await p.evaluate(k=>JSON.parse(localStorage['ai:cfg']).gkey===k,KEY));
  await go(p,'rozmowa');ok("Rozmowa bez historii: tematy",await p.evaluate(()=>document.querySelectorAll('[data-top]').length)===7);
  await p.click('[data-top="Путешествия"]');await p.waitForTimeout(1200);
  ok("AI zaczyna rozmowę",await p.evaluate(()=>document.querySelectorAll('.cmsg.a').length)===1);
  await p.evaluate(()=>{const i=document.getElementById('chin');i.value='я хочу говорит по-русски';});await p.click('#chsend');await p.waitForTimeout(1300);
  ok("Poprawka błędu w mojej wiadomości",await p.evaluate(()=>{const f=document.querySelector('.cmsg.u .cfix');return f&&/говорить/.test(f.textContent)&&/bezokolicznik/.test(f.textContent)}));
  await p.click('.cmsg.a [data-tr]');await p.waitForTimeout(1200);ok("„Po polsku” – tłumaczenie odpowiedzi",await p.evaluate(()=>/tłumaczenie/.test((document.querySelector('.ctr')||{}).textContent||"")));
  await shot(p,"chat");
  ok("Temat rozmowy przekazany do AI",calls.some(c=>/Temat rozmowy: Путешествия/.test(c)));
  await go(p,'gry');ok("Gry: kafelek Rozmowa, podpis „5 gier”",await p.evaluate(()=>!!document.querySelector('[data-h="rozmowa"]')));
  await go(p,'imgra');ok("Gra: Imiesłowy – przełącznik „Zadania od AI”",await p.evaluate(()=>!!document.getElementById('gqai')));
  await p.click('#gqai');await p.waitForTimeout(1500);ok("Zapas zadań od AI pobrany",await p.evaluate(()=>JSON.parse(localStorage['gq:im:aiq']||'[]').length)===6);
  await p.evaluate(()=>{Math.random=()=>0.1});await p.click('#gqgo');await p.waitForTimeout(900);
  ok("Zadanie od AI w grze",await p.evaluate(()=>/Zadanie od AI/.test(document.querySelector('.gqsub').textContent)),await p.evaluate(()=>document.querySelector('.gqsub').textContent));
  const bad=await p.$('.kopt:not([data-kv="читающий"])');if(bad)await bad.click();else{await p.fill('#in-gqx','xxx');await p.click('#gqchk')}await p.waitForTimeout(500);
  ok("Przycisk „Wyjaśnij (AI)” po błędzie",await p.evaluate(()=>!!document.querySelector('[data-aiw]')));
  await p.click('[data-aiw]');await p.waitForTimeout(1200);ok("Wyjaśnienie AI się pokazuje",await p.evaluate(()=>/Reguła/.test((document.querySelector('.aibox')||{}).textContent||"")));await shot(p,"why");
  ok("Do AI trafia moja i poprawna odpowiedź",calls.some(c=>/Moja odpowiedź:/.test(c)&&/Poprawna odpowiedź: читающий/.test(c)));
  await p.ctx.close()}
{const p=await page({gkey:KEY});
await go(p,'ekonomia');ok("Temat otwiera się z AI",await p.evaluate(()=>!!document.querySelector('#app main')));await p.ctx.close()}
{const p=await page(null);await go(p,'rozmowa');ok("Rozmowa bez klucza – prośba o ustawienie",await p.evaluate(()=>!!document.getElementById('chset')));
  await go(p,'imgra');ok("Bez klucza – brak przełącznika AI w grze",await p.evaluate(()=>!document.getElementById('gqai')));await p.ctx.close()}
}catch(e){console.log("BŁĄD wyjątek: "+e.message)}
ok(errs.length?"Błędy JS":"Brak błędów JS",!errs.length,errs.slice(0,5).join(" | "));
await b.close()})();
