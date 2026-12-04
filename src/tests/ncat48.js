const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};const P=process.argv[2]||8790;
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo|allorigins|corsproxy|codetabs/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{if(sessionStorage.x)return;sessionStorage.x=1;localStorage.setItem('newsdeck',JSON.stringify([
 {ru:"санкции",pl:"sankcje",s:"ЕС ввёл новые санкции против России.",t:"Meduza",d:1},{ru:"инфляция",pl:"inflacja",s:"Инфляция выросла до семи процентов.",t:"Meduza",d:1},
 {ru:"приговор",pl:"wyrok",s:"Суд вынес приговор журналисту.",t:"Meduza",d:1},{ru:"беспилотник",pl:"dron",s:"Беспилотник атаковал нефтебазу.",t:"Meduza",d:1},
 {ru:"выставка",pl:"wystawa",s:"В музее открылась выставка.",t:"Meduza",d:1},{ru:"матч",pl:"mecz",s:"Матч закончился вничью.",t:"Meduza",d:1},
 {ru:"спутник",pl:"satelita",s:"Россия запустила спутник.",t:"Meduza",d:1},{ru:"больница",pl:"szpital",s:"Пациентов отвезли в больницу.",t:"Meduza",d:1},
 {ru:"утро",pl:"rano",s:"Утро было холодным.",t:"Meduza",d:1},{ru:"ставка",pl:"stopa procentowa",s:"Центробанк сохранил ставку.",t:"Meduza",d:1}]))});
await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(900);
const k=await p.evaluate(()=>Object.fromEntries(JSON.parse(localStorage.newsdeck).map(x=>[x.ru,x.k])));console.log(JSON.stringify(k));
const exp={санкции:"Polityka",инфляция:"Gospodarka",приговор:"Prawo i sądy",беспилотник:"Wojsko i bezpieczeństwo",выставка:"Kultura",матч:"Sport",спутник:"Nauka i technika",больница:"Społeczeństwo",утро:"Czas i liczby",ставка:"Gospodarka"};
const good=Object.keys(exp).filter(w=>k[w]===exp[w]).length;ok("Automatyczne kategorie trafne",good>=9,good+"/10");
ok("Moje pliki: lista kategorii",await p.evaluate(()=>document.querySelectorAll('[data-ncat]').length>=8));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/ncat_pliki.png',fullPage:true});
// lista i przeniesienie do nowej kategorii
await p.evaluate(()=>{location.hash='pliki/slowa'});await p.waitForTimeout(700);ok("Lista pogrupowana",await p.evaluate(()=>document.querySelectorAll('#pliki .ios-h').length>=8));
await p.click('[data-cat="8"]');await p.waitForTimeout(500);await p.fill('#ncin','Na egzamin');await p.click('#ncadd');await p.waitForTimeout(600);
const mv=await p.evaluate(()=>{const x=JSON.parse(localStorage.newsdeck)[8];return x.k+"|"+x.km+"|"+localStorage.getItem('ncats')});ok("Nowa własna kategoria i przeniesienie",mv==='Na egzamin|1|["Na egzamin"]',mv);
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/ncat_lista.png'});
// 8.48: lista słów jednej kategorii
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(700);await p.click('.irow[data-kl="Gospodarka"] .lb');await p.waitForTimeout(800);
const kv=await p.evaluate(()=>({h:location.hash,h2:document.querySelector('#pliki h2').textContent,w:[...document.querySelectorAll('#pliki .wrd b')].map(b=>b.textContent.replace(/\u0301/g,""))}));
ok("Kategoria → lista jej słów",kv.h==="#pliki/k:Gospodarka"&&kv.h2==="Gospodarka"&&kv.w.length===2&&kv.w.every(w=>/инфляция|ставка/.test(w)),JSON.stringify(kv));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/ncat_k.png',fullPage:true});
await p.evaluate(()=>{location.hash='pliki/slowa'});await p.waitForTimeout(700);await p.click('.hlink[data-kl="Sport"]');await p.waitForTimeout(700);
ok("Nagłówek w liście → kategoria",await p.evaluate(()=>location.hash==="#pliki/k:Sport"&&document.querySelectorAll('#pliki .wrd').length===1));
await p.click('#pliki [data-del]');await p.waitForTimeout(600);ok("Usunięcie ostatniego → pusty stan",await p.evaluate(()=>location.hash==="#pliki/k:Sport"&&/nie ma już słów/.test(document.querySelector('#pliki').innerText)));
await p.evaluate(()=>{location.hash='pliki/k:Gospodarka'});await p.waitForTimeout(700);await p.click('#pliki .btn.primary[data-ncat]');await p.waitForTimeout(1200);
ok("Przycisk fiszek z kategorii",await p.evaluate(()=>location.hash==="#zn"&&localStorage.getItem('fsrc:zn')==='"Gospodarka"'));
// fiszki z jednej kategorii z Moich plików
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(700);await p.click('[data-ncat="Gospodarka"]');await p.waitForTimeout(1500);
const f1=await p.evaluate(()=>({h:location.hash,src:localStorage.getItem('fsrc:zn'),front:(document.querySelector('#fiszki')||{}).innerText||""}));ok("Kategoria jako talia → fiszki tylko z niej",f1.h==="#zn"&&f1.src==='"Gospodarka"',JSON.stringify(f1.src));
// kilka kategorii naraz
await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Talia/.test(x.textContent)&&x.id==="fdeckrow")||document.querySelector('#fdeckrow');b&&b.click()});await p.waitForTimeout(700);
const chips=await p.evaluate(()=>[...document.querySelectorAll('#dsrc .chip')].map(c=>c.dataset.v));ok("Talia: chipy kategorii",chips.includes("Polityka")&&chips.includes("Na egzamin"),chips.join(","));
await p.click('#dsrc .chip[data-v="Polityka"]');await p.waitForTimeout(300);
const ms=await p.evaluate(()=>({src:JSON.parse(localStorage.getItem('fsrc:zn')),pr:[...document.querySelectorAll('#dsrc .chip[aria-pressed="true"]')].map(c=>c.dataset.v)}));
ok("Dwie kategorie naraz",ms.src==="Gospodarka||Polityka"&&ms.pr.length===2,JSON.stringify(ms));await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/ncat_talia.png'});
await p.click('#dsrc .chip[data-v="all"]');await p.waitForTimeout(200);ok("„Wszystko” czyści wybór",await p.evaluate(()=>JSON.parse(localStorage.getItem('fsrc:zn'))==="all"));
await p.click('#dsrc .chip[data-v="Kultura"]');await p.waitForTimeout(200);
await p.evaluate(()=>{const c=document.querySelector('[data-close]');c&&c.click()});await p.waitForTimeout(600);
ok("Podsumowanie talii",await p.evaluate(()=>document.body.innerText.includes("Kultura")));
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
