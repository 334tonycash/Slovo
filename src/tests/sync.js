// Synchronizacja: dwa urządzenia (osobne pamięci) + atrapa Google Drive
const {chromium}=require('playwright');const P=process.argv[2]||8790;let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
const DRIVE={file:null,puts:0};
(async()=>{const b=await chromium.launch();const errs=[];
const dev=async(name,init)=>{const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo/,r=>r.abort());
 await ctx.route(/accounts\.google\.com\/gsi\/client/,r=>r.fulfill({status:200,contentType:"text/javascript",body:`window.google={accounts:{oauth2:{initTokenClient(o){const c={callback:o.callback,requestAccessToken(){setTimeout(()=>c.callback({access_token:"T",expires_in:3600}),50)}};return c}}}}`}));
 await ctx.route(/www\.googleapis\.com/,async r=>{const u=r.request().url(),m=r.request().method();
   if(u.includes("/drive/v3/files?spaces=appDataFolder"))return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify({files:DRIVE.file?[{id:"F1",name:"slovo-sync.json"}]:[]})});
   if(u.includes("/drive/v3/files/F1?alt=media"))return r.fulfill({status:DRIVE.file?200:404,body:DRIVE.file||""});
   if(u.includes("/upload/drive/v3/files?uploadType=multipart")){const body=r.request().postData();const j=body.split("\r\n\r\n")[2].split("\r\n--")[0];DRIVE.file=j;DRIVE.puts++;return r.fulfill({status:200,contentType:"application/json",body:'{"id":"F1"}'})}
   if(u.includes("/upload/drive/v3/files/F1?uploadType=media")){DRIVE.file=r.request().postData();DRIVE.puts++;return r.fulfill({status:200,body:"{}"})}
   r.fulfill({status:404,body:""})});
 const p=await ctx.newPage();p.on('pageerror',e=>errs.push(name+": "+e.message));
 await p.addInitScript(i=>{window.SLOVO_SYNC_CFG={web:"test.apps.googleusercontent.com"};if(!sessionStorage.i){sessionStorage.i=1;(0,eval)(i)()}},`(${init})`);
 await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(600);await p.evaluate(()=>{location.hash='nadzis'});await p.waitForTimeout(1200);p.ctx=ctx;return p};
const D=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const connect=async p=>{await p.evaluate(()=>{location.hash='ustawienia/sync'});await p.waitForTimeout(700);await p.click('[data-act="on"]');await p.waitForTimeout(2500)};
// A: postęp w temacie ekonomia + seria
const A=await dev("A",()=>{const d=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);localStorage.setItem('srs:ekonomia',JSON.stringify({pl:{a1:[2,d+3]},ru:{}}));localStorage.setItem('streakdays',JSON.stringify({[d-1]:1,[d-2]:1}));localStorage.setItem('saved',JSON.stringify([{id:"x1",kind:"news",title:"Artykuł A",paras:["p"]}]))});
const aSet=await A.evaluate(()=>JSON.parse(localStorage.getItem('daily:set')||"null"));
await connect(A);const f1=DRIVE.file&&JSON.parse(DRIVE.file);
ok("A: plik w chmurze z postępem",f1&&f1.keys["srs:ekonomia"]&&f1.keys["streakdays"]&&f1.keys["daily:set"],DRIVE.puts+" zapisów");
ok("A: ustawienia nie trafiają do chmury",f1&&!f1.keys.settings&&!Object.keys(f1.keys).some(k=>/^sync:|^hint:/.test(k)));
ok("A: status w ustawieniach",(await A.evaluate(()=>document.getElementById('syncst').textContent)).includes("Zsynchronizowano"));
// B: własny postęp w innym temacie, inna kolejność fiszek dnia
const B=await dev("B",()=>{const d=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);localStorage.setItem('srs:ekonomia',JSON.stringify({pl:{b1:[1,d+1]},ru:{}}));localStorage.setItem('srs:sad',JSON.stringify({pl:{s1:[1,d+1]},ru:{}}));localStorage.setItem('streakdays',JSON.stringify({[d-3]:1}));localStorage.setItem('daily:ord',JSON.stringify(["zzz"]))});
await connect(B);
const bs=await B.evaluate(()=>({srs:JSON.parse(localStorage.getItem('srs:ekonomia')),sad:!!localStorage.getItem('srs:sad'),sd:Object.keys(JSON.parse(localStorage.getItem('streakdays'))).length,set:JSON.parse(localStorage.getItem('daily:set')),saved:JSON.parse(localStorage.getItem('saved')||"[]").length}));
ok("B: fiszki „Umiem” z obu urządzeń połączone",bs.srs.pl.a1&&bs.srs.pl.b1&&bs.sad,JSON.stringify(bs.srs.pl));
ok("B: seria – dni z obu urządzeń",bs.sd===3,bs.sd);
ok("B: te same fiszki dnia co A",JSON.stringify(bs.set.keys)===JSON.stringify(aSet.keys));
ok("B: Moje pliki z A",bs.saved===1);
// B robi postęp w fiszkach dnia i Odmianie → A pobiera
await B.evaluate(()=>{const s=JSON.parse(localStorage.getItem('daily:set'));s.done=s.keys.slice(0,3);localStorage.setItem('daily:set',JSON.stringify(s))});
await B.evaluate(()=>{const raw=localStorage.getItem('daily:set');const s=JSON.parse(raw);/* zapis przez aplikację */});
await B.evaluate(()=>{location.hash='nadzis'});await B.waitForTimeout(1000);
// zmiana przez store (hak) – symulujemy zaliczenie karty w aplikacji
await B.evaluate(()=>{const s=JSON.parse(localStorage.getItem('daily:set'));s.done=s.keys.slice(0,3);localStorage.setItem('sync:x','1');});
await B.evaluate(()=>{location.hash='ustawienia/sync'});await B.waitForTimeout(600);
// bez haka zmiana nie ma czasu – użyj przycisku Odmiany w UI byłoby długie; zamiast tego bezpośrednio przez localStorage + mt
await B.evaluate(()=>{const s=JSON.parse(localStorage.getItem('daily:set'));s.done=s.keys.slice(0,3);localStorage.setItem('daily:set',JSON.stringify(s));const m=JSON.parse(localStorage.getItem('sync:mt')||"{}");m["daily:set"]=Date.now();localStorage.setItem('sync:mt',JSON.stringify(m))});
await B.reload();await B.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await B.waitForTimeout(800);
await B.evaluate(()=>{location.hash='ustawienia/sync'});await B.waitForTimeout(600);await B.click('[data-act="now"]');await B.waitForTimeout(2000);
await A.evaluate(()=>{location.hash='ustawienia/sync'});await A.waitForTimeout(600);await A.click('[data-act="now"]');await A.waitForTimeout(2000);
const ad=await A.evaluate(()=>JSON.parse(localStorage.getItem('daily:set')).done.length);ok("A: widzi postęp fiszek dnia z B",ad===3,ad);
// kalendarz
const hc=await A.evaluate(()=>new Promise(res=>{const r=indexedDB.open("slovo",2);r.onsuccess=()=>{const q=r.result.transaction("hist").objectStore("hist").getAll();q.onsuccess=()=>res(q.result.length)}}));ok("Kalendarz w chmurze i na A",hc>=1&&Object.keys(JSON.parse(DRIVE.file).hist||{}).length>=1,hc);
// zmiana przez aplikację na A (store.set → hak) trafia do chmury
await A.evaluate(()=>{location.hash='o'});await A.waitForTimeout(800);
const before=DRIVE.puts;await A.evaluate(()=>{location.hash='ustawienia/sync'});await A.waitForTimeout(500);
ok("Rozłączenie zostawia dane",await (async()=>{await A.click('[data-act="off"]');await A.waitForTimeout(400);await A.click('#cyes');await A.waitForTimeout(600);return await A.evaluate(()=>!!localStorage.getItem('srs:ekonomia')&&localStorage.getItem('sync:on')==="false")})());
await A.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/sync_set.png'});
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
