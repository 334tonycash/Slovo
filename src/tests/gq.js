const {chromium}=require('playwright');let fails=0;const ok=(n,c,x)=>{console.log((c?"OK  ":"FAIL")+" "+n+(x?" – "+x:""));if(!c)fails++};const P=process.argv[2]||8790;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:393,height:852}});await ctx.route(/open-meteo|allorigins|corsproxy|codetabs|meduza|svoboda|mymemory/,r=>r.abort());const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(`http://localhost:${P}/index.html`);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});
const sh=n=>p.screenshot({path:''+(process.env.QA_OUT||'/tmp/slovo-qa')+'/gq_'+n+'.png',fullPage:true});
await p.evaluate(()=>{location.hash='o/N'});await p.waitForTimeout(1500);await sh('orbit');
ok("Kółko Gry w Nauce",await p.evaluate(()=>!!document.querySelector('[data-k="gry"]')&&!document.querySelector('[data-k="typing"]')));
await p.evaluate(()=>document.querySelector('[data-k="gry"]').click());await p.waitForTimeout(1200);await sh('gry');
{const gt=await p.evaluate(()=>[...document.querySelectorAll('#gry .gtile b')].map(b=>b.textContent).join("|"));ok("Ekran Gry – 5 gier",gt.replace(/Gra: /g,"")==="Cyrylica|Odmiana|Imiesłowy|Rozkaz|Rozmowa",gt)}
for(const h of ["pisanie","odmiana","imgra","rzgra"]){await p.click(`#gry [data-h="${h}"]`);await p.waitForTimeout(900);const t=await p.evaluate(()=>document.querySelector('.appbar-title b').textContent+" / "+document.querySelector('#back span').textContent);ok("Gra "+h,/^Gra: /.test(t)&&/Gry$/.test(t),t);await p.evaluate(()=>history.back());await p.waitForTimeout(800)}
for(const [kind,route] of [["im","imgra"],["rz","rzgra"]]){
 await p.evaluate(r=>{location.hash=r},route);await p.waitForTimeout(800);await sh(kind+'menu');
 const n=await p.evaluate(()=>document.querySelector('#gq .lsub:nth-of-type(2)')?.innerText||document.querySelector('#gq').innerText.match(/(\d+) zada/)?.[1]);ok(kind+": menu z pulą",!!n,String(n).slice(0,80));
 await p.click('#gqgo');await p.waitForTimeout(800);
 // klik: 12 zadań
 let types=new Set(),bad=0;
 for(let i=0;i<12;i++){const st=await p.evaluate(()=>{const x=document.querySelector('#gqx');return {tiles:!!x.querySelector('.ktiles'),sub:(x.querySelector('.gqsub')||{}).textContent||"",q:x.querySelector('.q').textContent}});types.add(st.sub.slice(0,25));
   if(st.tiles){await p.evaluate(()=>{document.querySelectorAll('#gqx .kpool .ktile').forEach((t,j)=>{if(j<2)t.click()});document.querySelector('[data-kchk]').click()})}
   else await p.click('#gqx .kopt >> nth=0');
   await p.waitForTimeout(200);const fb=await p.evaluate(()=>!document.querySelector('#gqfb').hidden);if(!fb)bad++;await p.click('#gqnext');await p.waitForTimeout(150)}
 const ses=await p.evaluate(k=>JSON.parse(localStorage['gq:'+k+':ses']),kind);ok(kind+": 12 zadań, informacja zwrotna",bad===0&&ses.n===12,JSON.stringify({n:ses.n,ok:ses.ok,pend:ses.pend.length}));
 await sh(kind+'game');
 // błąd wraca
 const st=await p.evaluate(k=>JSON.parse(localStorage['gq:'+k+':stat']),kind);ok(kind+": statystyki",Object.values(st).reduce((a,x)=>a+x[1],0)===12,JSON.stringify(st));
 // wpisywanie
 await p.evaluate(()=>history.back());await p.waitForTimeout(700);await p.click('#gq-mode [data-v="type"]');await p.waitForTimeout(300);await p.click('#gqgo');await p.waitForTimeout(700);
 const right=await p.evaluate(()=>{return 1});void right;
 await p.fill('#in-gqx','xxx');await p.click('#gqchk');await p.waitForTimeout(200);ok(kind+": wpisywanie – błąd pokazany",await p.evaluate(()=>document.querySelector('#gqx').classList.contains('bad')));
 await p.click('#gqnext');await p.waitForTimeout(200);await p.click('#gqgive');await p.waitForTimeout(200);ok(kind+": Nie wiem",await p.evaluate(()=>!document.querySelector('#gqfb').hidden));
 // egzamin
 await p.evaluate(()=>history.back());await p.waitForTimeout(700);await p.click('#gq-mode [data-v="click"]');await p.waitForTimeout(300);await p.click('#gqexam');await p.waitForTimeout(700);
 for(let i=0;i<20;i++){const tiles=await p.evaluate(()=>!!document.querySelector('#gqx .ktiles'));if(tiles)await p.evaluate(()=>{document.querySelector('#gqx .kpool .ktile').click();document.querySelector('[data-kchk]').click()});else await p.click('#gqx .kopt >> nth=0');await p.waitForTimeout(120)}
 const res=await p.evaluate(()=>document.querySelector('.examres')?.innerText);ok(kind+": egzamin – wynik",!!res,res&&res.replace(/\s+/g," "));await sh(kind+'exam');
 await p.evaluate(()=>{location.hash=''});await p.waitForTimeout(500);
}
ok("Brak błędów JS",errs.length===0,errs.join(" | "));await b.close();console.log(fails?fails+" FAIL":"WSZYSTKO OK")})();
