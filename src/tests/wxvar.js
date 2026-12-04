const {chromium}=require('playwright');const P=process.argv[2]||8790;
(async()=>{const b=await chromium.launch();const all=[],tit=[],seen=new Set;const T0=Date.now();
for(let i=0;i<10;i++){const now=T0+i*864e5;const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo/,r=>r.abort());const p=await ctx.newPage();
 await p.clock.install({time:now});
 await p.addInitScript(now=>{window.__r=[];window.AndroidNotif={setReminders(j){__r.push(j)},setEnabled(){},setDayDone(){},foreground(){},perm(){return 1},ask(){},openSettings(){},test(){},setSound(){}};
  const h={};const q=n=>String(n).padStart(2,"0");for(let k=0;k<72;k++){const d=new Date(now+k*36e5);h[`${d.getFullYear()}-${q(d.getMonth()+1)}-${q(d.getDate())}T${q(d.getHours())}`]=[-6,1,0]}
  localStorage.setItem('wx',JSON.stringify({at:now,h}));localStorage.setItem('settings',JSON.stringify({notif:true,ntWeather:true}))},now);
 await p.goto(`http://localhost:${P}/index.html`);await p.clock.runFor(20000);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000}).catch(()=>{});
 await p.clock.runFor(5000);const r=await p.evaluate(()=>__r.length?JSON.parse(__r[__r.length-1]):[]);
 r.filter(x=>x.t-now<24*36e5&&!seen.has(x.t)).forEach(x=>{seen.add(x.t);const m=x.b.match(/[^.!?]*-6°C[^.!?]*[.!?»)]*[^.!?]*[.!?]?/);if(m)all.push(m[0].trim());tit.push(x.ti)});await ctx.close()}
const m={};all.forEach(x=>m[x]=(m[x]||0)+1);console.log("zdań o pogodzie:",all.length,"różnych:",Object.keys(m).length);console.log(Object.keys(m).slice(0,8).map(x=>" • "+x).join("\n"));
const mt={};tit.forEach(x=>mt[x]=(mt[x]||0)+1);console.log("tytułów:",tit.length,"różnych:",Object.keys(mt).length,"powt:",JSON.stringify(Object.entries(mt).filter(([k,v])=>v>1)));await b.close()})();
