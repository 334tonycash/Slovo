const {chromium}=require('playwright');const fs=require('fs');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:852}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{window.__s=[];let st=0,res=null;window.AndroidPick={pick(){st=1;setTimeout(()=>{res="data:image/jpeg;base64,/9j/";st=2},200)},
 pickFile(){st=1;setTimeout(()=>{res=window.__file||"";st=window.__file?2:3},200)},saveFile(n,t){__s.push({n,t,m:"json"});st=1;setTimeout(()=>{res="ok";st=2},200)},
 saveData(n,m,d){__s.push({n,m,len:d.length,head:d.slice(0,30)});st=1;setTimeout(()=>{res="ok";st=2},200)},state(){return st},take(){const r=res;res=null;st=0;return r}}});
await p.goto('http://localhost:8771/index.html');await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
await p.evaluate(()=>{const s=JSON.parse(localStorage.settings||"{}");s.bg="cyr";localStorage.settings=JSON.stringify(s);location.hash='ustawienia/adv'});await p.waitForTimeout(700);
await p.click('[data-act="setout"]');await p.waitForTimeout(700);let s=await p.evaluate(()=>__s);ok("Android: Zapisz jako (bez pytania, brak zdjęcia)",s.length===1&&JSON.parse(s[0].t).app==="SLOVO-USTAWIENIA",s[0]&&s[0].n);
const txt=s[0].t;ok("Android: toast po zapisie",(await p.evaluate(()=>document.body.innerText)).includes("Zapisano plik z ustawieniami"));
await p.evaluate(()=>{location.hash='ustawienia/tlo'});await p.waitForTimeout(700);await p.click('[data-act="bg"][data-v="cyr"]');await p.waitForTimeout(500);await p.click('[data-act="bgsave"]');await p.waitForTimeout(900);s=await p.evaluate(()=>__s);
ok("Android: tło przez saveData (webp z pliku)",s.length===2&&s[1].m==="image/webp"&&s[1].head.startsWith("data:image/webp;base64")&&s[1].len>1000,JSON.stringify(s[1]));
await p.evaluate(t=>{const j=JSON.parse(t);const x=JSON.parse(j.data.settings);x.bgDim="l";x.bg="mgla";j.data.settings=JSON.stringify(x);window.__file=JSON.stringify(j);location.hash='ustawienia/adv'},txt);await p.waitForTimeout(700);
await p.click('[data-act="setin"]');await p.waitForTimeout(700);ok("Android: wybór pliku → potwierdzenie",(await p.evaluate(()=>(document.querySelector('.sheet')||{}).innerText||"")).includes("Wczytać ustawienia"));
await p.click('#cyes');await p.waitForTimeout(2500);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000}).catch(()=>{});
ok("Android: ustawienia wczytane",await p.evaluate(()=>JSON.parse(localStorage.settings).bg==="mgla"));
await p.evaluate(()=>{window.__file='{"app":"ROSYJSKI-KOPIA","v":1,"data":{"settings":"{}"}}';location.hash='ustawienia/kopia'});await p.waitForTimeout(900);
ok("Android: Kopia postępu – przycisk wyboru pliku",!!(await p.$('#bkapick')));await p.click('#bkapick');await p.waitForTimeout(700);
ok("Android: plik kopii wybrany (bez wklejania do pola)",(await p.$eval('#bkfname',e=>e.textContent)).startsWith("Wybrano plik")&&(await p.$eval('#bktxt',e=>e.value))==="");
await p.evaluate(()=>{window.__file=""});await p.click('#bkapick');await p.waitForTimeout(700);ok("Android: anulowanie nic nie psuje",(await p.$eval('#bkfname',e=>e.textContent)).startsWith("Wybrano plik"));
await p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/setand_bk.png'});
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
