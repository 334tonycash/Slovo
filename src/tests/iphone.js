// 8.56: wersja z GitHuba (build/pwa) na emulacji iPhone'a – bez mostków Androida; OK / BŁĄD
const {chromium,devices}=require('playwright');
const U=process.env.PWA_URL||'http://localhost:8792/index.html';
(async()=>{const b=await chromium.launch();const errs=[];const ok=(n,c,i)=>console.log((c?"OK   ":"BŁĄD ")+n+(i?" – "+i:""));
const ctx=await b.newContext({...devices['iPhone 14'],colorScheme:'light'});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));
const shot=n=>p.screenshot({path:(process.env.QA_OUT||'/tmp/slovo-qa')+'/iphone_'+n+'.png'});
const go=async(h,w=1200)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(w)};
try{await p.goto(U);await p.waitForFunction(()=>!document.getElementById('splash'),null,{timeout:25000});await p.waitForTimeout(800);
  ok("Start bez mostków Androida",await p.evaluate(()=>!window.AndroidApp&&!!document.querySelector('#app')));
  ok("Manifest i ikona dla iPhone'a",await p.evaluate(()=>!!document.querySelector('link[rel=manifest]')&&!!document.querySelector('link[rel=apple-touch-icon]')&&!!document.querySelector('meta[name=apple-mobile-web-app-capable]')));
  ok("Układ: telefon",await p.evaluate(()=>document.documentElement.className.includes('phone')||document.body.className.includes('phone')||innerWidth<500));
  await shot("menu");
  for(const [h,n] of [["o/N","nauka"],["gry","gry"],["rozmowa","rozmowa"],["nadzis","nadzis"],["ustawienia","ustawienia"],["ustawienia/tts","wymowa"],["ekonomia","temat"],["pismo","pismo"]]){await go(h);ok("Ekran: "+n,await p.evaluate(()=>document.querySelector('#app').textContent.length>50));await shot(n)}
  await go("ustawienia/tts");ok("Wymowa: naturalny głos dostępny",await p.evaluate(()=>!!window.SlovoLektor&&document.querySelectorAll('[data-act="lkpick"]').length===4));
  ok("Brak poziomego przewijania",await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}catch(e){console.log("BŁĄD wyjątek: "+e.message)}
ok(errs.length?"Błędy JS":"Brak błędów JS",!errs.length,errs.slice(0,5).join(" | "));await b.close()})();
