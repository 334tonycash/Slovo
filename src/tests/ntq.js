const {chromium}=require('playwright');const P=process.argv[2]||8790;let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];
const run=async(set,wx)=>{const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo/,r=>r.abort());const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(([s,wx])=>{window.__r=[];window.__t=[];window.AndroidNotif={setReminders(j){__r.push(j)},setEnabled(){},setDayDone(){},foreground(){},perm(){return 1},ask(){},openSettings(){},test(a,b){__t.push([a,b])}};
   localStorage.setItem('settings',JSON.stringify(Object.assign({notif:true},s)));if(wx)localStorage.setItem('wx',JSON.stringify((0,eval)(wx)()))},[set,wx?`(${wx})`:null]);
 
 await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForFunction(()=>__r.length>0,null,{timeout:15000}).catch(()=>{});await p.waitForTimeout(300);
 const r=await p.evaluate(()=>__r.length?JSON.parse(__r[__r.length-1]):null);return {p,ctx,r}};
let {p,ctx,r}=await run({});ok("Lista powiadomień zbudowana",r&&r.length>=55,r&&r.length);
const ti=r.map(x=>x.ti),bd=r.map(x=>x.b);console.log("PRZYKŁADY:");r.slice(0,9).forEach(x=>console.log(" •",new Date(x.t).toLocaleString("pl-PL"),"|",x.ti,"|",x.b));
const dup=a=>{const m={};a.forEach(x=>m[x]=(m[x]||0)+1);return Object.entries(m).filter(([k,v])=>v>1)};
ok("Tytuły bez powtórek przez 3 tygodnie",dup(ti).length===0,JSON.stringify(dup(ti).slice(0,3)));
const ext=bd.map(x=>(x.match(/(🗣️|💡|📈)[^]*$/)||[""])[0]).filter(Boolean);ok("Przysłowia i ciekawostki bez powtórek",dup(ext).length===0&&ext.length>=35,ext.length+" dodatków, powtórki: "+dup(ext).length);
ok("Każde powiadomienie ma treść",bd.every(x=>x.length>10));ok("Bez wzmianki o pogodzie bez prognozy",!bd.some(x=>/\d°C/.test(x)),bd.filter(x=>/\d°C/.test(x)).slice(0,2).join(" || "));
ok("Długość rozsądna (≤ 260 znaków)",bd.every(x=>x.length<=260),Math.max(...bd.map(x=>x.length)));
ok("Bez niewypełnionych {x}",!r.some(x=>/\{\w\}/.test(x.ti+x.b)));
// próbne – różne za każdym razem
await p.evaluate(()=>{location.hash='ustawienia/przyp'});await p.waitForTimeout(800);const tb=await p.$('[data-act="test"]');
if(tb){for(let i=0;i<4;i++){await tb.click();await p.waitForTimeout(250)}const t=await p.evaluate(()=>__t);ok("Próbne powiadomienia różne",new Set(t.map(x=>x[0]+x[1])).size===t.length&&t.length===4);t.forEach(x=>console.log("  próbne:",x[0],"|",x[1]))}else ok("Przycisk próbnego",false,"brak");
await ctx.close();
// z prognozą pogody
const wx=()=>{const h={};const p=n=>String(n).padStart(2,"0");for(let i=0;i<7*24;i++){const d=new Date(Date.now()+i*36e5);h[`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}`]=[3,61,80]}return {at:Date.now(),h}};
({p,ctx,r}=await run({ntWeather:true},wx));{const ws=r.map(x=>(x.b.match(/^[^.!?]*\d°C[^.!?]*[.!?]/)||[""])[0].replace(/-?\d+°C/,"T")).filter(Boolean);const m={};ws.forEach(x=>m[x]=(m[x]||0)+1);ok("Pogoda: zdania się nie powtarzają",ws.length>0&&Object.values(m).every(v=>v===1),ws.length+" zdań");console.log("  pogoda:",ws.slice(0,4).join(" | "))}const wbody=r.filter(x=>/\d°C/.test(x.b));ok("Z prognozą: pogoda tylko na najbliższe 2 doby",wbody.length>0&&wbody.every(x=>x.t-Date.now()<48*36e5+36e5),wbody.length+" z pogodą; "+wbody.map(x=>Math.round((x.t-Date.now())/36e5)+"h").join(","));await ctx.close();
// stara prognoza
const wxOld=()=>{const h={};const p=n=>String(n).padStart(2,"0");for(let i=0;i<7*24;i++){const d=new Date(Date.now()+i*36e5);h[`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}`]=[3,61,80]}return {at:Date.now()-50*36e5,h}};
({p,ctx,r}=await run({ntWeather:true},wxOld));ok("Stara prognoza: bez pogody",!r.some(x=>/\d°C|☔/.test(x.ti+x.b)),r.filter(x=>/\d°C|☔/.test(x.ti+x.b)).slice(0,2).map(x=>x.ti+" | "+x.b).join(" || "));await ctx.close();
// jedna godzina
({p,ctx,r}=await run({ntOn2:false,ntOn3:false}));ok("Jedna godzina: bez powtórek",dup(r.map(x=>x.ti)).length===0&&dup(r.map(x=>x.b)).length===0,r.length+" "+JSON.stringify(dup(r.map(x=>x.ti))).slice(0,200)+JSON.stringify(dup(r.map(x=>x.b))).slice(0,300));await ctx.close();
ok("Brak błędów JS",errs.length===0,errs.join("|"));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
