// Aura (cień/poświata/animacja) kółek: wyrzut za ekran i powrót po odłożeniu – porównanie z końcowym stanem
const {chromium}=require('playwright');const P=process.argv[2]||8790;let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};
(async()=>{const b=await chromium.launch();const errs=[];
const st=e=>e.evaluate(e=>{const c=getComputedStyle(e);return {cl:e.className,sh:c.boxShadow,an:c.animationName}});
const run=async(style,lv,mode)=>{const ctx=await b.newContext({viewport:{width:393,height:852},hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(s=>localStorage.setItem('settings',JSON.stringify({orbStyle:s})),style);await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(900);
 if(lv>=1){await p.click('#ocenter');await p.waitForTimeout(1400)}if(lv>=2){await p.evaluate(()=>document.querySelectorAll('.stage .sat')[0].click());await p.waitForTimeout(1400)}
 const el=lv===0?await p.$('#ocenter'):(await p.$$('.stage .sat'))[1];
 const ref=await st(el);const bb=await el.boundingBox();const cx=bb.x+bb.width/2,cy=bb.y+bb.height/2;
 await p.mouse.move(cx,cy);await p.mouse.down();await p.waitForTimeout(480);
 if(mode==="throw"){for(let i=1;i<=6;i++){await p.mouse.move(cx+i*70,cy+(lv?1:-1)*i*90);await p.waitForTimeout(12)}await p.mouse.up();await p.waitForFunction(e=>/regrow/.test(e.className),el,{timeout:4000}).catch(()=>{})}
 else{for(let i=1;i<=10;i++){await p.mouse.move(cx-i*6,cy-i*8);await p.waitForTimeout(30)}await p.waitForTimeout(200);await p.mouse.up();await p.waitForFunction(e=>/docking/.test(e.className),el,{timeout:4000}).catch(()=>{});await p.waitForTimeout(250)}
 const mid=await st(el);await p.waitForTimeout(1600);const end=await st(el);await ctx.close();
 const k=x=>x.sh.replace(/oklab\([^)]*\)|color\([^)]*\)/g,'').replace(/0px 0px 0px [\d.]+px/g,'').slice(0,40)+(lv===0?x.an:'');const same=k(mid)===k(end);
 ok(`${style} poziom ${lv} ${mode==="throw"?"wyrzut":"odłożenie"}: aura w trakcie powrotu jak na końcu`,same&&k(end)===k(ref),same?"":`w trakcie [${mid.cl}] ${mid.an} ${mid.sh.slice(0,50)} | koniec ${end.an} ${end.sh.slice(0,50)}`)};
for(const s of ["color","tint","smoke"])for(const lv of [0,1,2])for(const m of ["throw","drop"])await run(s,lv,m);
ok("Brak błędów JS",errs.length===0,errs.join("|"));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
