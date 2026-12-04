const {chromium}=require('playwright');const fs=require('fs');const P=process.argv[2]||8771;
const U=`http://localhost:${P}/index.html`;let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];
const mk=async init=>{const ctx=await b.newContext({viewport:{width:393,height:852},acceptDownloads:true,hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(init||(()=>{}));await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(400);return {ctx,p}};
// 1: brak wprowadzenia
let {ctx,p}=await mk(()=>{if(!sessionStorage.x){sessionStorage.x=1;localStorage.setItem('intro:done','true')}});
ok("Brak okna wprowadzenia",!(await p.$('#intro, .intro')));ok("Stary klucz intro:done usunięty",await p.evaluate(()=>localStorage.getItem('intro:done')===null));
// zmień ustawienia + zdjęcie
await p.evaluate(()=>{const s=JSON.parse(localStorage.settings||"{}");s.bg="photo";s.bgDim="h";s.theme="light";s.accent=s.accent||"x";localStorage.settings=JSON.stringify(s);localStorage.setItem('bg:photo','data:image/jpeg;base64,/9j/AAAA');localStorage.setItem('fdir','ru');localStorage.setItem('srs:test','{"pl":{}}')});
await p.reload();await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(700);
const txt=await p.evaluate(()=>document.body.innerText);ok("Zaawansowane: brak „Pokaż wprowadzenie”",!txt.includes("Pokaż wprowadzenie"));ok("Zaawansowane: grupa Przenoszenie ustawień",txt.includes("Zapisz ustawienia do pliku")&&txt.includes("Wczytaj ustawienia z pliku"));
await p.click('[data-act="setout"]');await p.waitForTimeout(500);ok("Pytanie o zdjęcie tła",!!(await p.$('#sbyes'))&&!!(await p.$('#sbno')));
let [dl]=await Promise.all([p.waitForEvent('download'),p.click('#sbyes')]);const f1=''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/set_ph.json';await dl.saveAs(f1);
const j=JSON.parse(fs.readFileSync(f1,'utf8'));ok("Plik: znacznik i ustawienia",j.app==="SLOVO-USTAWIENIA"&&!!j.data.settings,dl.suggestedFilename());ok("Plik ze zdjęciem zawiera zdjęcie",!!j.data["bg:photo"]);ok("Plik nie zawiera postępu",!Object.keys(j.data).some(k=>k.startsWith("srs:")));
await p.waitForTimeout(500);
await p.click('[data-act="setout"]');await p.waitForTimeout(500);[dl]=await Promise.all([p.waitForEvent('download'),p.click('#sbno')]);const f2=''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/set_no.json';await dl.saveAs(f2);
ok("Plik bez zdjęcia",!JSON.parse(fs.readFileSync(f2,'utf8')).data["bg:photo"]);
// pobierz tło (zdjęcie)
await p.evaluate(()=>{location.hash='ustawienia/tlo'});await p.waitForTimeout(700);ok("Tło: przycisk Pobierz obecne tło",!!(await p.$('[data-act="bgsave"]')));
[dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act="bgsave"]')]);ok("Pobrano własne zdjęcie",dl.suggestedFilename()==="slovo-tlo-moje-zdjecie.jpg");
await p.click('[data-act="bg"][data-v="zorza"]');await p.waitForTimeout(500);
[dl]=await Promise.all([p.waitForEvent('download'),p.click('[data-act="bgsave"]')]);const f3=''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/tlo.webp';await dl.saveAs(f3);ok("Pobrano tło Zorza (webp)",dl.suggestedFilename()==="slovo-tlo-zorza.webp"&&fs.statSync(f3).size>5000&&fs.readFileSync(f3).slice(8,12).toString()==="WEBP",fs.statSync(f3).size+" B");
await p.click('[data-act="bg"][data-v="none"]');await p.waitForTimeout(500);ok("Brak tła → brak przycisku",!(await p.$('[data-act="bgsave"]')));
await ctx.close();
// 2: nowe urządzenie – wczytanie
({ctx,p}=await mk());await p.evaluate(()=>{localStorage.setItem('srs:keep','{"pl":{"a":[1,1]}}')});
await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(700);
ok("Brak cofania przed wczytaniem",!(await p.$('[data-act="setundo"]')));
let [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-act="setin"]')]);await fc.setFiles(f1);await p.waitForTimeout(600);
const body=await p.evaluate(()=>(document.querySelector('.sheet')||{}).innerText||"");ok("Potwierdzenie wczytania",body.includes("Wczytać ustawienia")&&body.includes("zdjęciem tła"));
await p.click('#cyes');await p.waitForTimeout(400);await p.waitForLoadState('load');await p.waitForTimeout(1500);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000}).catch(()=>{});
const st=await p.evaluate(()=>({s:JSON.parse(localStorage.settings),ph:localStorage.getItem('bg:photo'),fd:localStorage.getItem('fdir'),srs:localStorage.getItem('srs:keep'),prev:!!localStorage.getItem('setbk:prev'),theme:document.documentElement.dataset.theme||""}));
ok("Ustawienia wczytane",st.s.bg==="photo"&&st.s.bgDim==="h"&&st.s.theme==="light"&&st.fd==="ru"&&!!st.ph);ok("Postęp nietknięty",!!st.srs);ok("Zapamiętano stan do cofnięcia",st.prev);
await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(700);await p.click('[data-act="setundo"]');await p.waitForTimeout(400);await p.click('#cyes');await p.waitForTimeout(2500);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000}).catch(()=>{});
const st2=await p.evaluate(()=>({s:JSON.parse(localStorage.settings||"{}"),ph:localStorage.getItem('bg:photo'),fd:localStorage.getItem('fdir'),prev:localStorage.getItem('setbk:prev'),srs:localStorage.getItem('srs:keep')}));
ok("Cofnięcie przywraca poprzednie",st2.s.bg!=="photo"&&!st2.ph&&st2.fd!=="ru"&&!st2.prev&&!!st2.srs);
// zły plik
fs.writeFileSync(''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/bad.json','{"app":"ROSYJSKI-KOPIA","data":{}}');
await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(700);[fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-act="setin"]')]);await fc.setFiles(''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/bad.json');await p.waitForTimeout(500);
ok("Kopia postępu zamiast ustawień → komunikat",(await p.evaluate(()=>document.body.innerText)).includes("To kopia postępu"));
// kopia postępu: arkusz
await p.evaluate(()=>{location.hash='ustawienia/kopia'});await p.waitForTimeout(800);ok("Kopia postępu: wybór pliku",!!(await p.$('#bkfile')));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/setx_bk.png'});
await p.evaluate(()=>{history.back()});await p.waitForTimeout(500);await p.evaluate(()=>{location.hash='ustawienia/adv'});await p.waitForTimeout(800);
await p.evaluate(()=>document.querySelector('[data-act="setout"]').scrollIntoView({block:"center"}));await p.waitForTimeout(300);await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/setx_adv.png'});
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
