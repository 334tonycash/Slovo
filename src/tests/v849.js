const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};const P=process.argv[2]||8790;
const W=[["санкции","sankcje","Polityka"],["инфляция","inflacja","Gospodarka"],["ставка","stopa","Gospodarka"],["матч","mecz","Sport"],["выставка","wystawa","Kultura"]];
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(W=>{if(sessionStorage.x)return;sessionStorage.x=1;localStorage.setItem('newsdeck',JSON.stringify(W.map(([ru,pl])=>({ru,pl,s:"",t:"Meduza",d:1}))))},W);
await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
const sh=n=>p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/v849_'+n+'.png'});
// 1. tylko fiszki
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(700);await p.click('#znfull');await p.waitForTimeout(1200);
ok("Z newsów: bez zakładek",await p.evaluate(()=>!document.querySelector('.tabnav')&&!!document.querySelector('#fiszki:not([hidden]) #card')));await sh('zn');
// 2. postęp zostaje
await p.click('#fno');await p.waitForTimeout(400);await p.click('#fyes');await p.waitForTimeout(400);
const before=await p.evaluate(()=>[fsn.textContent,fsl.textContent,fsy.textContent,card.innerText]);
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(600);await p.click('#znfull');await p.waitForTimeout(1200);
const after=await p.evaluate(()=>[fsn.textContent,fsl.textContent,fsy.textContent,card.innerText]);
ok("Postęp sesji po powrocie",JSON.stringify(before)===JSON.stringify(after),JSON.stringify([before,after]));
await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(600);await p.click('#znfull');await p.waitForTimeout(1200);
const after2=await p.evaluate(()=>[fsn.textContent,fsl.textContent,fsy.textContent]);ok("Postęp po ponownym uruchomieniu",JSON.stringify(after2)===JSON.stringify(before.slice(0,3)),JSON.stringify(after2));
// talia zostaje
await p.evaluate(()=>{localStorage.setItem('fsrc:zn',JSON.stringify("Gospodarka"));localStorage.removeItem('fq:zn');location.hash='pliki'});await p.waitForTimeout(600);await p.click('#znfull');await p.waitForTimeout(1000);
ok("Talia nie wraca do Wszystko",await p.evaluate(()=>JSON.parse(localStorage.getItem('fsrc:zn'))==="Gospodarka"&&/Gospodarka/.test(fdecksub.textContent)));
// animacja: duch karty przy przycisku
const g=await p.evaluate(()=>new Promise(r=>{fyes.click();setTimeout(()=>r(!!document.querySelector('.card.ghost.gyes')),60)}));ok("Animacja wylotu (umiem)",g);
await p.waitForTimeout(600);
// 3. pełny ekran z licznikiem
await p.evaluate(()=>{localStorage.setItem('fsrc:zn',JSON.stringify("all"));localStorage.removeItem('fq:zn');location.hash='pliki'});await p.waitForTimeout(500);await p.click('#znfull');await p.waitForTimeout(900);
await p.click('#card .fcfs');await p.waitForTimeout(900);
const fs=await p.evaluate(()=>{const e=document.querySelector('#fsess2');return e&&getComputedStyle(e).display!=="none"?e.innerText.replace(/\s+/g," "):null});ok("Pełny ekran: licznik zostało",!!fs&&/zostało/.test(fs),fs);
await p.click('#fsno');await p.waitForTimeout(500);ok("Pełny ekran: liczba nie umiem",await p.evaluate(()=>fs2n.textContent==="1"));await sh('full');
await p.evaluate(()=>{location.hash='pliki'});await p.waitForTimeout(800);
// 4. przycisk w Słowa z newsów
await p.evaluate(()=>{location.hash='pliki/slowa'});await p.waitForTimeout(600);ok("Słowa z newsów: przycisk fiszek",await p.evaluate(()=>!!document.querySelector('.sechead [data-znf]')));
await sh('slowa');await p.click('[data-znf]');await p.waitForTimeout(900);ok("…prowadzi do fiszek",await p.evaluate(()=>location.hash==="#zn"&&!!document.querySelector('#card')));
// 5. Newsy dnia: fiszki z oznaczonych słów
const d=await p.evaluate(()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5));
await p.evaluate(d=>{localStorage.setItem('nd:today',JSON.stringify({day:d,t:Date.now(),list:[{id:"a1",src:"Meduza",title:"Тест",pd:Date.now(),paras:["Центробанк сохранил ставку. Инфляция выросла."]},{id:"a2",src:"Swoboda",title:"Тест 2",pd:Date.now(),paras:["Матч закончился."]}]}));
  localStorage.setItem('wmarks',JSON.stringify({a1:["ставку","инфляция"]}));localStorage.removeItem('nd:read');location.hash='nadzis/newsy'},d);await p.waitForTimeout(1500);
const nf=await p.evaluate(()=>({hist:!!document.querySelector('#nadzis [data-cal]'),row:(document.querySelector('[data-nf]')||{}).innerText||"",nfd:JSON.parse(localStorage.getItem('nfd')||"{}")}));
ok("Newsy dnia: bez „Poprzednie dni”",!nf.hist);ok("Newsy dnia: wiersz fiszek z 2 słów",/2 słowa/.test(nf.row),nf.row.replace(/\s+/g," ")+" | "+JSON.stringify(nf.nfd));await sh('newsy');
const tk=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('settings')||"{}");return null});void tk;
await p.click('[data-nf]');await p.waitForTimeout(1000);
ok("Fiszki z newsów dnia: tylko fiszki",await p.evaluate(()=>/^#nf-\d+$/.test(location.hash)&&!document.querySelector('.tabnav')));await sh('nf');
const nn=await p.evaluate(()=>+fsl.textContent);ok("…2 karty",nn===2,nn);
await p.click('#fno');await p.waitForTimeout(400);await p.click('#fyes');await p.waitForTimeout(400);
const mid=await p.evaluate(d=>JSON.parse(localStorage.nfd)[d],d);ok("Po jednym umiem – jeszcze nie zrobione (tryb umiem)",mid.ok.length===1&&mid.seen.length===2,JSON.stringify(mid));
await p.click('#fyes');await p.waitForTimeout(700);
const done=await p.evaluate(d=>JSON.parse(localStorage.nfd)[d],d);ok("Wszystkie umiem → zrobione",done.ok.length===2,JSON.stringify(done));
await p.evaluate(()=>{location.hash='nadzis'});await p.waitForTimeout(900);
ok("Zadanie Newsy dnia zaliczone",await p.evaluate(()=>!!document.querySelector('.dwid[data-go="newsy"] .dwok')));
// kalendarz dziś
await p.evaluate(d=>{location.hash='nadzis/h'+d},d);await p.waitForTimeout(1200);
const cal=await p.evaluate(()=>{const n=document.querySelector('#nadzis [data-nf]');if(!n)return null;const hs=[...document.querySelectorAll('#nadzis h3.dyh')].map(h=>h.textContent);return {pos:hs,txt:n.innerText.replace(/\s+/g," ")}});ok("Kalendarz: wiersz fiszek z newsów",!!cal,JSON.stringify(cal));await sh('cal');
// 6. odmiana – pusta końcówka
await p.evaluate(()=>{const s=JSON.parse(localStorage.settings||"{}");s.odmMode="type";localStorage.settings=JSON.stringify(s)});
// 7. gra bez końca
await p.evaluate(()=>{location.hash='odmiana'});await p.waitForTimeout(800);await sh('oxmenu');
ok("Odmiana bez końca: menu",await p.evaluate(()=>!!document.querySelector('#oxgo')&&!!document.querySelector('#ox-odmKind')));
await p.click('#ox-odmMode [data-v="click"]');await p.waitForTimeout(300);
ok("Ustawienie zapamiętane",await p.evaluate(()=>JSON.parse(localStorage['odx:cfg']).odmMode==="click"));
await p.click('#oxgo');await p.waitForTimeout(900);
for(let k=0;k<5;k++){await p.click('#odmx .kopt');await p.waitForTimeout(250);await p.click('#oxnext');await p.waitForTimeout(250)}
const gs=await p.evaluate(()=>({st:document.querySelector('.oxst').innerText.replace(/\s+/g," "),x:JSON.parse(localStorage['odx:st']),stat:JSON.parse(localStorage['odm:stat']||"{}")}));
ok("Gra: 5 zdań policzonych",gs.x.nTot===5,gs.st);ok("Wspólne statystyki",Object.values(gs.stat.c||{}).reduce((a,x)=>a+x[1],0)>=5);await sh('oxgame');
// trening z krokami
await p.evaluate(()=>{history.back()});await p.waitForTimeout(700);await p.click('#ox-odmKind [data-v="train"]');await p.waitForTimeout(300);await p.click('#ox-odmCases [data-v="pick"]');await p.waitForTimeout(300);
await p.click('.oxc [data-oc="1"]');await p.click('.oxc [data-oc="2"]');await p.click('.oxc [data-oc="3"]');await p.waitForTimeout(200);
await p.click('#oxgo');await p.waitForTimeout(900);const cs=[];
for(let k=0;k<6;k++){const c=await p.evaluate(()=>{const it=JSON.parse(localStorage['odx:st']);return it.items[it.view].c});cs.push(c);await p.click('#odmx .odcases .kopt');await p.waitForTimeout(200);await p.click('#odmx .kopt:not(.odcases .kopt)').catch(()=>{});await p.waitForTimeout(200);await p.click('#oxnext');await p.waitForTimeout(200)}
ok("Trening: tylko wybrane przypadki (4,5)",cs.every(c=>c===4||c===5),cs.join(","));
// wpisywanie – pusta końcówka rzeczownika
await p.evaluate(()=>{history.back()});await p.waitForTimeout(700);await p.click('#ox-odmKind [data-v="std"]');await p.click('#ox-odmMode [data-v="type"]');await p.waitForTimeout(200);await p.click('#oxgo');await p.waitForTimeout(900);
const r=await p.evaluate(()=>new Promise(res=>{const ia=document.querySelector('input[data-p="a"]');ia.value="ой";document.querySelector('[data-chk]').click();setTimeout(()=>res({ans:!!document.querySelector('#oxnext'),toast:(document.querySelector('#toast.show')||{}).innerText||""}),300)}));
ok("Pusta końcówka rzeczownika da się zatwierdzić",r.ans,JSON.stringify(r));
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
