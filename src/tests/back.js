const {chromium}=require('playwright');const P=process.argv[2]||8790;let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];const shots=[];
for(const [nm,set,cs] of [["glass",{bg:"zorza"}],["faint",{bg:"zorza",homeChrome:"faint"}],["full",{bg:"zorza",homeChrome:"full"}],["light",{bg:"mgla",theme:"light"},"light"],["tint",{bg:"zorza",orbStyle:"tint"}]]){
 const ctx=await b.newContext({viewport:{width:393,height:852},colorScheme:cs||'dark'});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(s=>localStorage.setItem('settings',JSON.stringify(s)),set);await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(800);
 await p.click("#ocenter");await p.waitForTimeout(3000);
 const st=await p.evaluate(()=>{const c=document.querySelector('#ocenter'),h=document.querySelector('#ohome');const f=e=>e?getComputedStyle(e).backgroundColor+" | "+getComputedStyle(e).backdropFilter:"-";return {cls:c.className,back:f(c),home:f(h)}});
 console.log(nm,JSON.stringify(st));if(nm!=="full")ok(nm+": strzałka wtopiona (szkło)",/blur/.test(st.back),st.back);else ok("full: strzałka pełna",/none/.test(st.back));
 await p.screenshot({path:`'+(process.env.QA_OUT||'/tmp/slovo-qa')+'/back_${nm}.png`});await ctx.close()}
ok("Brak błędów JS",errs.length===0,errs.join("|"));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
