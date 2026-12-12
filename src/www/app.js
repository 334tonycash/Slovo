/* Rosyjski 3 – silnik aplikacji. Dane tematów są w topics/*.js i wywołują Rosyjski.addTopic({...}).
   Interfejs zaprojektowany według zasad z „Give Good Mobile” (J. Natoli) i „Designing Mobile Apps” (J. Cuello, J. Vittone).
   Klucze localStorage: settings, last, recent, homeGroup, tab:<id>, srs:<id> (powtórki fiszek, osobno pl/ru),
   unk2:<id>, ex:<id>, my:<id> (własne słówka), wsrc:<id>, hide, fsrc:<id>, fdir, ford, hint:*;
   stare known:<id>/unk:<id> są tylko czytane przy pierwszej migracji. */
(function(){
"use strict";
const TOPICS=[];
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/"/g,"&quot;");
const stripAcc=s=>String(s).replace(/\u0301/g,"");
/* porównywanie odpowiedzi: bez wielkości liter, akcentów, ё/е, interpunkcji; „63%” pasuje do każdej poprawnej formy „63 процента/процентов” z klucza */
const norm=s=>stripAcc(s).toLowerCase().replace(/ё/g,"е").replace(/(\d)\s*%/g,"$1 %")
  .replace(/[.,!?;:«»„“”"…–—\-()]/g," ").replace(/\s+/g," ").trim();
const LAT=/[a-z]/i;
/* warianty odpowiedzi zapisane jako „[a|b]” (pusty wariant = część opcjonalna) */
function alts(s){const m=s.match(/\[([^\]]*)\]/);if(!m)return [s.replace(/\s+/g," ").trim()];
  return m[1].split("|").flatMap(o=>alts(s.slice(0,m.index)+o+s.slice(m.index+m[0].length)))}
const firstAlt=s=>alts(s)[0];
/* localStorage z kontrolą typu: uszkodzony albo obcy zapis nie psuje ekranu, tylko wraca do wartości domyślnej */
const store={get(k,d){try{const v=localStorage.getItem(k);if(!v)return d;const x=JSON.parse(v);
    if(Array.isArray(d))return Array.isArray(x)?x:d;
    if(d&&typeof d==="object")return x&&typeof x==="object"&&!Array.isArray(x)?x:d;
    if(typeof d==="string"||typeof d==="number"||typeof d==="boolean")return typeof x===typeof d?x:d;
    return x==null?d:x}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));if(SYNC_HOOK)SYNC_HOOK(k)}catch(e){if(!store._warned){store._warned=true;setTimeout(()=>{try{toast("Nie udało się zapisać postępu. Pamięć telefonu może być pełna","alert")}catch(_){}},0)}}},
  del(k){try{localStorage.removeItem(k);if(SYNC_HOOK)SYNC_HOOK(k)}catch(e){}}};
let SYNC_HOOK=null,VIEW_T0=Date.now();/* 8.38: synchronizacja zapisuje, kiedy zmienił się każdy klucz postępu */
const PERS=["я","ты","он / она / оно","мы","вы","они"];
const PERS_SHORT=["я","ты","он","мы","вы","они"];
const PAST_SHORT=["он","она","оно","они"];
const plural=(n,a,b,c)=>n===1?a:(n%10>=2&&n%10<=4&&(n%100<10||n%100>=20))?b:c;
const reduceMotion=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Wyszukiwanie bez znaczenia wielkości liter, ё/е i polskich ogonków – znak w znak, żeby dało się podświetlić trafienie */
const FOLD={"ё":"е","ą":"a","ć":"c","ę":"e","ł":"l","ń":"n","ó":"o","ś":"s","ź":"z","ż":"z"};
const fold=s=>[...s.toLowerCase()].map(c=>FOLD[c]||c).join("");
/* to samo dla rosyjskiego z akcentami: dopasowanie ignoruje znak akcentu, a wynik go zachowuje */
function highlightRu(text,q){const a=accent(text);if(!q)return esc(a);let f="";const map=[];
  [...a].forEach((ch,i)=>{if(ch==="\u0301")return;const l=ch.toLowerCase();f+=FOLD[l]||l;map.push(i)});
  const i=f.indexOf(q);if(i<0)return esc(a);const s=map[i];let e=map[i+q.length-1]+1;if(a[e]==="\u0301")e++;
  return esc(a.slice(0,s))+"<mark>"+esc(a.slice(s,e))+"</mark>"+esc(a.slice(e))}
function highlight(text,q){
  if(!q)return esc(text);
  const f=fold(text),i=f.indexOf(q);
  if(i<0)return esc(text);
  return esc(text.slice(0,i))+"<mark>"+esc(text.slice(i,i+q.length))+"</mark>"+esc(text.slice(i+q.length));
}

/* ---------- Ustawienia ---------- */
/* domyślne ustawienia po instalacji (8.42: zestaw Oskara z 28.11.2026, bez zdjęcia tła) */
const DEFAULTS={"odmPl":false,"voice":"piper","pvoice":"dmitri","aiTr":true,"aiWhy":true,"nfDone":"ok","odmKind":"std","odmSteps":"case","odmCases":"all","odmC1":true,"odmC2":true,"odmC3":true,"odmC4":true,"odmC5":true,"ntSound":"dzwonek","ntProv":true,"ntFact":true,"ntAkt":true,"dateLang":"ru","dateNum":"both","hz":"max","bg":"tram","bgWhere":"start","bgDim":"h","bgBlur":"s","histDays":"30","calDays":"30","notif":true,"ntOn1":true,"ntOn2":true,"ntOn3":true,"ntT1":"08:00","ntT2":"14:00","ntT3":"20:00","ntWeather":true,"ntWord":true,"flip":"flip","theme":"dark","textSize":"s","accents":true,"ttsRate":"n","exKbd":true,"fquiz":false,"ansMode":"click","pickMode":"form","showTyping":true,"ldBar":false,"showDykt":true,"showDaily":true,"umiem":false,"games":false,"txTasks":false,"ctxCard":false,"exam":false,"examLen":"30","exRule":true,"exSelf":true,"drillOn":true,"tileFakes":true,"slMode":"pen","hwStyle":"adult","hwTrace":true,"hwCopy":true,"hwMem":true,"hwSize":"m","hwPaper":"lines","hwSave":true,"hwKSize":"m","hwKFull":true,"hwKGuard":true,"lkPrep":"topic","lkLong":"first","sound":true,"haptics":true,"celebrate":true,"showStreak":true,"odmMode":"click","odmLevel":"hard","streakFisz":true,"streakOdm":true,"streakNews":true,"streakSluch":false,"v60":true,"dailyN":"25","newsN":"3","srcMeduza":true,"srcSwoboda":true,"showFiles":true,"showStudia":true,"showNauka":true,"showGram":true,"offDays":"7","showBadges":true,"goalC":"20","goalR":"1","goalW":"1","v29":true,"v31":true,"v41":true,"v51":true,"v511":true,"order1":["files","sec:N","sec:S"],"v612":true,"v616":true};
let S=Object.assign({},DEFAULTS,store.get("settings",{}));
/* migracje z wersji 2.9–5.27 usunięte w 7.6 – wszystkie urządzenia je przeszły */
/* 6.0: czysty wygląd z projektu także w zainstalowanej aplikacji (postęp i pozostałe ustawienia zostają) */
if(!S.v60){Object.assign(S,{umiem:false,games:false,txTasks:false,v60:true});store.set("settings",S)}
/* 6.16: Słuchanie dnia nie jest potrzebne do serii */
if(!S.v616){S.streakSluch=false;S.v616=true;store.set("settings",S)}
/* 8.57: Słuchanie dnia – notatka rysikiem na kartce A4 jako domyślna */
if(!S.v857){S.slMode="pen";S.v857=true;store.set("settings",S)}
/* 8.68: Awangarda jedynym stylem, akcent czerwony */
if(!S.v868){S.bgWhere="start";["design","bgAll","bgBlobs","orbStyle","v863","v864","v866"].forEach(k=>delete S[k]);S.v868=true;store.set("settings",S)}
/* 10.2: usunięte ustawienia – jedna stała wersja zamiast wyboru */
if(!S.v1020){"bgMove homeChrome resPlain devMode orbPos gearPos groupCount homeProgress selfDot loadWait loadSkip start accentC deckBar fsBtn wChips exNav exLevels tab_teoria tab_slowka tab_teksty tab_czasowniki tab_cwiczenia tab_fiszki cardTag counter fsSwipe optCount exSort hwAnim hwGuides hwScore hwPen hwNewsMode hwNewHi hwTapWord hwQuiz".split(" ").forEach(k=>delete S[k]);S.v1020=true;store.set("settings",S)}
/* 8.65: głos bez czekania – jednorazowo nagrywa się wszystko, potem otwarte tematy; długie teksty od pierwszego zdania */
if(!S.v865){S.lkPrep="topic";S.lkLong="first";S.v865=true;store.set("settings",S)}
/* 6.12: trudniejsza Odmiana dnia jako domyślna */
if(!S.v612){S.odmLevel="hard";S.v612=true;store.set("settings",S)}
const TEXT_SCALE={s:.9,m:1,l:1.12,xl:1.25,xxl:1.45};
function saveSettings(){store.set("settings",S)}
/* 7.8: rodzaj urządzenia – telefon, tablet albo komputer (wykrywany sam; można wymusić w Ustawieniach → Motyw) */
function detectDevice(){const mm=q=>{try{return matchMedia(q).matches}catch(e){return false}};
  const coarse=mm("(pointer:coarse)"),hover=mm("(hover:hover)")&&mm("(pointer:fine)"),sw=Math.min(screen.width||innerWidth,screen.height||innerHeight),w=innerWidth;
  if(window.AndroidApp||coarse||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&!hover))return sw>=600?"tablet":"phone";
  return w<600?"phone":hover||w>=1100?"desktop":"tablet"}
function applyDevice(){const r=document.documentElement,d=detectDevice();
  r.dataset.dev=d;r.dataset.orient=innerWidth>innerHeight?"land":"port";r.dataset.input=matchMedia("(hover:hover) and (pointer:fine)").matches?"mouse":"touch";DEV=d}
let DEV="phone";
/* wysokość okna z rzeczywistego rozmiaru (100vh/100dvh na Androidzie nie nadąża za chowaniem pasków systemowych) */
/* miarka: element przypięty do górnej i dolnej krawędzi okna; obserwator zmiany rozmiaru łapie każdą zmianę, także bez zdarzenia resize */
{const pr=document.createElement("div");pr.id="vhp";pr.setAttribute("aria-hidden","true");document.body.appendChild(pr);
  const appH=()=>{const h=pr.offsetHeight;if(h>100)document.documentElement.style.setProperty("--app-h",h+"px");else document.documentElement.style.removeProperty("--app-h")};
  appH();if(window.ResizeObserver)new ResizeObserver(appH).observe(pr);addEventListener("resize",appH);addEventListener("load",appH);document.addEventListener("visibilitychange",()=>{if(!document.hidden)appH()})}
addEventListener("resize",()=>{const o=DEV;applyDevice();if(o!==DEV&&VIEW==="home"&&OL)orbit(OL.lv,OL.gi,OL.si)});
/* 8.4: tło – obraz pod menu (albo na wszystkich ekranach), plamy, ruch, przyciemnienie; kółka szklane */
const BG_DIR="bg/";
const BGS=[["none","Brak"],["cyr","Cyrylica"],["zorza","Zorza"],["miasto","Miasto"],["mgla","Mgiełka"],["brzozy","Brzozy"],["mapa","Poziomice"],["photo","Moje zdjęcie"]];
/* 9.1: bez tła „Tramwaj” – wraca własne zdjęcie (jeśli jest) albo brak tła */
if(S.bg==="tram"){S.bg=(()=>{try{return localStorage.getItem("bg:photo")}catch(e){return ""}})()?"photo":"none";delete S.bgDark;store.set("settings",S)}
const BG_DIM={cyr:[.35,.55],zorza:[.1,.35],miasto:[.05,.3],mgla:[.05,.25],brzozy:[.45,.7],mapa:[.2,.4],photo:[.4,.62]};
const BG_ADD={n:-.4,l:-.12,m:0,h:.18},BG_BLUR={n:0,s:5,m:12,h:24};
const bgPhoto=()=>{try{return localStorage.getItem("bg:photo")||""}catch(e){return ""}};
let bgObs=null;
function bgSync(){const a=document.getElementById("app");document.documentElement.classList.toggle("bghome",!!(a&&a.querySelector(":scope > .screen.home3")))}
function applyBg(){
  const r=document.documentElement,b=document.body;if(!b)return;
  
  let k=BG_DIM[S.bg]?S.bg:"none",src=k==="photo"?bgPhoto():k==="none"?"":BG_DIR+k+".webp";
  let L=document.getElementById("bgl");
  {const app=document.getElementById("app");if(!bgObs&&app){bgObs=new MutationObserver(bgSync);bgObs.observe(app,{childList:true})}bgSync()}
  if(!src){if(L)L.remove();r.classList.remove("hasbg");return}
  if(!L){L=document.createElement("div");L.id="bgl";L.setAttribute("aria-hidden","true");L.innerHTML='<div class="bgi"></div><div class="bgtw"></div><div class="bgdim"></div>';b.prepend(L)}
  L.dataset.k=k;const d=BG_DIM[k],a=BG_ADD[S.bgDim]||0;
  L.style.setProperty("--d1",Math.max(0,d[0]+a).toFixed(2));L.style.setProperty("--d2",Math.max(0,d[1]+a).toFixed(2));
  L.style.setProperty("--blur",k==="photo"?(BG_BLUR[S.bgBlur]??12)+"px":"0px");
  const bi=L.children[0];if(bi._src!==src){bi.style.backgroundImage=`url("${src}")`;bi._src=src}
  const tw=L.children[1];if(!tw.childElementCount){let h="";const R=Math.random;for(let i=0;i<36;i++)h+=`<i style="left:${(R()*100).toFixed(1)}%;top:${(R()*60).toFixed(1)}%;--t:${(3+R()*5).toFixed(1)}s;--dl:-${(R()*8).toFixed(1)}s;--s:${(.6+R()*.9).toFixed(2)}"></i>`;tw.innerHTML=h}
  r.classList.add("hasbg");const w=S.bgWhere||"start";r.classList.toggle("bgall",w!=="start");r.classList.toggle("bgsoft",w==="soft");
  bgSync()}
/* Android: wybór zdjęcia/pliku albo „Zapisz jako” – start(A) otwiera okno systemu, cb(wynik) albo cb(null) po anulowaniu */
function pickWait(start,cb){const A=window.AndroidPick;try{start(A)}catch(e){cb(null);return}
  const t=setInterval(()=>{let st=3;try{st=A.state()}catch(e){}if(st===1)return;clearInterval(t);let d=null;if(st===2)try{d=A.take()}catch(e){}cb(d)},300)}
/* 8.28: obecne tło jako plik – [nazwa, adres obrazu] albo null, gdy tła nie ma */
function bgCur(){const k=BG_DIM[S.bg]?S.bg:"none";if(k==="none")return null;
  if(k==="photo"){const ph=bgPhoto();return ph?["slovo-tlo-moje-zdjecie.jpg",ph]:null}
  return ["slovo-tlo-"+k+".webp",BG_DIR+k+".webp"]}
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
function bgSave(){const c=bgCur();if(!c)return;const [name,url]=c,mime=name.endsWith(".jpg")?"image/jpeg":"image/webp",ok=()=>toast("Zapisano tło: "+name);
  if(window.AndroidPick&&AndroidPick.saveData){
    const send=d=>pickWait(A=>A.saveData(name,mime,d),r=>{if(r==="ok")ok()});
    if(url.startsWith("data:")){send(url);return}
    const x=new XMLHttpRequest();x.open("GET",url,true);x.responseType="blob";
    x.onload=()=>{const b=x.response;if(!b||!b.size){toast("Nie udało się odczytać tła","alert");return}const fr=new FileReader();fr.onload=()=>send(String(fr.result));fr.readAsDataURL(b)};
    x.onerror=()=>toast("Nie udało się odczytać tła","alert");x.send();return}
  /* przeglądarka: plik przez blob (bez przechodzenia na adres obrazka – na iPhonie w trybie aplikacji nie byłoby powrotu); na iPhonie arkusz „Udostępnij” → Zapisz obraz */
  const fail=()=>toast("Nie udało się zapisać tła","alert");
  fetch(url).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(bl=>{const f=new File([bl],name,{type:mime});
    if(isIOS()&&navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f]}).then(ok,e=>{if(e&&e.name!=="AbortError")fail()});
    const u=URL.createObjectURL(bl),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);ok()}).catch(fail)}
/* zdjęcie z galerii → mniejszy JPEG w pamięci aplikacji */
function bgShrink(url,cb){const im=new Image();im.onload=()=>{const M=1100,sc=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*sc)),h=Math.max(1,Math.round(im.naturalHeight*sc));
  const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(im,0,0,w,h);let u="";try{u=c.toDataURL("image/jpeg",.8)}catch(e){}cb(u)};im.onerror=()=>cb("");im.src=url}
function bgPick(after){
  const done=d=>{if(!d){toast("Nie udało się wczytać zdjęcia","alert");return}bgShrink(d,u=>{if(!u){toast("Nie udało się wczytać zdjęcia","alert");return}
    try{localStorage.setItem("bg:photo",u)}catch(e){toast("Zdjęcie się nie zmieściło. Wybierz inne","alert");return}
    S.bg="photo";saveSettings();applyBg();buzz(6);if(after)after()})};
  if(window.AndroidPick){pickWait(A=>A.pick(),d=>{if(d!=null)done(d)});return}
  const i=document.createElement("input");i.type="file";i.accept="image/*";i.style.display="none";document.body.appendChild(i);
  i.onchange=()=>{const f=i.files&&i.files[0];i.remove();if(!f)return;const fr=new FileReader();fr.onload=()=>done(String(fr.result||""));fr.onerror=()=>done("");fr.readAsDataURL(f)};i.click()}
function bgPicker(){const cur=BG_DIM[S.bg]?S.bg:"none",ph=bgPhoto();
  return `<div class="bgpick" role="radiogroup" aria-label="Tło">${BGS.map(([k,l])=>{const st=k==="none"?"":k==="photo"?(ph?`background-image:url(&quot;${ph}&quot;)`:""):`background-image:url(${BG_DIR}${k}-t.webp)`;
    return `<button type="button" class="bgt${k==="none"?" no":""}${k==="photo"&&!ph?" add":""}" data-act="bg" data-v="${k}" role="radio" aria-checked="${cur===k}"><span class="th" style="${st}">${k==="none"?icon("close"):k==="photo"&&!ph?icon("plus"):""}</span><span class="nm">${l}</span></button>`}).join("")}</div>`}
/* 8.7: motyw – ciemny czy jasny w tej chwili (ustawienie, system Androida albo przeglądarki) */
function themeDark(){if(S.theme==="dark")return true;if(S.theme==="light")return false;
  try{const A=window.AndroidApp;if(A&&A.isNight)return !!A.isNight()}catch(e){}
  try{return matchMedia("(prefers-color-scheme: dark)").matches}catch(e){return false}}
/* zmiana motywu „rozlewa się” kołem z miejsca stuknięcia (0,6 s); w trakcie nie da się zmienić motywu ponownie */
let THEME_BUSY=false,THEME_AGAIN=false,LASTPT=null;
addEventListener("pointerdown",e=>{LASTPT={x:e.clientX,y:e.clientY,t:Date.now()}},true);
addEventListener("click",e=>{if(e.clientX||e.clientY)LASTPT={x:e.clientX,y:e.clientY,t:Date.now()}},true);
function themeSwap(fn){
  if(THEME_BUSY){THEME_AGAIN=true;return}
  if(!document.startViewTransition||reduceMotion()||document.hidden){fn();return}
  const pt=LASTPT&&Date.now()-LASTPT.t<1500?LASTPT:{x:innerWidth/2,y:innerHeight/2},x=pt.x,y=pt.y,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  THEME_BUSY=true;document.documentElement.classList.add("thswap");
  const done=()=>{THEME_BUSY=false;document.documentElement.classList.remove("thswap");if(THEME_AGAIN){THEME_AGAIN=false;applyLook()}};
  let vt;try{vt=document.startViewTransition(fn)}catch(e){fn();done();return}
  vt.ready.then(()=>{/* 8.14: miękka krawędź (maska z rozmytym kołem), 0,9 s; start dokładnie spod palca */
    const F=.8,S=2*r/F+4,k=(sz)=>({maskSize:`${sz}px ${sz}px`,maskPosition:`${(x-sz/2).toFixed(1)}px ${(y-sz/2).toFixed(1)}px`});
    document.documentElement.animate([k(0),k(S*.07),k(S)],{duration:900,delay:34,fill:"both",easing:"cubic-bezier(.45,.05,.2,1)",pseudoElement:"::view-transition-new(root)"})}).catch(()=>{});
  vt.finished.then(done,done)}
function applyLook(){const dark=themeDark(),r=document.documentElement;
  if(applyLook._dark!=null&&applyLook._dark!==dark&&r.dataset.theme){applyLook._dark=dark;themeSwap(applyLook0);return}
  applyLook._dark=dark;applyLook0()}
function applyLook0(){
  const r=document.documentElement,A=window.AndroidApp;applyDevice();
  const dark=themeDark();applyLook._dark=dark;
  r.setAttribute("data-theme",dark?"dark":"light");
  r.style.setProperty("--ts",TEXT_SCALE[S.textSize]||1);
  r.classList.toggle("isdark",dark);
  /* paski systemowe w kolorze tła aplikacji */
  try{if(A&&A.setBars)A.setBars(dark?0xFF0F1218|0:0xFFF4F6F9|0,dark)}catch(e){}
  try{applyBg()}catch(e){}
  try{const hm=S.hz!=="60";if(window.AndroidHz&&applyLook._hz!==hm){applyLook._hz=hm;AndroidHz.set(hm)}}catch(e){}
}
const hzMax=()=>{try{return window.AndroidHz?AndroidHz.max():60}catch(e){return 60}};
try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(S.theme==="system")applyLook()})}catch(e){}
window.__sysNight=()=>applyLook();

applyLook();

/* ---------- Akcenty (data/akcenty.js: słowo → indeks akcentowanej samogłoski) ---------- */
let ACC=window.ROSYJSKI_AKCENTY||{};
/* 8.13: słownik akcentów (135 KB) wczytuje się po ekranie ładowania, nie przed startem */
const dataBase=()=>{const a=[...document.scripts].find(s=>/czeste\.js/.test(s.getAttribute("src")||""));return a?a.getAttribute("src").replace(/czeste\.js.*$/,""):"data/"};
function loadAcc(){if(window.ROSYJSKI_AKCENTY){ACC=window.ROSYJSKI_AKCENTY;return}if(loadAcc.on)return;loadAcc.on=1;
  const s=document.createElement("script");s.src=dataBase()+"akcenty.js";
  s.onload=()=>{ACC=window.ROSYJSKI_AKCENTY||{};if(!S.accents)return;
    /* ekran otwarty przed wczytaniem (start „tam, gdzie skończyłem”, powiadomienie) – odśwież, żeby pokazać akcenty */
    try{if(VIEW==="topic"&&T){const y=scrollY;topicView(T,curTab,y)}else if(VIEW==="daily"&&typeof DY!=="undefined"&&DY)dailySub(DY.sub||"")}catch(e){}};
  document.head.appendChild(s)}
const acc1=w=>{if(w.includes("\u0301"))return w;const i=ACC[w.toLowerCase()];return i==null||i>=w.length?w:w.slice(0,i+1)+"\u0301"+w.slice(i+1)};
/* słowa z łącznikiem: najpierw całość (по-мо́ему), potem części */
const accent=s=>S.accents?String(s).replace(/[А-Яа-яЁё\u0301]+(?:-[А-Яа-яЁё\u0301]+)*/g,w=>{if(w.includes("-")&&ACC[w.toLowerCase()]!=null)return acc1(w);return w.split("-").map(acc1).join("-")}):stripAcc(s);
const ruH=s=>esc(accent(s));
/* 8.63: akcentowana samogłoska w kolorze akcentu (Słowo dnia) */
const ruHs=s=>ruH(s).replace(/([аеёиоуыэюяАЕЁИОУЫЭЮЯ]\u0301)/g,'<span class="stv">$1</span>');

/* ---------- Wymowa: Android → syntezator telefonu przez most AndroidApp; iPad/przeglądarka → speechSynthesis ---------- */
const TTS_RATE={s:.7,n:.9,f:1.05};
/* 8.55: naturalny głos (Piper, lektor.js) – gdy pobrany i wybrany; gdy silnik nie ruszy, do końca sesji czyta syntezator telefonu */
const LK=()=>window.SlovoLektor;let LK_FAIL=false;
const lkOn=()=>S.voice==="piper"&&!LK_FAIL&&!!LK()&&LK().hasVoice(S.pvoice);
const lkLs=()=>.9/(TTS_RATE[S.ttsRate]||.9);
function lkSay(text,done,fallback){LK().say(text,{voice:S.pvoice,ls:lkLs(),fast:S.lkLong!=="whole"},done,e=>{if(e&&e.message==="stop")return;LK_FAIL=true;toast("Naturalny głos nie działa na tym urządzeniu. Czyta syntezator telefonu","alert");fallback()})}
/* rosyjski głos: najpierw zapisany w urządzeniu (działa bez internetu) */
/* 8.65: głos bez czekania – nagrania przygotowane w tle i zapisane na stałe w telefonie.
   Przy pierwszym uruchomieniu – całe słownictwo (raz), potem przy każdym starcie treści dnia i otwierane tematy (S.lkPrep „all” – zawsze wszystko);
   nagrania, których aplikacja już nie użyje (stare newsy, inny głos albo tempo), są usuwane. Długie teksty: tylko pierwsze zdanie (S.lkLong „whole” – całe) */
const lkO=()=>({voice:S.pvoice,ls:lkLs()});
const lkNorm=t=>stripAcc(firstAlt(String(t).replace(/\*\*/g,"").replace(/<[^>]+>/g,""))).replace(/\s+\/\s+/g,", ").replace(/\s+/g," ").trim();
const isRuStr=s=>{const cy=(s.match(/[А-Яа-яЁё]/g)||[]).length,la=(s.match(/[A-Za-ząćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g)||[]).length;return cy>=2&&la<=cy*.05};
function lkCollect(x,out,seen,whole,d){if(d>12||x==null)return;
  if(typeof x==="string"){if(x.length<2||x.length>4000)return;const n=lkNorm(x);if(!isRuStr(n)||seen.has(n))return;seen.add(n);out.push(n.length>160&&!whole?[n,1]:n);return}
  if(Array.isArray(x)){x.forEach(y=>lkCollect(y,out,seen,whole,d+1));return}
  if(typeof x==="object")for(const k in x)if(k!=="id"&&k!=="pl"&&k!=="src")lkCollect(x[k],out,seen,whole,d+1)}
const lkTop=()=>{try{const a=JSON.parse(localStorage.getItem("glos:top")||"[]");return Array.isArray(a)?a:[]}catch(e){return []}};
function lkItems(scope,whole){const out=[],seen=new Set,add=x=>lkCollect(x,out,seen,whole,0);
  try{const set=dailySet(),wd=set.cards.length?wordPick(set.cards,DAY()):null;if(wd)add(wd);add(set.cards)}catch(e){}
  try{add(store.get("odm",null))}catch(e){}
  try{const nt=ndToday();if(nt)add(nt.list.map(a=>a.text))}catch(e){}
  try{const sl=slToday();if(sl)add(sl.list.map(a=>a.text))}catch(e){}
  const top=scope==="topic"?lkTop():null;
  TOPICS.forEach(t=>{if(!top||top.includes(t.id))add(t)});
  if(scope!=="topic")["ROSYJSKI_DYKT","ROSYJSKI_GRAM","ROSYJSKI_ROZKAZ","ROSYJSKI_ZADANIA"].forEach(k=>add(window[k]));
  return out}
const lkAllDone=()=>localStorage.getItem("glos:all")==="1";
let LKP_ALL=false,LKP_T=0;
function lkPrepStart(){try{if(!lkOn())return;const L=LK();if(!L.prep)return;
  L.init().then(()=>{if(!lkOn())return;const o=lkO();
    L.purge(new Set(L.keysOf(lkItems("all",true),o).map(x=>x[0]))).catch(()=>{});
    LKP_ALL=S.lkPrep==="all"||!lkAllDone();
    L.prep(lkItems(LKP_ALL?"all":"topic",S.lkLong==="whole"),o,(n,all,end)=>{
      if(end&&LKP_ALL&&!L.stored().queue&&n>=all){try{localStorage.setItem("glos:all","1")}catch(e){}}
      const now=Date.now();if(end||now-LKP_T>700){LKP_T=now;const el=document.getElementById("lkst");if(el)el.innerHTML=lkStatus()}})})}catch(e){}}
/* otwarty temat – jego nagrania najpierw */
function lkTopic(t){try{if(!t||!t.id)return;const a=lkTop().filter(x=>x!==t.id);a.unshift(t.id);localStorage.setItem("glos:top",JSON.stringify(a.slice(0,12)));
  if(lkOn()&&LK().prep){const out=[];lkCollect(t,out,new Set,S.lkLong==="whole",0);LK().prep(out,lkO(),null,{front:true})}}catch(e){}}
function lkStatus(){const st=LK().stored(),mb=st.bytes/1048576;
  return `Gotowe nagrania: ${st.n}${st.n?` (ok. ${mb<1?"<1":Math.round(mb)} MB)`:""}${st.queue?` · nagrywam ${st.done} z ${st.all}`:st.run?"":(lkAllDone()?" · wszystko gotowe":"")}`}
function ruVoice(ss){const v=(ss||window.speechSynthesis).getVoices().filter(x=>/^ru/i.test(x.lang));return v.find(x=>x.localService)||v[0]}
function ttsOfflineNote(){if(lkOn()){const v=LK().VOICES.find(x=>x[0]===S.pvoice);return `✓ Naturalny głos „${esc(v?v[1]:S.pvoice)}” – działa bez internetu.`}try{const A=window.AndroidApp;
    if(A){const v=A.voiceOffline?A.voiceOffline():-1;
      if(v===1)return "✓ Rosyjski głos jest w telefonie, czytanie działa bez internetu.";
      if(v===0)return "Głos potrzebuje internetu. Offline: Ustawienia telefonu → Zamiana tekstu na mowę → Google → Zainstaluj dane głosowe → rosyjski.";
      return "Działa bez internetu, jeśli w telefonie jest pobrany rosyjski głos syntezatora mowy."}
    if(!window.speechSynthesis)return "Wymowa nie jest dostępna w tej przeglądarce.";
    const vs=speechSynthesis.getVoices().filter(x=>/^ru/i.test(x.lang));if(!vs.length)return "Nie widzę rosyjskiego głosu w tym urządzeniu – dodaj go w ustawieniach systemu (Dostępność → Mowa).";
    const l=vs.find(x=>x.localService);return l?`✓ Głos „${esc(l.name)}” jest w urządzeniu – czytanie działa bez internetu.`:"Rosyjski głos w tej przeglądarce korzysta z internetu."}catch(e){return ""}}
function ttsAvailable(){return !!(window.AndroidApp||window.speechSynthesis)||lkOn()}
function speak(text){stopAudio();
  text=stripAcc(firstAlt(String(text))).replace(/\s+\/\s+/g,", ");
  if(lkOn()){lkSay(text,null,()=>speakSys(text));return}speakSys(text)}
function speakSys(text){
  const rate=TTS_RATE[S.ttsRate]||.9;
  try{
    if(window.AndroidApp){let st=AndroidApp.ttsStatus();if(st===2&&AndroidApp.recheck)st=AndroidApp.recheck();
      if(st===1){AndroidApp.speak(text,rate);return}
      if(st===0){toast("Syntezator mowy się uruchamia. Spróbuj za chwilę","info");return}
      if(st===2){openVoiceHelp();return}
      toast("Syntezator mowy nie działa w tym telefonie","alert");return}
    if(window.speechSynthesis){const ss=window.speechSynthesis,v=ruVoice(ss);
      if(!v&&ss.getVoices().length){openVoiceHelp();return}
      ss.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="ru-RU";if(v)u.voice=v;u.rate=rate;ss.speak(u);return}
  }catch(e){}
  toast("Wymowa nie jest dostępna na tym urządzeniu","alert");
}
function openVoiceHelp(){
  const o=sheet(`<div class="alert-ic">${icon("speaker")}</div><h2>Brak rosyjskiego głosu</h2>
    <p>Telefon nie ma pobranego rosyjskiego głosu. Otwórz ustawienia syntezatora mowy, wybierz <b>Język → Русский</b> i pobierz głos. Działa potem bez internetu.</p>
    <div class="acts"><button type="button" class="btn" data-close>Zamknij</button>${window.AndroidApp?`<button type="button" class="btn primary" id="vinst">Otwórz ustawienia</button>`:""}</div>`,"Brak rosyjskiego głosu",true);
  const b=o.querySelector("#vinst");if(b)b.onclick=()=>{try{AndroidApp.installVoice()}catch(e){}closeLocal()};
}
const sayBtn=(text,cls)=>ttsAvailable()?`<button type="button" class="say${cls?" "+cls:""}" data-say="${esc(text)}" aria-label="Wymowa: ${esc(stripAcc(firstAlt(text)))}">${icon("speaker")}</button>`:"";
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-say]");if(!b)return;e.stopPropagation();e.preventDefault();ttsTap(b.dataset.say,b.dataset.say,b);buzz(5)},true);
/* 6.15: każdy przycisk czytania – 1× start, 2× pauza (wznawia od bieżącego zdania), 3× szybko – stop i od początku */
let TTSC=null;
function ttsMark(){document.querySelectorAll(".ttson,.ttspause").forEach(x=>x.classList.remove("ttson","ttspause"));if(TTSC&&TTSC.btn&&TTSC.btn.isConnected)TTSC.btn.classList.add(TTSC.on?"ttson":TTSC.started?"ttspause":"x")}
function ttsReset(){if(TTSC){TTSC.on=false;TTSC.started=false;TTSC.tok++;TTSC.i=0}stopSpeak();ttsMark()}
function ttsTap(key,text,btn){const now=Date.now();
  if(!TTSC||TTSC.key!==key){if(TTSC){TTSC.on=false;TTSC.tok++;stopSpeak()}
    TTSC={key,i:0,on:false,started:false,tok:0,taps:[],btn:btn||null,sents:String(text).split(/(?<=[.!?…])\s+/).filter(Boolean)}}
  const C=TTSC;if(btn)C.btn=btn;C.taps=C.taps.filter(t=>now-t<800);C.taps.push(now);
  if(C.taps.length>=3){C.taps=[];ttsReset();toast("Od początku","info");return}
  if(C.on){C.on=false;C.tok++;stopSpeak();ttsMark();return}
  C.on=true;C.started=true;const tok=++C.tok;
  const next=()=>{if(tok!==C.tok||!C.on)return;if(C.i>=C.sents.length){C.on=false;C.started=false;C.i=0;ttsMark();return}
    sayRaw(C.sents[C.i],()=>{if(tok!==C.tok||!C.on)return;C.i++;next()})};
  ttsMark();next()}
addEventListener("hashchange",()=>{if(TTSC&&TTSC.on)ttsReset()});

/* ---------- Ikony (proste, z podpisem obok – bez „hamburgera” i ukrytych znaczeń) ---------- */
const I={
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  spark:'<path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z"/><path d="M18 15l.8 2.2 2.2.8-2.2.8L18 21l-.8-2.2-2.2-.8 2.2-.8z"/>',
  chat:'<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17H10l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z"/>',
  image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17.5l5-4.5 4 3.5 2.5-2 5 4"/>',
  /* ikony w stylu SF Symbols (iOS): zaokrąglone końce, linia 1,8, proste kształty */
  back:'<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  cloudoff:'<path d="M7.5 18.5h9.8a3.7 3.7 0 0 0 .9-7.3A5.6 5.6 0 0 0 8.4 8"/><path d="M5.8 10.3A4.2 4.2 0 0 0 7.5 18.5"/><path d="M4 4l16 16"/>',
  home:'<path d="M4 11.2L12 4.5l8 6.7"/><path d="M6.5 9.5V19a1 1 0 0 0 1 1H10v-5.2h4V20h2.5a1 1 0 0 0 1-1V9.5"/>',
  chev:'<path d="M9.5 5.5L16 12l-6.5 6.5"/>',
  up:'<path d="M5.5 14.5L12 8l6.5 6.5"/>',down:'<path d="M5.5 9.5L12 16l6.5-6.5"/>',
  left:'<path d="M19 12H5.5M11 5.5L4.5 12l6.5 6.5"/>',
  right:'<path d="M5 12h13.5M13 5.5l6.5 6.5-6.5 6.5"/>',
  close:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  check:'<path d="M5 12.8l4.4 4.4L19 7.4"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  more:'<circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  expand:'<path d="M14 4.5h5.5V10M19.5 4.5l-6 6M10 19.5H4.5V14M4.5 19.5l6-6"/>',
  shuffle:'<path d="M3.5 7.5h3c2.2 0 3.4 1.2 4.6 3.3l1.8 3.4c1.2 2.1 2.4 3.3 4.6 3.3h3"/><path d="M3.5 16.5h3c1.3 0 2.2-.4 3-1.2M14 8.7c.8-.8 1.7-1.2 3-1.2h3.5"/><path d="M17.5 4.5l3 3-3 3M17.5 14.5l3 3-3 3"/>',
  gear:'<path d="M10.3 3.6a1.8 1.8 0 0 1 3.4 0l.3.9a1.8 1.8 0 0 0 2.5 1l.8-.4a1.8 1.8 0 0 1 2.4 2.4l-.4.8a1.8 1.8 0 0 0 1 2.5l.9.3a1.8 1.8 0 0 1 0 3.4l-.9.3a1.8 1.8 0 0 0-1 2.5l.4.8a1.8 1.8 0 0 1-2.4 2.4l-.8-.4a1.8 1.8 0 0 0-2.5 1l-.3.9a1.8 1.8 0 0 1-3.4 0l-.3-.9a1.8 1.8 0 0 0-2.5-1l-.8.4a1.8 1.8 0 0 1-2.4-2.4l.4-.8a1.8 1.8 0 0 0-1-2.5l-.9-.3a1.8 1.8 0 0 1 0-3.4l.9-.3a1.8 1.8 0 0 0 1-2.5l-.4-.8a1.8 1.8 0 0 1 2.4-2.4l.8.4a1.8 1.8 0 0 0 2.5-1z"/><circle cx="12" cy="12" r="3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r="1.1" fill="currentColor" stroke="none"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.7.4-1.2.9-1.2 1.8v.3"/><circle cx="12" cy="16.9" r="1.1" fill="currentColor" stroke="none"/>',
  alert:'<path d="M10.3 4.5a2 2 0 0 1 3.4 0l7.2 12.6a2 2 0 0 1-1.7 3H4.8a2 2 0 0 1-1.7-3z"/><path d="M12 9.5v4"/><circle cx="12" cy="16.6" r="1.1" fill="currentColor" stroke="none"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.4 15.4l4.6 4.6"/>',
  words:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.8" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.8" cy="17.5" r="1.3" fill="currentColor" stroke="none"/>',
  list:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.8" cy="6.5" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.8" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="4.8" cy="17.5" r="1.3" fill="currentColor" stroke="none"/>',
  text:'<path d="M6.5 3.5h7.3l4.7 4.7v10.8a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5.5 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M13.5 3.7V8.5h4.8M9 12.5h6M9 16h6"/>',
  book:'<path d="M12 6.5C10 5 7.5 4.5 4 4.8v13.4c3.5-.3 6 .2 8 1.8 2-1.6 4.5-2.1 8-1.8V4.8c-3.5-.3-6 .2-8 1.7z"/><path d="M12 6.5V20"/>',
  verb:'<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M3.5 9.5h17M10 9.5v10"/>',
  ex:'<path d="M14.8 5.2l4 4L9 19H5v-4z"/><path d="M12.8 7.2l4 4"/>',
  pen:'<path d="M14.8 5.2l4 4L9 19H5v-4z"/><path d="M12.8 7.2l4 4"/>',
  sheet:'<path d="M13 3.5H6.5a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9z"/><path d="M13 3.5V9h5.5"/><path d="M8.5 17.5l1-3 4.6-4.6 2 2-4.6 4.6z"/>',
  cards:'<rect x="7.5" y="3.5" width="12" height="15" rx="2.5"/><path d="M4.5 7.5v10a3 3 0 0 0 3 3h8"/>',
  tap:'<path d="M9.5 11.5V5.8a1.5 1.5 0 0 1 3 0v5.2M12.5 10.5V9.3a1.5 1.5 0 0 1 3 0v1.7M15.5 10.8a1.5 1.5 0 0 1 3 0v3.7a6 6 0 0 1-6 6h-.8a5.5 5.5 0 0 1-4.3-2.1L4.8 15a1.5 1.5 0 0 1 2.3-1.9l2.4 2.4"/>',
  undo:'<path d="M8.5 13.5L4 9l4.5-4.5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  marker:'<path d="M9 11l-5 5v4h4l5-5"/><path d="M9 11l6.5-6.5a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3L13 15"/><path d="M9 11l4 4"/>',
  redo:'<path d="M15.5 13.5L20 9l-4.5-4.5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  eraser:'<path d="M7 21l-4.3-4.3a2.4 2.4 0 0 1 0-3.4l9.6-9.6a2.4 2.4 0 0 1 3.4 0l5.6 5.6a2.4 2.4 0 0 1 0 3.4L13 21"/><path d="M22 21H7"/><path d="M5 11l9 9"/>',
  reset:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/>',
  back5:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9"/><path d="M10.5 10h3l-.3 2.5h.6a1.6 1.6 0 1 1-1.6 2"/>',
  sliders:'<path d="M4 7.5h9M17.5 7.5H20M4 16.5h2.5M11 16.5h9"/><circle cx="15.2" cy="7.5" r="2.2"/><circle cx="8.8" cy="16.5" r="2.2"/>',
  keyboard:'<rect x="2.5" y="5.5" width="19" height="13" rx="3"/><path d="M8 15h8"/><g fill="currentColor" stroke="none"><circle cx="6.5" cy="9.5" r="1"/><circle cx="10" cy="9.5" r="1"/><circle cx="13.5" cy="9.5" r="1"/><circle cx="17" cy="9.5" r="1"/><circle cx="6.5" cy="12.3" r="1"/><circle cx="17" cy="12.3" r="1"/></g>',
  play:'<path d="M8 5.8v12.4a1 1 0 0 0 1.5.9l9.8-6.2a1 1 0 0 0 0-1.8L9.5 4.9A1 1 0 0 0 8 5.8z" fill="currentColor"/>',
  pause:'<rect x="6.5" y="5" width="3.5" height="14" rx="1.2" fill="currentColor" stroke="none"/><rect x="14" y="5" width="3.5" height="14" rx="1.2" fill="currentColor" stroke="none"/>',
  skip:'<path d="M6 6.2v11.6a.9.9 0 0 0 1.4.8l8.6-5.8a1 1 0 0 0 0-1.6L7.4 5.4a.9.9 0 0 0-1.4.8z"/><path d="M18.5 5.5v13"/>',
  speaker:'<path d="M4 9.3h3.3L11.6 5.6a.6.6 0 0 1 1 .5v11.8a.6.6 0 0 1-1 .5l-4.3-3.7H4a.5.5 0 0 1-.5-.5V9.8a.5.5 0 0 1 .5-.5z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>',
  sound:'<path d="M4 9.3h3.3L11.6 5.6a.6.6 0 0 1 1 .5v11.8a.6.6 0 0 1-1 .5l-4.3-3.7H4a.5.5 0 0 1-.5-.5V9.8a.5.5 0 0 1 .5-.5z" fill="currentColor" stroke="none"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a8 8 0 0 1 0 11"/>',
  trash:'<path d="M4.5 6.5h15M9.5 6.5V5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 5v1.5"/><path d="M6.5 6.5l.9 12.1a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.9-12.1M10 10.5v6M14 10.5v6"/>',
  share:'<path d="M12 14.5V3.5M8.3 7.2L12 3.5l3.7 3.7"/><path d="M8.5 10H7a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-1.5"/>',
  download:'<path d="M12 3.5v11M8.3 10.8L12 14.5l3.7-3.7"/><path d="M8.5 10H7a2 2 0 0 0-2 2v6.5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-1.5"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><g fill="currentColor" stroke="none"><circle cx="8" cy="13.8" r="1"/><circle cx="12" cy="13.8" r="1"/><circle cx="16" cy="13.8" r="1"/><circle cx="8" cy="17" r="1"/><circle cx="12" cy="17" r="1"/></g>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  headphones:'<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><rect x="3.5" y="13.5" width="4.5" height="7" rx="2"/><rect x="16" y="13.5" width="4.5" height="7" rx="2"/>',
  folder:'<path d="M3.5 7a2 2 0 0 1 2-2h3.7a2 2 0 0 1 1.4.6L12 7h6.5a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 10h17"/>',
  grad:'<path d="M2.5 9.3L12 4.8l9.5 4.5-9.5 4.5z"/><path d="M6.5 11.3v4.4c3.3 2.4 7.7 2.4 11 0v-4.4M21.5 9.3v5.2"/>',
  moon:'<path d="M19.5 14.6A7.8 7.8 0 0 1 9.4 4.5a7.8 7.8 0 1 0 10.1 10.1z"/>',
  vib:'<rect x="8" y="3.5" width="8" height="17" rx="2.2"/><path d="M4.5 8.5v7M19.5 8.5v7"/>',
  palette:'<path d="M12 3.5a8.5 8.5 0 0 0 0 17c1 0 1.6-.7 1.6-1.5 0-1-.8-1.3-.8-2.3 0-.9.7-1.5 1.6-1.5h2.2a3.9 3.9 0 0 0 3.9-3.9C20.5 7 16.7 3.5 12 3.5z"/><g fill="currentColor" stroke="none"><circle cx="7.7" cy="11" r="1.2"/><circle cx="10.2" cy="7.4" r="1.2"/><circle cx="14.6" cy="7.6" r="1.2"/></g>',
  textsize:'<path d="M3.5 18L8.3 6h1.4L14.5 18M5.4 14h7.2"/><path d="M15.5 18l2.7-7h1.1l2.7 7M16.3 16h4.9"/>',
  grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2.2H4.4z"/><path d="M9.8 20.6a2.3 2.3 0 0 0 4.4 0"/>',
  save:'<path d="M5 3.5h11.2L20.5 7.8V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z"/><path d="M7.5 3.5v5h8v-5M7 20.5v-6.5h10v6.5"/>',
  star:'<path d="M12 3.8l2.5 5.1 5.6.8-4 3.9 1 5.6L12 16.6l-5.1 2.6 1-5.6-4-3.9 5.6-.8z"/>',

};
const icon=(n,cls)=>`<svg class="ic${cls?" "+cls:""}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;

/* ---------- Dane ---------- */
function deckOf(t){
  const d=[];
  const inList=new Set();/* t.wordsDeck: dodatkowa talia ze wszystkich słówek z listy (bez powtórzeń) */
  (t.words||[]).forEach(s=>s.groups.forEach(g=>g.items.forEach(([r,p])=>{const c={src:s.fl||s.h,sec:s.h,tag:g.t,ru:r,pl:p};
    if(t.wordsDeck&&!s.nl&&!inList.has(r.toLowerCase())){inList.add(r.toLowerCase());c.grp=t.wordsDeck}d.push(c)})));
  (t.texts||[]).forEach(x=>(x.words||[]).forEach(([r,p])=>d.push({src:"Teksty",tag:"Tekst: "+x.t,ru:r,pl:p})));
  (t.trans||[]).forEach(([p,r])=>d.push({src:"Zdania",tag:"Zdanie do tłumaczenia",ru:firstAlt(r[0]),pl:p}));
  store.get("my:"+t.id,[]).forEach(x=>{if(Array.isArray(x)&&x[0])d.push({src:"Moje",tag:"Moje słówka",ru:String(x[0]),pl:String(x[1]||"")})});
  d.forEach(c=>c.id=c.src+"|"+stripAcc(c.ru));
  return d;
}
const ckey=c=>stripAcc(c.ru).toLowerCase().replace(/\s+/g," ").trim();
/* talia bez powtórzeń: to samo rosyjskie słowo z kilku działów to jedna karta (pierwsze wystąpienie) */
function uniqCards(list){const seen=new Set();return list.filter(c=>{const k=ckey(c);if(seen.has(k))return false;seen.add(k);return true})}
/* ---------- Powtórki z odstępami (Leitner): „Umiem” → karta wraca po 1, 3, 7, 14, 30, 60 dniach; osobno PL→RU i RU→PL ---------- */
const IV=[0,1,3,7,14,30,60];
/* 6.12: nowy dzień zaczyna się o północy (wcześniej o 4:00) */
const DAY=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
function loadSrs(t){
  let s=store.get("srs:"+t.id,null);
  if(!s||!s.pl||!s.ru||typeof s.pl!=="object"||typeof s.ru!=="object"){
    /* migracja z wersji 2.x: dotychczasowe „Umiem” trafia do obu kierunków z powtórką od jutra */
    s={pl:{},ru:{}};const d=DAY()+1;store.get("known:"+t.id,[]).forEach(id=>{if(typeof id==="string"){s.pl[id]=[1,d];s.ru[id]=[1,d]}});
    store.set("srs:"+t.id,s)}
  let u=store.get("unk2:"+t.id,null);
  if(!u||!Array.isArray(u.pl)||!Array.isArray(u.ru)){const o=store.get("unk:"+t.id,[]).filter(x=>typeof x==="string");u={pl:o.slice(),ru:o.slice()};store.set("unk2:"+t.id,u)}
  return {s,u};
}
const exKey=t=>"ex:"+t.id;

/* ---------- Komunikat (snackbar na dole): nie przerywa; czas zależy od długości tekstu (2,5–6 s) ---------- */
let toastTimer=null;
function toast(msg,kind){
  const el=$("#toast");if(!el)return;
  el.className=kind==="alert"?"warn":"";
  el.innerHTML=icon(kind==="alert"?"alert":kind==="info"?"info":"check")+"<span>"+esc(msg)+"</span>";
  el.classList.add("show");clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{el.classList.remove("show");setTimeout(()=>{if(!el.classList.contains("show"))el.textContent=""},390)},Math.min(6000,Math.max(2500,String(msg).length*70)));
}
function toastUndo(msg,undo){const el=$("#toast");if(!el)return;el.className="undo";
  el.innerHTML=icon("check")+"<span>"+esc(msg)+`</span><button type="button" class="tundo">${icon("undo")}<span>Cofnij</span></button>`;
  el.querySelector(".tundo").onclick=()=>{clearTimeout(toastTimer);el.classList.remove("show");el.className="";undo();buzz(6)};
  el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.classList.remove("show");setTimeout(()=>{if(!el.classList.contains("show")){el.textContent="";el.className=""}},390)},6000)}
const buzz=ms=>{if(S.haptics===false)return;try{const h=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.haptic;if(h)h.postMessage(ms);else if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}};

/* ---------- Stan nawigacji ---------- */
let VIEW="home",DEPTH=0,curTab=null,scrollTimer=null;
function enterClass(depth){const c=depth>DEPTH?"enter-fwd":depth<DEPTH?"enter-back":"enter-fade";DEPTH=depth;return c}
let PENDING_TAB=null;
function saveLast(){store.set("last",VIEW==="topic"&&T?{t:T.id,tab:curTab,y:Math.round(scrollY)}:VIEW==="typing"?{t:null,v:"pisanie"}:{t:null});if(VIEW==="topic"&&T&&curTab){store.set("recent",{t:T.id,tab:curTab});if(store.get("recent:hide",0))store.set("recent:hide",0)}}
addEventListener("scroll",()=>{if(VIEW!=="topic")return;const tt=$("#totop");if(tt)tt.hidden=!(curTab==="slowka"&&scrollY>1200);clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>{saveLast();if(curTab==="teksty"&&T&&!$(".ovl:not(.closing)"))store.set("ty:"+T.id,Math.round(scrollY))},250)},{passive:true});
function goBack(){history.length>1?history.back():(location.hash="")}

/* ======================================================================
   EKRAN TEMATÓW – tylko tematy (postęp/numery do włączenia w Ustawieniach)
   ====================================================================== */
const GROUPS=["Studia eurazjatyckie","Rosjoznawstwo","Gramatyka"];
const VERSION="10.9";
function greeting(){const h=new Date().getHours();return h>=5&&h<18?"Добрый день":"Добрый вечер"}
/* ---------- Menu główne: kółka na orbicie ----------
   poziom 0: „Начать”; 1: Studia / Nauka / Moje pliki (#o); 2: sekcja (#o/S, #o/N); 3: tematy kierunku (#o/<nr>); 4: podgrupa (#o/<nr>/<nr>). */
let OL=null,SPLASH_UNTIL=0; /* aktualny poziom {lv,g} */
const gOf=t=>t.group||"Tematy";
/* podgrupy w kierunku (np. Gramatyka → Imiesłowy) w kolejności pierwszego tematu */
const subsOf=g=>[...new Set(TOPICS.filter(t=>gOf(t)===g&&t.sub).map(t=>t.sub))];
/* historia jak przy wejściu z kółek: start → kierunki → kierunek → (podgrupa) → temat */
const secOfGroup=g=>g==="Gramatyka"?"N":"S";
function chainTo(t){const g=groupNames().indexOf(gOf(t));history.replaceState(null,"","#");hpush("o");OBACK[1]=true;
  if(gOf(t)==="Gramatyka"){hpush("o/N");hpush("gr");const s=t.sub?subsOf("Gramatyka").indexOf(t.sub):-1;if(s>=0)hpush("gr/"+s);return}
  if(g>=0){hpush("o/"+secOfGroup(gOf(t)));OBACK[2]=true;hpush("o/"+g);OBACK[3]=true;const s=t.sub?subsOf(gOf(t)).indexOf(t.sub):-1;if(s>=0){hpush("o/"+g+"/"+s);OBACK[4]=true}}}
const groupNames=()=>[...new Set([...GROUPS.filter(g=>TOPICS.some(t=>t.group===g)),...TOPICS.map(gOf)])];
function home(lv,gi,si){
  lv=lv||0;
  if(VIEW!=="home"||!$("#stage")){
    closeOverlays(true);VIEW="home";T=null;saveLast();
    const anim=enterClass(0);
    document.title="Slovo";document.body.classList.add("nonav");
    const gear=`<button class="gearbtn" id="gear" aria-label="Ustawienia">${icon("gear")}<span>Ustawienia</span></button>`,sk=streak6();
    /* 8.3: przycisk zadań dnia – pierścień postępu wokół płomienia, licznik i seria */
    const pill=S.showStreak===false?"<span></span>":(()=>{let dt={items:[],n:0,all:false};try{dt=dayTasks()}catch(e){}const n=dt.items.length,d=dt.n,all=n&&dt.all,p=n?Math.round(d/n*100):0;
      return `<button type="button" class="streakpill taskpill${all?" done":""}${sk.n?"":" cold"}" id="spill" aria-label="${all?"Dzień zaliczony":"Zadania dnia"}: ${d} z ${n}, seria ${sk.n} ${plural(sk.n,"dzień","dni","dni")}. Otwórz Na dziś">
        <span class="tring" style="--p:${p}"><span class="fl">${icon("flame")}</span></span><span class="tt"><b>${all?"Dzień zaliczony":"Zadania dnia"}</b><small>${d} z ${n} · seria ${sk.n} ${plural(sk.n,"dzień","dni","dni")}</small></span>${icon("chev","tch")}</button>`})();
    $("#app").innerHTML=`<div class="screen home3 ${anim}"><header class="h3head">${pill}${gear}</header>
      <main class="h3main"><div class="stage" id="stage"></div><div class="h3below" id="h3below"></div></main>
      <footer class="h3foot"><div class="h3ver"><span>Wersja ${VERSION}</span><span>Made by Tony Cash</span>${location.protocol==="https:"?`<span><a href="polityka-prywatnosci.html">Prywatność</a> · <a href="warunki.html">Warunki</a></span>`:""}</div></footer>
    </div>`;
    $("#gear").onclick=()=>{location.hash="ustawienia"};
    const sp=$("#spill");if(sp)sp.onclick=()=>{buzz(8);hpush("nadzis");route()};
    OL=null;
  }
  orbit(lv,gi,si);
  scrollTo(0,0);
}
function stageSize(){const cap=DEV==="desktop"?620:DEV==="tablet"?640:560,top=DEV==="phone"?220:300;return Math.max(260,Math.min(innerWidth-20,innerHeight-top,cap))}
/* ---------- dopasowanie napisów w kółku ----------
   Tytuł (b) i podpisy (small, em) zmniejszają się proporcjonalnie, aż wszystkie prostokąty wierszy tekstu zmieszczą się w kole
   (z marginesem). Liczone w układzie samego kółka, więc animacja wejścia (scale) nie przeszkadza. */
function fitOrb(el,d){
  const bb=el.querySelector("b"),subs=[...el.querySelectorAll("small,em")],ts=TEXT_SCALE[S.textSize]||1;
  const isStart=el.matches(".c-start"),isTopic=el.matches(".b-topic"),isCenter=el.classList.contains("center");
  const words=bb?bb.textContent.split(/[\s\u00ad]+/).filter(Boolean):[];
  /* rozmiar wyjściowy: proporcjonalny do kółka i do „Rozmiaru tekstu” */
  let bBase=d*(isStart?.17:isTopic?.13:isCenter?.12:.12)*ts,sBase=d*(isCenter?.08:.088)*ts;
  /* najdłuższe słowo tytułu nie może przekraczać ~74% średnicy */
  if(bb&&words.length){const cx=(fitOrb.cv||(fitOrb.cv=document.createElement("canvas"))).getContext("2d"),ff=getComputedStyle(bb).fontFamily;
    cx.font=`700 100px ${ff}`;const w=Math.max(...words.map(x=>cx.measureText(x).width))/100;if(w>0)bBase=Math.min(bBase,d*.74/w)}
  const minB=11,minS=10,R=d/2,margin=Math.max(2,d*.025);
  const fits=()=>{const r=el.getBoundingClientRect();if(!r.width)return true;const k=d/r.width;
    const rg=document.createRange();let ok=true;
    el.querySelectorAll("b,small:not([hidden]),em").forEach(n=>{if(!ok)return;rg.selectNodeContents(n);
      for(const q of rg.getClientRects()){if(!q.width)continue;
        const pts=[[q.left,q.top],[q.right,q.top],[q.left,q.bottom],[q.right,q.bottom]];
        for(const [x,y] of pts){const dx=(x-r.left)*k-R,dy=(y-r.top)*k-R;if(Math.hypot(dx,dy)>R-margin){ok=false;return}}}});
    return ok};
  const tryFit=()=>{let f=1;for(let i=0;i<16;i++){
      if(bb)bb.style.fontSize=Math.max(minB,bBase*f)+"px";
      subs.forEach(sm=>sm.style.fontSize=Math.max(minS,sBase*Math.max(f,.8))+"px");
      if(fits())return true;f*=.93}return false};
  subs.forEach(sm=>{sm.classList.remove("clamp");sm.hidden=false});
  /* 1) całość; 2) podpis najwyżej w 2 wierszach; 3) bez podpisu – zostaje sam tytuł */
  if(tryFit())return;
  subs.forEach(sm=>sm.classList.add("clamp"));if(tryFit())return;
  subs.filter(sm=>sm.tagName==="SMALL").forEach(sm=>sm.hidden=true);tryFit();
}
const gCol=g=>({"Rosjoznawstwo":"var(--c-studia)","Studia eurazjatyckie":"var(--c-eur)","Gramatyka":"var(--c-gram)"})[g]||"var(--c-studia)";
/* kolejność i widoczność kółek (Ustawienia → Menu i kółka) */
const MENU_DEF={order1:["sec:S","files","sec:N"],orderN:["gry","g:Gramatyka","daily"]};
const MENU_VIS={"sec:S":"showStudia","sec:N":"showNauka","files":"showFiles","typing":"showTyping","daily":"showDaily","g:Gramatyka":"showGram","gry":"showGry"};
function menuOrder(k,all){const def=MENU_DEF[k],cur=Array.isArray(S[k])?S[k].filter(x=>def.includes(x)):[];const o=[...cur,...def.filter(x=>!cur.includes(x))];
  if(all)return o;const v=o.filter(x=>S[MENU_VIS[x]]!==false);return v.length?v:o}
function orbit(lv,gi,si){{const aw=(lv||0)>0;["spill","gear"].forEach(id=>{const el=document.getElementById(id);if(el){el.classList.toggle("away",aw);el.tabIndex=aw?-1:0;el.setAttribute("aria-hidden",aw)}})}
  NAV_T=0;/* nowy poziom kółek: blokada podwójnego stuknięcia dotyczy tylko poprzedniego ekranu */
  const st=$("#stage");if(!st)return;
  const G=groupNames();
  if(lv===2&&gi!=="S"&&gi!=="N")lv=1;
  if(lv>=3&&!(gi>=0&&gi<G.length))lv=1;
  if(lv===4&&!(si>=0&&si<subsOf(G[gi]).length))lv=3;
  const prev=OL;OL={lv,gi,si};
  const here=lv===0?"":lv===1?"o":lv<4?"o/"+gi:"o/"+gi+"/"+si;if(lv>0&&LAST_FWD===here)OBACK[lv]=true;LAST_FWD=null;
  const S0=stageSize();st.style.width=st.style.height=S0+"px";
  /* zawartość środka i orbity */
  let center,items;
  if(lv===0){center={html:`<b lang="ru">Начать</b><small>zacznij</small>`,cls:"c-start col",label:"Начать (zacznij) – otwórz menu"};items=[]}
  else if(lv===1){center={html:`${icon("back")}<b>Wstecz</b>`,cls:"c-back",label:"Wstecz"};
    const L1={"sec:S":{k:"sec:S",cls:"col",oc:"var(--c-studia)",html:`${icon("grad")}<b>Studia</b>`},"sec:N":{k:"sec:N",cls:"col",oc:"var(--c-nauka)",html:`${icon("pen")}<b>Nauka</b>`},"files":{k:"files",cls:"col",oc:"var(--c-pliki)",html:`${icon("folder")}<b>Moje pliki</b>`}};
    items=menuOrder("order1").filter(k=>L1[k]).map(k=>L1[k])}
  else if(lv===2){const nm=gi==="S"?"Studia":"Nauka";center={html:`${icon("back")}<b>Wstecz</b><small>${nm}</small>`,cls:"c-back c-group"+(gi==="N"?" c-gram":""),label:"Wstecz – "+nm};
    const grp=(g,i)=>({k:"g"+i,cls:"col",oc:gCol(g),html:`${g==="Gramatyka"?icon("book"):""}<b>${esc(g)}</b>`});
    items=gi==="S"?G.map((g,i)=>[g,i]).filter(([g])=>secOfGroup(g)==="S").map(([g,i])=>grp(g,i))
      :(()=>{const N={typing:{k:"typing",cls:"col",oc:"var(--c-pis)",html:`${icon("keyboard")}<b>Pisanie cyrylicą</b>`},gry:{k:"gry",cls:"col",oc:"#AC8E68",html:`${icon("play")}<b>Gry</b><small>${GRY.length} ${plural(GRY.length,"gra","gry","gier")}</small>`},daily:{k:"daily",cls:"col",oc:"var(--c-dzis)",html:`${icon("calendar")}<b>Na dziś</b>`}};
        G.forEach((g,i)=>{if(secOfGroup(g)==="N")N["g:"+g]=grp(g,i)});
        return menuOrder("orderN").filter(k=>N[k]).map(k=>N[k])})()}
  else{const g=G[gi],subs=subsOf(g),sb=lv===4?subs[si]:null;
    center=lv===4?{html:`${icon("back")}<b>Wstecz</b><small>${esc(sb)}</small>`,cls:"c-back c-group"+(g==="Gramatyka"?" c-gram":""),label:"Wstecz – "+g}:{html:`${icon("back")}<b>Wstecz</b><small>${esc(g)}</small>`,cls:"c-back c-group"+(g==="Gramatyka"?" c-gram":""),label:"Wstecz – "+(secOfGroup(g)==="N"?"Nauka":"Studia")};
    const seen=new Set;
    items=TOPICS.filter(t=>gOf(t)===g&&(lv===4?t.sub===sb:true)).filter(t=>{if(lv===4||!t.sub)return true;if(seen.has(t.sub))return false;seen.add(t.sub);return true}).map((t,i)=>{
      if(lv===3&&t.sub){const k=subs.indexOf(t.sub);
        return {k:"s"+gi+"/"+k,cls:"col",oc:gCol(g),html:`<b>${esc(t.sub)}</b>`}}
      const au=(t.texts||[]).some(x=>x.audio);
      return {k:"t:"+t.id,cls:"b-topic",oc:gCol(g),html:`<b lang="ru">${esc(t.ru)}</b><small>${esc(t.pl)}${au?" · nagrania":""}</small>`}})}
  const n=items.length;
  /* rozmiary: środek i satelity tak duże, jak pozwala koło – satelity nie nachodzą na siebie ani na środek */
  const c=Math.round(S0*(lv===0?.42:.18));
  const gap=6,bChord=n>1?((S0-4)*Math.sin(Math.PI/n)-gap)/(1+Math.sin(Math.PI/n)):S0*.4,bRad=S0/2-c/2-gap-2;
  const b=Math.round(Math.max(56,Math.min(bChord,bRad,S0*(n<=2?.42:.36))));
  const R=Math.max(S0/2-b/2-2,c/2+b/2+gap);
  st.style.setProperty("--c",c+"px");st.style.setProperty("--b",b+"px");
  const fwd=!prev||lv>prev.lv;
  st.className="stage lv"+lv+(fwd?" fwd":" back");
  st.innerHTML=`<button type="button" class="orb center ${center.cls}" id="ocenter" aria-label="${center.label}">${center.html}</button>`+
    items.map((it,i)=>{const a=(n===2?-Math.PI*.75:-Math.PI/2)+i*2*Math.PI/n,x=Math.round(Math.cos(a)*R),y=Math.round(Math.sin(a)*R);
      return `<button type="button" class="orb sat ${it.cls}" data-k="${esc(it.k)}" style="--x:${x}px;--y:${y}px;--i:${i}${it.oc?`;--oc:${it.oc}`:""}">${it.html}</button>`}).join("");
  /* dopasuj napisy: każdy wiersz tekstu musi leżeć wewnątrz koła (sprawdzane geometrycznie), czcionka maleje razem dla tytułu i podpisu */
  st.querySelectorAll(".orb").forEach(el=>fitOrb(el,el.classList.contains("center")?c:b));
  /* jednakowa wielkość napisów na wszystkich satelitach – wygląda spokojniej (mniejsza zawsze się mieści) */
  {const sats=[...st.querySelectorAll(".sat")],mn=sel=>Math.min(...sats.map(e=>e.querySelector(sel)).filter(Boolean).map(x=>parseFloat(x.style.fontSize)||99));
   const mb=mn("b"),ms=mn("small:not([hidden])");sats.forEach(e=>{const x=e.querySelector("b");if(x&&isFinite(mb))x.style.fontSize=mb+"px";e.querySelectorAll("small:not([hidden])").forEach(s=>{if(isFinite(ms))s.style.fontSize=ms+"px"})})}
  if(lv===3&&!n)st.insertAdjacentHTML("beforeend",`<p class="orb-empty">Brak tematów</p>`);
  /* „Kontynuuj” pod orbitą */
  const rec=store.get("recent",null),rt=lv===0&&rec&&!store.get("recent:hide",0)&&findTopic(rec.t),rtab=rt&&TABS.find(x=>x[0]===rec.tab);
  const dueL=[],st7={today:0,streak:0};
  /* pierścień postępu dnia wokół „Начать” */
  $("#h3below").innerHTML=(lv>=2?`<button type="button" class="homebtn" id="ohome" aria-label="Menu główne" title="Menu główne">${icon("home")}</button>`:"")+(rt?`<div class="reswrap"><button class="resume2" id="resume">${icon("right")}<span><small>Kontynuuj</small><b lang="ru">${esc(rt.ru)}</b>${rtab?` · ${rtab[1]}`:""}</span></button><button type="button" class="resx" id="resx" aria-label="Ukryj „Kontynuuj”">${icon("close")}</button></div>`:"")+
    (dueL.length?`<div class="duehome" role="group" aria-label="Powtórki na dziś"><small>${icon("calendar","icsm")} Powtórki na dziś</small><div>${dueL.map(([t,n])=>`<button type="button" class="duebtn" data-t="${esc(t.id)}"><b lang="ru">${esc(t.ru)}</b> <span>${n}</span></button>`).join("")}</div></div>`:"")+
    (lv===0&&syncOn()&&syncCfgOk()&&!window.AndroidSync&&!SY.tok?`<button type="button" class="resume2 syncchip" id="syncgo">${icon("share")}<span><small>Synchronizacja</small><b>Stuknij, żeby pobrać postęp</b></span></button>`:"")+
    (lv===0&&st7.today+st7.streak>0?`<p class="streak">${st7.today?`Dziś: ${st7.today} ${plural(st7.today,"karta","karty","kart")}`:"Dziś jeszcze bez powtórek"}${st7.streak>1?` · seria ${st7.streak} dni`:""}</p>`:"");
  const goTopic=(t,tab,full)=>{buzz(8);PENDING_TAB=tab;if(full)PENDING_FULL=true;
    /* historia jak przy wejściu z kółek: start → kierunki → kierunek → temat */
    chainFor(t);TOPIC_FROM=true;location.hash=t.id};
  if(rt)$("#resume").onclick=()=>goTopic(rt,rec.tab);
  const sg=$("#syncgo");if(sg)sg.onclick=async()=>{if(!await syncToken(true)){toast("Nie udało się zalogować","alert");return}sg.remove();toast("Synchronizuję…","info");const ok=await syncNow();toast(ok?"Zsynchronizowano":"Nie udało się zsynchronizować",ok?"":"alert")};
  if(rt)$("#resx").onclick=e=>{e.stopPropagation();buzz(6);store.set("recent:hide",1);const w=$(".reswrap");if(w){w.classList.add("bye");setTimeout(()=>w.remove(),reduceMotion()?0:260)}};
  if($("#ohome"))$("#ohome").onclick=()=>{if(navLocked())return;st.classList.add("busy","leaving");buzz(8);setTimeout(goHome,reduceMotion()?0:200)};
  $$(".duebtn").forEach(b=>b.onclick=()=>{const t=TOPICS.find(x=>x.id===b.dataset.t);if(t){store.set("fsrc:"+t.id,"all");goTopic(t,"fiszki",true)}});
  /* wejście kółek: najpierw środek, potem satelity po kolei */
  const wait=Math.max(0,SPLASH_UNTIL-Date.now());
  setTimeout(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>st.classList.add("on"))),wait);
  const leave=(el,go,checked)=>{if(!checked&&navLocked())return;st.classList.add("busy");buzz(8);el.classList.add("picked");st.classList.add("leaving");setTimeout(go,reduceMotion()?0:220)};
  const born=Date.now();
  $("#ocenter").onclick=()=>{
    if(navLocked())return;
    if(lv>0&&Date.now()-born<300)return;/* drugie szybkie stuknięcie nie cofa o kolejny poziom */
    if(lv===0)return leave($("#ocenter"),()=>{hpush("o");route()},true);
    st.classList.add("busy");buzz(8);const parent=lv===4?"o/"+gi:lv===3?"o/"+secOfGroup(G[gi]):lv===2?"o":"";
    const hs=history.state;if(hs&&hs.up===parent)history.back();else location.replace("#"+parent)
  };
  /* obracanie orbity palcem (z bezwładnością); krótkie stuknięcie dalej wybiera kółko */
  const sats=[...st.querySelectorAll(".sat")],base=sats.map((_,i)=>(n===2?-Math.PI*.75:-Math.PI/2)+i*2*Math.PI/n);
  let rot=0,vel=0,raf=0,drag=null,moved=false;
  let FREE=null,lp=null;
  const place=()=>sats.forEach((el,i)=>{const a=base[i]+rot;el.style.setProperty("--x",Math.round(Math.cos(a)*R)+"px");el.style.setProperty("--y",Math.round(Math.sin(a)*R)+"px")});
  const ang=e=>{const r=st.getBoundingClientRect();return Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2)};
  let spLt=0;const spin=now=>{const f=spLt?Math.min(3,(now-spLt)/16.667):1;spLt=now;vel*=Math.pow(.94,f);rot+=vel*f;place();if(Math.abs(vel)>.0015)raf=requestAnimationFrame(spin);else{spLt=0;st.classList.remove("dragging")}};
  if(n>1){
    st.onpointerdown=e=>{if(e.target.closest(".center")||FREE)return;cancelAnimationFrame(raf);spLt=0;drag={a:ang(e),x:e.clientX,y:e.clientY,t:performance.now()};moved=false;vel=0};
    st.onpointermove=e=>{if(!drag)return;
      if(!moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<16)return;
      if(!moved){moved=true;st.classList.add("dragging");try{st.setPointerCapture(e.pointerId)}catch(_){}}
      let d=ang(e)-drag.a;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;
      const now=performance.now();vel=d/Math.max(1,now-drag.t)*16;rot+=d;drag.a=ang(e);drag.t=now;place()};
    const up=()=>{if(!drag)return;drag=null;if(moved){if(Math.abs(vel)>.004){buzz(5);raf=requestAnimationFrame(spin)}else st.classList.remove("dragging")}};
    st.onpointerup=up;st.onpointercancel=up;
  }
  /* 7.24 – kółko do zabawy: przytrzymaj 0,35 s → odczepia się i maleje do połowy; puść → leci po prostej do środka
     i osiada pod tym kątem (pozostałe się rozsuwają); szybki rzut → wylatuje za ekran i po 0,85 s wyrasta na swoim miejscu */
  const RM=reduceMotion();
  const MEL=melFor(lv,gi),MVOL=lv?1:.45;
  /* 8.11: każde kółko i każdy przycisk na ekranie ma inną nutę – kółka pierwsze nuty skali, przyciski kolejne (dalej oktawę niżej) */
  const NOTE=i=>i<MEL.length?MEL[i]:MEL[i%MEL.length]/2;
  const posOf=el=>({x:parseFloat(el.style.getPropertyValue("--x"))||0,y:parseFloat(el.style.getPropertyValue("--y"))||0});
  const setPos=(el,x,y)=>{el.style.setProperty("--x",x.toFixed(1)+"px");el.style.setProperty("--y",y.toFixed(1)+"px")};
  const stC=()=>{const r=st.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
  const norm=a=>{a%=2*Math.PI;if(a<=-Math.PI)a+=2*Math.PI;if(a>Math.PI)a-=2*Math.PI;return a};
  const easeOut=t=>1-Math.pow(1-t,3),easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  const finish=el=>{el.classList.add("snap");el.classList.remove("free","flying","regrow","docking");["transition","scale","opacity","rotate"].forEach(p=>el.style.removeProperty(p));
    sats.forEach(x=>{x.classList.add("snap");x.style.removeProperty("rotate")});void el.offsetWidth;st.classList.remove("freeing");void el.offsetWidth;sats.forEach(x=>x.classList.remove("snap"));FREE=null;PH=null};
  /* odpychanie: pozostałe kółka uciekają po okręgu (zostają przyczepione), popychają się nawzajem i wracają na sprężynce */
  let PH=null;
  /* 8.22: obrót kulek – trzymana kręci się tak, jak kręcisz palcem (szybciej = szybciej), po puszczeniu i przy zderzeniach obraca się dalej i powoli zwalnia */
  const WMAX=1.5,nd=a=>((a%360)+540)%360-180;
  const spinHold=(f,vx,vy,dt)=>{if(!dt)return;const sp=Math.hypot(vx,vy);f.w=f.w||0;f.spin=f.spin||0;
    if(sp>.03){const h=Math.atan2(vy,vx);if(f.hd!=null){const d=norm(h-f.hd);if(Math.abs(d)<1.4){
        /* 8.23: wolny ruch = bardzo wolny obrót, szybszy ruch = wyraźnie szybszy (krzywa potęgowa); obrót rozkręca się stopniowo */
        const base=Math.abs(d/dt*57.3),wt=Math.sign(d||0)*.3*Math.pow(base/.35,1.6)*(1+Math.min(1,sp/2)*.2);
        const dw=(wt-f.w)*(1-Math.exp(-dt/480)),lim=.0018*dt;f.w+=Math.max(-lim,Math.min(lim,dw))}}f.hd=h}
    else{f.hd=null;f.w*=Math.exp(-dt/900)}
    f.w=Math.max(-WMAX,Math.min(WMAX,f.w));f.spin+=f.w*dt};
  const spinFree=(f,dt,tau)=>{f.w=(f.w||0)*Math.exp(-dt/(tau||1400));f.spin=(f.spin||0)+f.w*dt};
  const spinKick=(f,vt,r,k)=>{if(!f)return;f.w=Math.max(-WMAX,Math.min(WMAX,(f.w||0)+vt/Math.max(8,r)*57.3*(k||.55)))};
  const physStart=()=>{if(PH)return;PH={cur:sats.map((_,j)=>base[j]+rot),off:sats.map(()=>({x:0,y:0,vx:0,vy:0})),pos:[],lt:performance.now(),raf:0};PH.raf=requestAnimationFrame(phys)};
  /* 8.7 – zderzenia: odczepione kółko odbija się od pozostałych, a uderzone odskakuje jak bila i wraca na sprężynce; każde kółko ma swoją nutę */
  /* 8.26: dźwięk i podświetlenie tylko przy pierwszym dotknięciu – para, która się styka, gra znowu dopiero po rozdzieleniu (>150 ms bez kontaktu) */
  const TOUCH=new Map(),touch=k=>{const now=performance.now(),l=TOUCH.get(k);TOUCH.set(k,now);return l==null||now-l>150};
  const ring=(j,v,soft)=>tapF(NOTE(j),v*(soft||1)*MVOL);
  /* środkowe kółko ze strzałką: własna nuta i krótkie podświetlenie przy dotknięciu */
  const cPing=v=>{const ce=st.querySelector(".orb.center");if(!ce)return;tapF(MEL[0]*.75,v*MVOL);flash(ce)};
  /* 8.25: realistyczne zderzenia – kulki na orbicie stoją, dopóki ich nic nie dotknie; uderzona dostaje pęd (masy wg wielkości),
     odbija się od strzałki, przycisków, brzegów ekranu i innych kulek, a potem wraca na swoje miejsce na miękkiej sprężynie */
  const VMAX=2.6,EB=.8;
  const clampV=o=>{const sp=Math.hypot(o.vx,o.vy);if(sp>VMAX){o.vx*=VMAX/sp;o.vy*=VMAX/sp}};
  const bump=(x,y,rf,vx,vy,flying)=>{const ph=PH;if(!ph||!ph.pos.length)return {x,y,vx,vy};
    const e=flying?.86:.7,m1=flying?Math.pow(rf/(b/2),2):Infinity;
    for(let j=0;j<sats.length;j++){if(FREE&&j===FREE.idx)continue;const p=ph.pos[j];if(!p)continue;
      const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),need=rf+b/2;if(d>=need+2||d<.01)continue;const ft=touch("f"+j);if(d>=need)continue;
      const nx=dx/d,ny=dy/d,ov=need-d,o=ph.off[j],wf=flying?1/m1/(1/m1+1):.45;
      x+=nx*ov*wf;y+=ny*ov*wf;o.x-=nx*ov*(1-wf);o.y-=ny*ov*(1-wf);p.x-=nx*ov*(1-wf);p.y-=ny*ov*(1-wf);
      const vr=(vx-o.vx)*nx+(vy-o.vy)*ny;
      if(vr<0){const tvx=-ny,tvy=nx,vt=(vx-o.vx)*tvx+(vy-o.vy)*tvy;spinKick(FREE,-vt,rf,.35);
        if(flying){const J=-(1+e)*vr/(1/m1+1);vx+=J/m1*nx;vy+=J/m1*ny;o.vx-=J*nx;o.vy-=J*ny}
        else{o.vx+=(1+e)*vr*nx;o.vy+=(1+e)*vr*ny}
        /* odrobina „poślizgu” – kulka dostaje też trochę ruchu w bok, jak przy uderzeniu pod kątem */
        o.vx+=vt*tvx*.12;o.vy+=vt*tvy*.12;clampV(o);
        if(ft){const v=Math.max(.06,-vr);ring(j,v);buzz(Math.min(14,4+v*8|0))}}else if(ft)ring(j,.06)}
    return {x,y,vx,vy}};
  const phys=now=>{const ph=PH;if(!ph)return;const dt=Math.min(34,now-ph.lt);ph.lt=now;const f=FREE;
    if(!f||f.state==="dock"){return}
    const idx=f.idx,oth=sats.map((_,j)=>j).filter(j=>j!==idx);oth.forEach(j=>ph.cur[j]=base[j]+rot);
    if(!ph.ws||now-(ph.wst||0)>500){ph.ws=walls();ph.wst=now}
    const cc=stC(),bx1=-cc.x+b/2,bx2=innerWidth-cc.x-b/2,by1=-cc.y+b/2,by2=innerHeight-cc.y-b/2,cMin=c/2+b/2+2;
    const W=.0095,Z=.55,SUB=3,h=dt/SUB;let busy=false;
    for(let sub=0;sub<SUB;sub++){
      oth.forEach(j=>{const o=ph.off[j];
        /* sprężyna do własnego miejsca + opór powietrza */
        o.vx+=(-W*W*o.x-2*Z*W*o.vx)*h;o.vy+=(-W*W*o.y-2*Z*W*o.vy)*h;o.x+=o.vx*h;o.y+=o.vy*h;
        const ax=Math.cos(ph.cur[j])*R,ay=Math.sin(ph.cur[j])*R;let px=ax+o.x,py=ay+o.y;
        /* strzałka w środku */
        {const dd=Math.hypot(px,py);if(dd<cMin&&dd>.01){const ux=px/dd,uy=py/dd,vn=o.vx*ux+o.vy*uy;px=ux*cMin;py=uy*cMin;if(vn<0){o.vx-=(1+EB)*vn*ux;o.vy-=(1+EB)*vn*uy}if(touch("b"+j+"c")&&-vn>.05)cPing(-vn)}}
        /* przyciski */
        {const hh=hit(px,py,b/2,ph.ws);if(hh.nrm){const vn=o.vx*hh.nrm[0]+o.vy*hh.nrm[1];px=hh.x;py=hh.y;if(vn<0){o.vx-=(1+EB)*vn*hh.nrm[0];o.vy-=(1+EB)*vn*hh.nrm[1]}if(touch("b"+j+"w"+hh.w.k)&&-vn>.05)wPing(hh.w,-vn)}}
        /* brzegi ekranu */
        if(px<bx1){px=bx1;if(o.vx<0)o.vx*=-EB}else if(px>bx2){px=bx2;if(o.vx>0)o.vx*=-EB}
        if(py<by1){py=by1;if(o.vy<0)o.vy*=-EB}else if(py>by2){py=by2;if(o.vy>0)o.vy*=-EB}
        o.x=px-ax;o.y=py-ay;ph.pos[j]={x:px,y:py}});
      /* kulki zderzają się ze sobą (równe masy) */
      for(let a1=0;a1<oth.length;a1++)for(let a2=a1+1;a2<oth.length;a2++){const j=oth[a1],k=oth[a2],pj=ph.pos[j],pk=ph.pos[k],dx=pj.x-pk.x,dy=pj.y-pk.y,d=Math.hypot(dx,dy);
        if(d>=b||d<.01)continue;const nx=dx/d,ny=dy/d,ov=(b-d)/2,oj=ph.off[j],ok=ph.off[k];oj.x+=nx*ov;oj.y+=ny*ov;ok.x-=nx*ov;ok.y-=ny*ov;pj.x+=nx*ov;pj.y+=ny*ov;pk.x-=nx*ov;pk.y-=ny*ov;
        const vr=(oj.vx-ok.vx)*nx+(oj.vy-ok.vy)*ny;const ft=touch("b"+j+"b"+k);if(vr<0){const J=-(1+EB)*vr/2;oj.vx+=J*nx;oj.vy+=J*ny;ok.vx-=J*nx;ok.vy-=J*ny;if(ft&&-vr>.05){ring(j,-vr,.7);ring(k,-vr,.7)}}}}
    oth.forEach(j=>{const o=ph.off[j];if(Math.hypot(o.x,o.y)>.25||Math.abs(o.vx)+Math.abs(o.vy)>.002)busy=true;setPos(sats[j],ph.pos[j].x,ph.pos[j].y)});
    if(busy||FREE)ph.raf=requestAnimationFrame(phys)};
  /* ściany: przyciski na ekranie kółek (domek, ustawienia, ogień, „Kontynuuj”) */
    const walls=()=>{const cc=stC();return ["#spill","#gear",".reswrap",".duehome","#h3below .streak","#ohome"].map((q,k)=>({e:document.querySelector(q),k}))
    .filter(({e})=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden"&&!e.classList.contains("away"))
    .map(({e},k)=>{const r=e.getBoundingClientRect(),rad=Math.min(r.height/2,r.width/2,parseFloat(getComputedStyle(e).borderTopLeftRadius)||0);
      return {x1:r.left-cc.x+rad,y1:r.top-cc.y+rad,x2:r.right-cc.x-rad,y2:r.bottom-cc.y-rad,rad,el:e,k}})};
  /* 8.10: przycisk, w który uderzy kółko, podświetla się i gra nutę z melodii tego poziomu menu */
  const wPing=(w,v)=>{if(!w||!w.el)return;const el=w.el.matches(".reswrap")?(w.el.querySelector("#resume")||w.el):w.el;tapF(NOTE(sats.length+w.k),v*MVOL);flash(el)};
  /* koło kontra zaokrąglony prostokąt: wypchnij na zewnątrz; zwraca normalną zderzenia */
  const hit=(x,y,rf,ws)=>{let nrm=null,hw=null;for(const w of ws){const px=Math.max(w.x1,Math.min(x,w.x2)),py=Math.max(w.y1,Math.min(y,w.y2)),dx=x-px,dy=y-py,d=Math.hypot(dx,dy),need=rf+w.rad;
      if(d>=need)continue;hw=w;
      if(d>.01){x=px+dx/d*need;y=py+dy/d*need;nrm=[dx/d,dy/d]}
      else{const l=x-w.x1,r=w.x2-x,t=y-w.y1,bt=w.y2-y,m=Math.min(l,r,t,bt);
        if(m===l){x=w.x1-need;nrm=[-1,0]}else if(m===r){x=w.x2+need;nrm=[1,0]}else if(m===t){y=w.y1-need;nrm=[0,-1]}else{y=w.y2+need;nrm=[0,1]}}}
    return {x,y,nrm,w:hw}};
  /* płynne prowadzenie: kółko goni palec miękką sprężyną i lekko pochyla się w stronę ruchu */
  const follow=()=>{const f=FREE;if(!f||!f.loop)return;const now=performance.now(),dt=Math.min(40,now-(f.lt||now));f.lt=now;
    const k=1-Math.exp(-dt/(RM?1:38)),ko=1-Math.exp(-dt/90);f.ox+=(f.otx-f.ox)*ko;f.oy+=(f.oty-f.oy)*ko;
    const sc=f.c,tx=f.fx-sc.x-f.ox,ty=f.fy-sc.y-f.oy;let nx=f.x+(tx-f.x)*k,ny=f.y+(ty-f.y)*k;const vx=dt?(nx-f.x)/dt:0;const rfz=b/2*(parseFloat(getComputedStyle(f.el).scale)||1);
    /* środek (strzałka) jest twardy: trzymane kółko się o niego opiera i ślizga po jego brzegu */
    {const rf=rfz,mD=c/2+rf+2,dd=Math.hypot(nx,ny);
      if(dd<mD){const af=Math.atan2(f.y,f.x),an=dd>.5?Math.atan2(ny,nx):af,da=Math.max(-.22,Math.min(.22,norm(an-af))),aa=af+da;nx=Math.cos(aa)*mD;ny=Math.sin(aa)*mD;f.hit=1;if(touch("fc")){buzz(5);cPing(Math.min(1.5,Math.hypot(vx,dt?(ny-f.y)/dt:0)+.15))}}else if(dd>mD+6)f.hit=0}
    {const h=hit(nx,ny,rfz,f.ws||(f.ws=walls()));if(h.nrm){if(touch("fw"+h.w.k)){buzz(5);wPing(h.w,Math.min(1.5,Math.hypot(vx,dt?(h.y-f.y)/dt:0)+.15));spinKick(f,vx*-h.nrm[1]+(dt?(h.y-f.y)/dt:0)*h.nrm[0],b/4,.3)}nx=h.x;ny=h.y}}
    {const q=bump(nx,ny,rfz,vx,dt?(ny-f.y)/dt:0,false);nx=q.x;ny=q.y}
    const vyy=dt?(ny-f.y)/dt:0;f.x=nx;f.y=ny;if(f.state==="hold")spinHold(f,vx,vyy,dt);else spinFree(f,dt,900);
    setPos(f.el,f.x,f.y);f.el.style.rotate=(f.spin||0).toFixed(1)+"deg";
    if(f.state==="hold"||(Math.hypot(tx-f.x,ty-f.y)>.3&&!f.hit)||Math.abs(f.w||0)>.004)f.raf=requestAnimationFrame(follow);else{f.loop=false}};
  const startFollow=()=>{const f=FREE;if(f.loop)return;f.loop=true;f.lt=performance.now();f.raf=requestAnimationFrame(follow)};
  const hold=(el,idx,pid,px,py)=>{const p=posOf(el),c=stC(),ox=px-(c.x+p.x),oy=py-(c.y+p.y);
    FREE=Object.assign(FREE||{},{el,idx,c,x:p.x,y:p.y,ox,oy,otx:ox*.5,oty:oy*.5,fx:px,fy:py,hd:null,spin:FREE&&FREE.spin||0,w:FREE&&FREE.w||0,pts:[[performance.now(),px,py]],state:"hold",ws:walls()});
    try{el.setPointerCapture(pid)}catch(_){}startFollow()};
  const grab=(el,idx)=>{if(!lp||FREE||!st.isConnected)return;cancelAnimationFrame(raf);drag=null;vel=0;moved=true;st.classList.remove("dragging");
    const L=lp;lp=null;st.classList.add("freeing");el.classList.add("free");el.style.scale=".5";hold(el,idx,L.id,L.cx,L.cy);physStart();buzz(12);orbPop(.72)};
  const dock=()=>{const f=FREE;clearTimeout(f.rest);f.loop=false;cancelAnimationFrame(f.raf);f.state="dock";const r0s=nd(f.spin||0);const el=f.el,i=f.idx,p=posOf(el),r0=Math.hypot(p.x,p.y);
    const th=r0>4?Math.atan2(p.y,p.x):base[i]+rot;
    /* nowe miejsca: to kółko pod kątem upuszczenia, reszta równo dalej po okręgu w swojej kolejności */
    const curA=j=>{if(PH)return PH.cur[j];return base[j]+rot};if(PH)cancelAnimationFrame(PH.raf);
    const others=sats.map((e,j)=>j).filter(j=>j!==i).sort((a,b)=>{const da=((curA(a)-th)%(2*Math.PI)+2*Math.PI)%(2*Math.PI),db=((curA(b)-th)%(2*Math.PI)+2*Math.PI)%(2*Math.PI);return da-db});
    const tgt={};tgt[i]=th;others.forEach((j,k)=>tgt[j]=th+(k+1)*2*Math.PI/n);
    const from={};others.forEach(j=>from[j]=curA(j));const offs=PH?PH.off.map(o=>({x:o.x,y:o.y})):null;
    el.classList.add("docking");el.style.scale="1";
    const D=RM?1:680,t0=performance.now();let popped=false;
    const step=now=>{const k=Math.min(1,(now-t0)/D),e=RM?1:easeInOut(k),eo=RM?1:easeOut(k);
      const rr=r0+(R-r0)*e;setPos(el,Math.cos(th)*rr,Math.sin(th)*rr);el.style.rotate=(r0s*(1-eo)).toFixed(1)+"deg";
      others.forEach(j=>{const a=from[j]+norm(tgt[j]-from[j])*eo,o=offs?offs[j]:null,q=1-eo;setPos(sats[j],Math.cos(a)*R+(o?o.x*q:0),Math.sin(a)*R+(o?o.y*q:0))});
      if(!popped&&k>.8){popped=true;buzz(8);orbPop(1)}
      if(k<1)raf=requestAnimationFrame(step);
      else{rot=0;sats.forEach((e2,j)=>{base[j]=norm(tgt[j]!=null?tgt[j]:base[j]);e2.style.rotate=""});f.spin=0;f.w=0;place();finish(el)}};
    raf=requestAnimationFrame(step)};
  const throwAway=(vx,vy)=>{const f=FREE;f.loop=false;cancelAnimationFrame(f.raf);f.state="fly";const el=f.el,i=f.idx;let p=posOf(el),t0=performance.now(),last=t0;f.w=Math.max(-WMAX,Math.min(WMAX,(f.w||0)+vx*.2));
    el.classList.add("flying");const vw=innerWidth,vh=innerHeight,sc=stC(),half=b/2;
    const fly=now=>{const dt=Math.min(32,now-last);last=now;vx*=Math.pow(.9985,dt);vy*=Math.pow(.9985,dt);
      /* małe kroki, żeby szybkie kółko nie przeleciało przez strzałkę ani domek */
      const steps=Math.max(1,Math.ceil(Math.hypot(vx,vy)*dt/6));for(let q=0;q<steps;q++){p={x:p.x+vx*dt/steps,y:p.y+vy*dt/steps};
      {const mD=c/2+b/4+2,dd=Math.hypot(p.x,p.y);if(dd<mD&&dd>.01){const ux=p.x/dd,uy=p.y/dd,dot=vx*ux+vy*uy;if(dot<0){spinKick(f,vx*-uy+vy*ux,b/4,.3);vx-=1.8*dot*ux;vy-=1.8*dot*uy;if(touch("fc")){buzz(6);cPing(-dot)}}p={x:ux*mD,y:uy*mD}}}
      {const h=hit(p.x,p.y,b/4,f.ws||(f.ws=walls()));if(h.nrm){const dot=vx*h.nrm[0]+vy*h.nrm[1];if(dot<0){spinKick(f,vx*-h.nrm[1]+vy*h.nrm[0],b/4,.3);vx-=1.8*dot*h.nrm[0];vy-=1.8*dot*h.nrm[1];if(touch("fw"+h.w.k)){buzz(6);wPing(h.w,-dot)}}p={x:h.x,y:h.y}}}
      {const q=bump(p.x,p.y,b/4,vx,vy,true);p={x:q.x,y:q.y};vx=q.vx;vy=q.vy}}
      f.x=p.x;f.y=p.y;spinFree(f,dt,1400);
      setPos(el,p.x,p.y);el.style.rotate=f.spin.toFixed(1)+"deg";
      const sx=sc.x+p.x,sy=sc.y+p.y,out=sx<-half||sx>vw+half||sy<-half||sy>vh+half;
      if(out){el.style.transition="none";el.style.opacity="0";setTimeout(regrow,Math.max(60,850-(now-t0)));return}
      /* 8.11: zostało na ekranie (np. odbiło się od domku) – leci dalej, a gdy zwolni, wraca na orbitę zamiast znikać */
      if(now-t0<3000&&Math.hypot(vx,vy)>.12){raf=requestAnimationFrame(fly);return}
      el.classList.remove("flying");f.x=p.x;f.y=p.y;dock()};
    raf=requestAnimationFrame(fly);
    const regrow=()=>{if(!el.isConnected)return;cancelAnimationFrame(raf);const a=base[i]+rot;
      el.classList.remove("flying");el.classList.add("snap");el.style.rotate="0deg";el.style.scale=".05";el.style.opacity="0";setPos(el,Math.cos(a)*R,Math.sin(a)*R);void el.offsetWidth;
      el.classList.remove("snap");el.classList.add("regrow");el.style.scale="1";el.style.opacity="1";buzz(10);orbPop(1.15);
      setTimeout(()=>{if(el.isConnected)finish(el);else FREE=null},RM?0:845)}};
  sats.forEach((el,idx)=>{
    el.addEventListener("pointerdown",e=>{if(e.button&&e.button>0)return;el._pd=performance.now();
      /* odłożone kółko można złapać ponownie, zanim wróci */
      if(FREE&&FREE.el===el&&FREE.state==="rest"){clearTimeout(FREE.rest);e.stopPropagation();moved=true;buzz(6);hold(el,idx,e.pointerId,e.clientX,e.clientY);physStart();return}
      if(FREE)return;if(lp)clearTimeout(lp.t);
      lp={id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,t:setTimeout(()=>grab(el,idx),350)}});
    el.addEventListener("pointermove",e=>{
      if(FREE&&FREE.el===el&&FREE.state==="hold"){FREE.fx=e.clientX;FREE.fy=e.clientY;FREE.pts.push([performance.now(),e.clientX,e.clientY]);if(FREE.pts.length>8)FREE.pts.shift();return}
      if(lp){lp.cx=e.clientX;lp.cy=e.clientY;if(Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>10){clearTimeout(lp.t);lp=null}}});
    const up=()=>{if(lp){clearTimeout(lp.t);lp=null}
      if(!FREE||FREE.el!==el||FREE.state!=="hold")return;
      const p=FREE.pts,now=performance.now();let k=p.length-1;while(k>0&&now-p[k-1][0]<90)k--;
      const dt=Math.max(1,p[p.length-1][0]-p[k][0]),vx=(p[p.length-1][1]-p[k][1])/dt,vy=(p[p.length-1][2]-p[k][2])/dt;
      if(now-p[p.length-1][0]<70&&Math.hypot(vx,vy)>1.1)throwAway(vx,vy);
      else{/* zostaje tam, gdzie je puściłeś, 1,5 s – potem wraca do środka */const f=FREE;f.state="rest";startFollow();f.rest=setTimeout(()=>{if(FREE===f&&f.state==="rest"&&el.isConnected)dock()},RM?300:900)}};
    el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
    el.addEventListener("contextmenu",e=>e.preventDefault());
  });
  /* 7.30 – menu startowe: środkowe kółko też można odczepić; ustawienia, ogień i „Kontynuuj” są ścianami */
  if(lv===0){const co=$("#ocenter");let F0=null,L0=null;
    const radNow=()=>c/2*(parseFloat(getComputedStyle(co).scale)||1);
    const end0=()=>{co.classList.add("snap");co.classList.remove("free","flying","regrow","docking");["transition","scale","opacity","rotate"].forEach(p=>co.style.removeProperty(p));
      co.style.removeProperty("--x");co.style.removeProperty("--y");void co.offsetWidth;co.classList.remove("snap");st.classList.remove("freeing");F0=null};
    const loop0=()=>{const f=F0;if(!f||!f.loop)return;const now=performance.now(),dt=Math.min(40,now-f.lt);f.lt=now;
      const k=1-Math.exp(-dt/(RM?1:38)),ko=1-Math.exp(-dt/90);f.ox+=(f.otx-f.ox)*ko;f.oy+=(f.oty-f.oy)*ko;
      const tx=f.fx-f.c.x-f.ox,ty=f.fy-f.c.y-f.oy;let nx=f.x+(tx-f.x)*k,ny=f.y+(ty-f.y)*k;
      const h=hit(nx,ny,radNow(),f.ws);f.hit=h.nrm?1:0;if(h.nrm&&touch("0w"+h.w.k)){buzz(5);wPing(h.w,Math.min(1.5,Math.hypot(nx-f.x,ny-f.y)/Math.max(1,dt)+.15));spinKick(f,((nx-f.x)*-h.nrm[1]+(ny-f.y)*h.nrm[0])/Math.max(1,dt),radNow(),.3)}nx=h.x;ny=h.y;
      const vx=dt?(nx-f.x)/dt:0,vy=dt?(ny-f.y)/dt:0;f.x=nx;f.y=ny;if(f.state==="hold")spinHold(f,vx,vy,dt);else spinFree(f,dt,900);
      setPos(co,f.x,f.y);co.style.rotate=(f.spin||0).toFixed(1)+"deg";
      if(f.state==="hold"||(Math.hypot(tx-f.x,ty-f.y)>.3&&!f.hit)||Math.abs(f.w||0)>.004)f.raf=requestAnimationFrame(loop0);else{f.loop=false}};
    const run0=()=>{if(F0.loop)return;F0.loop=true;F0.lt=performance.now();F0.raf=requestAnimationFrame(loop0)};
    const hold0=(pid,px,py)=>{const p=posOf(co),cc=stC(),ox=px-(cc.x+p.x),oy=py-(cc.y+p.y);
      F0=Object.assign(F0||{},{c:cc,ws:walls(),x:p.x,y:p.y,ox,oy,otx:ox*.5,oty:oy*.5,fx:px,fy:py,hd:null,spin:F0&&F0.spin||0,w:F0&&F0.w||0,pts:[[performance.now(),px,py]],state:"hold"});
      try{co.setPointerCapture(pid)}catch(_){}run0()};
    const dock0=()=>{const f=F0;clearTimeout(f.rest);f.loop=false;cancelAnimationFrame(f.raf);f.state="dock";const r0s=nd(f.spin||0);
      const x0=f.x,y0=f.y;co.classList.add("docking");co.style.scale="1";const D=RM?1:680,t0=performance.now();let popped=false;
      const step=now=>{const k=Math.min(1,(now-t0)/D),e=RM?1:easeInOut(k);setPos(co,x0*(1-e),y0*(1-e));co.style.rotate=(r0s*(1-(RM?1:easeOut(k)))).toFixed(1)+"deg";
        if(!popped&&k>.8){popped=true;buzz(8);orbPop(.9)}if(k<1)requestAnimationFrame(step);else end0()};requestAnimationFrame(step)};
    const throw0=(vx,vy)=>{const f=F0;f.loop=false;cancelAnimationFrame(f.raf);f.state="fly";co.classList.add("flying");
      let x=f.x,y=f.y,last=performance.now(),t0=last;f.w=Math.max(-WMAX,Math.min(WMAX,(f.w||0)+vx*.2));const half=c/4+10,cc=f.c;
      const fly=now=>{const dt=Math.min(32,now-last);last=now;vx*=Math.pow(.9985,dt);vy*=Math.pow(.9985,dt);const rN=radNow(),stp=Math.max(1,Math.ceil(Math.hypot(vx,vy)*dt/6));for(let q=0;q<stp;q++){x+=vx*dt/stp;y+=vy*dt/stp;
        const h=hit(x,y,rN,f.ws);if(h.nrm){const dot=vx*h.nrm[0]+vy*h.nrm[1];if(dot<0){spinKick(f,vx*-h.nrm[1]+vy*h.nrm[0],rN,.3);vx-=1.8*dot*h.nrm[0];vy-=1.8*dot*h.nrm[1];if(touch("0w"+h.w.k)){buzz(6);wPing(h.w,-dot)}}x=h.x;y=h.y}}
        spinFree(f,dt,1400);setPos(co,x,y);co.style.rotate=f.spin.toFixed(1)+"deg";
        const sx=cc.x+x,sy=cc.y+y,out=sx<-half||sx>innerWidth+half||sy<-half||sy>innerHeight+half;
        if(out){co.classList.add("snap");co.style.opacity="0";setTimeout(regrow0,Math.max(60,850-(now-t0)));return}
        if(now-t0<3000&&Math.hypot(vx,vy)>.12){requestAnimationFrame(fly);return}
        co.classList.remove("flying");f.x=x;f.y=y;dock0()};
      requestAnimationFrame(fly);
      const regrow0=()=>{if(!co.isConnected)return;co.classList.add("snap");co.classList.remove("flying","free");st.classList.remove("freeing");
        /* 8.30: od razu bez „free” – aura (oddech, poświata) rośnie razem z kółkiem, a nie sekundę po nim */
        co.style.removeProperty("--x");co.style.removeProperty("--y");co.style.rotate="0deg";co.style.scale=".05";co.style.opacity="0";void co.offsetWidth;
        co.classList.remove("snap");co.classList.add("regrow");co.style.scale="1";co.style.opacity="1";buzz(10);orbPop(1.05);setTimeout(()=>{if(co.isConnected)end0()},RM?0:845)}};
    co.addEventListener("pointerdown",e=>{if(e.button&&e.button>0)return;
      if(F0&&F0.state==="rest"){clearTimeout(F0.rest);F0.used=true;buzz(6);hold0(e.pointerId,e.clientX,e.clientY);return}
      if(F0)return;if(L0)clearTimeout(L0.t);
      L0={id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,t:setTimeout(()=>{if(!L0||!co.isConnected)return;const L=L0;L0=null;
        st.classList.add("freeing");co.classList.add("free");co.style.scale=".5";F0={used:true};hold0(L.id,L.cx,L.cy);buzz(12);orbPop(.72)},350)}});
    co.addEventListener("pointermove",e=>{if(F0&&F0.state==="hold"){F0.fx=e.clientX;F0.fy=e.clientY;F0.pts.push([performance.now(),e.clientX,e.clientY]);if(F0.pts.length>8)F0.pts.shift();return}
      if(L0){L0.cx=e.clientX;L0.cy=e.clientY;if(Math.hypot(e.clientX-L0.x,e.clientY-L0.y)>10){clearTimeout(L0.t);L0=null}}});
    const up0=()=>{if(L0){clearTimeout(L0.t);L0=null}if(!F0||F0.state!=="hold")return;
      const p=F0.pts,now=performance.now();let k=p.length-1;while(k>0&&now-p[k-1][0]<90)k--;
      const dt=Math.max(1,p[p.length-1][0]-p[k][0]),vx=(p[p.length-1][1]-p[k][1])/dt,vy=(p[p.length-1][2]-p[k][2])/dt;
      if(now-p[p.length-1][0]<70&&Math.hypot(vx,vy)>1.1)throw0(vx,vy);
      else{const f=F0;f.state="rest";run0();f.rest=setTimeout(()=>{if(F0===f&&f.state==="rest"&&co.isConnected)dock0()},RM?300:900)}};
    co.addEventListener("pointerup",up0);co.addEventListener("pointercancel",up0);co.addEventListener("contextmenu",e=>e.preventDefault());
    /* stuknięcie po zabawie nie otwiera menu */
    co.addEventListener("click",e=>{if(F0&&F0.used){if(F0.state==="hold"||F0.state==="rest"||F0.state==="dock"||F0.state==="fly"){e.stopImmediatePropagation();e.preventDefault()}}},true);
  }
  sats.forEach(el=>el.onclick=e=>{if(moved){moved=false;e.preventDefault();return}
    /* 8.12: długie przytrzymanie (np. gdy inne kółko jeszcze wraca na miejsce) nie otwiera kółka */
    if(e.detail&&el._pd&&performance.now()-el._pd>=350){el._pd=0;e.preventDefault();return}const k=el.dataset.k;
    if(k==="typing")return leave(el,()=>{hpush("pisanie");route()});
    if(k==="gry")return leave(el,()=>{hpush("gry");route()});
    if(k==="daily")return leave(el,()=>{hpush("nadzis");route()});
    if(k==="files")return leave(el,()=>{hpush("pliki");route()});
    if(k.startsWith("sec:"))return leave(el,()=>{hpush("o/"+k.slice(4));route()});
    if(k[0]==="g"){const gn=G[+k.slice(1)];if(gn==="Gramatyka")return leave(el,()=>{hpush("gr");route()});return leave(el,()=>{hpush("o/"+k.slice(1));route()})}
    if(k[0]==="s")return leave(el,()=>{hpush("o/"+k.slice(1));route()});
    if(k.startsWith("t:"))return leave(el,()=>{TOPIC_FROM=true;hpush(k.slice(2));route()});
  });
}
/* czy poziom wyżej jest bezpośrednio wcześniej w historii (wtedy „Wstecz” = history.back, inaczej podmiana adresu) */
const OBACK={1:false,2:false,3:false,4:false};
/* wpis historii pamięta, skąd przyszliśmy – „Wstecz” w kółkach wraca zawsze do poziomu wyżej */
function hpush(h){history.pushState({up:location.hash.slice(1)},"","#"+h)}let LAST_FWD=null,TOPIC_FROM=false,PENDING_FULL=false;
/* blokada podwójnego stuknięcia w nawigacji (przetrwa przerysowanie ekranu) */
let NAV_T=0;const navLocked=()=>{const n=Date.now();if(n-NAV_T<350)return true;NAV_T=n;return false};
addEventListener("resize",()=>{if(VIEW==="home"&&OL){const st=$("#stage");if(st&&Math.abs(parseFloat(st.style.width)-stageSize())>8)orbit(OL.lv,OL.gi)}});
/* Powitanie przy uruchomieniu (1,5 s) */
/* 8.6: ekran ładowania – powitanie widać od pierwszej chwili (jest w index.html); znika, gdy start skończy pracę,
   po limicie 4 s (Ustawienia → Zaawansowane) albo po 3 szybkich stuknięciach */
const LD={p:0,over:false,t0:Date.now(),fns:[]};
function ldPaint(){const b=document.getElementById("spbar");if(b)b.style.transform=`scaleX(${Math.max(.04,LD.p).toFixed(3)})`}
function ldStep(p,txt){if(LD.over)return;LD.p=Math.max(LD.p,p);LD.cap=Math.min(.97,LD.p+.14);ldPaint();const s=document.getElementById("spst");if(s&&txt)s.textContent=txt;
  /* w trakcie dłuższego pobierania pasek powoli pełznie do przodu, ale nie dalej niż do następnego etapu */
  if(!LD.iv)LD.iv=setInterval(()=>{if(LD.over){clearInterval(LD.iv);return}LD.p+=(LD.cap-LD.p)*.06;ldPaint()},300)}
function ldAfter(fn){if(LD.over)fn();else LD.fns.push(fn)}
function splash(){
  let d=document.getElementById("splash");
  if(!d){d=document.createElement("div");d.id="splash";d.className="splash in";d.innerHTML=`<div class="spin"><p lang="ru">${greeting()}</p></div><div class="spfoot"><div class="spbar" aria-hidden="true"><i id="spbar"></i></div><small id="spst"></small></div>`;document.body.appendChild(d)}
  const end=()=>{if(LD.over)return;ldStep(1);LD.over=true;
    setTimeout(()=>{d.classList.add("out");SPLASH_UNTIL=0;const st=$("#stage");if(st)st.classList.add("on");setTimeout(()=>d.remove(),600);LD.fns.splice(0).forEach(f=>{try{f()}catch(e){}})},LD.p>=1?260:0)};
  LD.end=()=>setTimeout(end,Math.max(0,1000-(Date.now()-LD.t0)));
  setTimeout(end,Math.max(1000,4000-(Date.now()-LD.t0)));
  setTimeout(end,90000);
  let taps=[];d.addEventListener("pointerdown",()=>{const n=Date.now();taps=taps.filter(t=>n-t<700);taps.push(n);if(taps.length>=3){buzz(8);end()}})}

/* ======================================================================
   USTAWIENIA – pogrupowane; każda opcja mówi, co się stanie
   ====================================================================== */
let SET_PG=null,SET_HL="";
function settingsView(page){
  SET_PG=page||"";
  page=page||"";
  closeOverlays(true);VIEW="settings";T=null;saveLast();
  const anim=enterClass(page?2:1);
  document.title="Ustawienia · Slovo";document.body.classList.add("nonav");
  const P=SETPAGES[page]||SETPAGES[""];
  const tstrict=()=>typing().getCfg().strict?"1":"0";
  const val=k=>k==="typeStrict"?tstrict():String(S[k]);
  const row=(it,i,gi)=>{
    if(it.html)return it.html();
    if(it.go){const pg=SETPAGES[it.go];if(pg.when&&!pg.when())return "";return `<button type="button" class="irow hasic" data-go="${it.go}">${sq(pg.ic,pg.c)}<span class="lb">${esc(pg.t)}</span>${it.val?`<span class="val">${esc(it.val())}</span>`:""}${icon("chev","chv")}</button>`}
    if(it.s){const on=!!S[it.s];return `<div class="irow static${it.ic?" hasic":""}">${it.ic?sq(it.ic[0],it.ic[1]):""}<span class="lb">${esc(it.l)}</span>${it.d?`<button type="button" class="infob" data-info="${esc(it.d)}" aria-label="Wyjaśnienie: ${esc(it.l)}">${icon("info")}</button>`:""}
      <span class="switch" role="switch" tabindex="0" data-sw="${it.s}" aria-checked="${on}" aria-label="${esc(it.l)}"><span class="tr"></span></span></div>`}
    if(it.r)return it.o.map(([v,l,d])=>`<div class="irow" role="radio" tabindex="0" data-r="${it.r}" data-v="${esc(v)}" aria-checked="${val(it.r)===String(v)}"><span class="lb">${esc(l)}</span>${d?`<button type="button" class="infob" data-info="${esc(d)}" aria-label="Wyjaśnienie: ${esc(l)}">${icon("info")}</button>`:""}${icon("check","tick")}</div>`).join("");
    if(it.seg)return `<div class="iseg">${segHTML("sg-"+it.seg,it.o,String(S[it.seg]),"full")}</div>`;
    return ""};
  /* 7.39: stałe opisy grup chowają się pod ⓘ przy nagłówku; na dole zostają tylko stany (np. zapas, zgoda na powiadomienia) */
  const body=P.groups.filter(g=>!g.when||g.when()).map((g,gi)=>{const fs=typeof g.f==="string",hi=g.hi||(fs&&g.h?g.f:"");
    return `${g.h?`<h3 class="ios-h">${esc(g.h)}${hi?infoBtn(hi,"Wyjaśnienie: "+g.h):""}</h3>`:""}<div class="ios-list" role="${g.items.some(x=>x.r)?"radiogroup":"group"}"${g.h?` aria-label="${esc(g.h)}"`:""}>${g.items.map((it,i)=>row(it,i,gi)).join("")}</div>${(()=>{if(!g.f||(fs&&g.h))return "";const t=fs?g.f:g.f();return t?`<p class="ios-f">${t}</p>`:""})()}`}).join("");
  const parent=page?(SETPAGES[page].up!=null?SETPAGES[page].up:""):null;
  $("#app").innerHTML=`<div class="screen settings ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>${page?esc(SETPAGES[parent].t):"Menu"}</span></button>
      <div class="appbar-title"><b>${esc(P.t)}</b></div></div></header>
    <main class="wrap section setpage">${sechead(esc(P.t),"")}${page===""?`<label class="setsearch">${icon("search")}<input id="setq" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Szukaj w ustawieniach" aria-label="Szukaj w ustawieniach"></label><div id="setres" hidden></div>`:""}<div id="setbody">${body}
      ${page===""?`<p class="about"><span>Slovo ${VERSION}</span><span>Made by Tony Cash</span></p>`:""}</div></main></div>`;
  $("#back").onclick=goBack;
  const app=$(".screen.settings");
  const setV=(k,v)=>{if(k==="typeStrict"){typing().setStrict(v==="1")}else{S[k]=v;saveSettings();applyLook();applyAccent()}buzz(6);if(P.after)P.after(k)};
  app.onclick=e=>{if(e.target.closest("[data-info]"))return;
    const sr=e.target.closest("[data-sgo]");if(sr){SET_HL=sr.dataset.hl;const pg=sr.dataset.sgo;if(pg)location.hash="ustawienia/"+pg;else{$("#setq").value="";setSearch("");setHilite(app)}return}
    const g=e.target.closest("[data-go]");if(g){location.hash="ustawienia/"+g.dataset.go;return}
    const sw=e.target.closest("[data-sw]")||(e.target.closest(".irow.static")&&e.target.closest(".irow.static").querySelector("[data-sw]"));
    if(sw){const k=sw.dataset.sw,on=!S[k];S[k]=on;sw.setAttribute("aria-checked",on);saveSettings();applyLook();buzz(6);if(P.after)P.after(k);return}
    const r=e.target.closest("[data-r]");if(r){const k=r.dataset.r,v=r.dataset.v;if(k==="theme"&&THEME_BUSY)return;app.querySelectorAll(`[data-r="${k}"]`).forEach(x=>x.setAttribute("aria-checked",x===r));setV(k,v);return}
    const sg=e.target.closest(".iseg button");if(sg){const id=sg.closest(".seg").id.slice(3);segPress("sg-"+id,sg.dataset.v);setV(id,sg.dataset.v);return}
    const a=e.target.closest("[data-act]");if(a&&P.acts&&P.acts[a.dataset.act])P.acts[a.dataset.act](a)};
  app.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-r],[data-sw]")){e.preventDefault();e.target.click()}};
  if(P.bind)P.bind(app);
  infoize(app);
  scrollTo(0,0);
  if(page===""){const q=$("#setq");q.oninput=()=>setSearch(q.value);q.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();const f=$("#setres [data-sgo]");if(f)f.click()}}}
  if(SET_HL)setHilite(app);
}
/* 8.57: wyszukiwarka ustawień – każda opcja, też w podstronach; stuknięcie prowadzi do niej i ją podświetla */
const setNorm=t=>String(t||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ł/g,"l");
function setIndex(){const out=[],seen=new Set(),tx=x=>typeof x==="string"?x:"";
  const walk=(key,path)=>{if(seen.has(key))return;seen.add(key);const P=SETPAGES[key];if(!P||(P.when&&!P.when()))return;
    P.groups.forEach(g=>{if(g.when&&!g.when())return;const gp=g.h&&key?[...path,g.h]:g.h?[g.h]:path;
      const add=(l,kw,pg,pth)=>out.push({l,p:pth.join(" › ")||"Ustawienia",pg,kw:setNorm(l+" "+kw+" "+pth.join(" "))});
      if(g.h&&key)add(g.h,tx(g.hi)+" "+tx(g.f)+" "+g.items.map(it=>it.r||it.seg?it.o.map(o=>o[1]+" "+(o[2]||"")).join(" "):"").join(" "),key,path);
      g.items.forEach(it=>{if(it.go){const pg=SETPAGES[it.go];if(!pg||(pg.when&&!pg.when()))return;add(pg.t,"",it.go,gp);walk(it.go,gp[gp.length-1]===pg.t?gp:[...gp,pg.t])}
        else if(it.s)add(it.l,tx(it.d),key,gp);
        else if(it.r&&!g.h)it.o.forEach(o=>add(o[1],tx(o[2]),key,gp));
        else if(it.html&&it.l)add(it.l,"",key,gp)})})};
  walk("",[]);return out}
function setSearch(q){const box=$("#setres"),body=$("#setbody");if(!box)return;const w=setNorm(q).split(/\s+/).filter(Boolean);
  box.hidden=!w.length;body.hidden=!!w.length;if(!w.length){box.innerHTML="";return}
  const ql=setNorm(q.trim()),hits=setIndex().map((x,i)=>({x,i,sc:setNorm(x.l).startsWith(ql)?0:setNorm(x.l).includes(ql)?1:2})).filter(o=>w.every(v=>o.x.kw.includes(v)))
    .sort((a,b)=>a.sc-b.sc||a.i-b.i).slice(0,40);
  box.innerHTML=hits.length?`<div class="ios-list">${hits.map(({x})=>`<button type="button" class="irow" data-sgo="${esc(x.pg)}" data-hl="${esc(x.l)}"><span class="lb">${esc(x.l)}<small>${esc(x.p)}</small></span>${icon("chev","chv")}</button>`).join("")}</div>`
    :`<p class="ios-f">Nic nie znaleziono. Spróbuj innego słowa.</p>`}
function setHilite(app){const t=SET_HL;SET_HL="";if(!t)return;
  const el=[...app.querySelectorAll("#setbody h3.ios-h,.setpage>h3.ios-h,.irow .lb")].find(x=>x.firstChild&&String(x.firstChild.textContent).trim()===t);if(!el)return;
  const row=el.matches("h3")?el.nextElementSibling:el.closest(".irow");if(!row)return;
  setTimeout(()=>{row.scrollIntoView({block:"center",behavior:reduceMotion()?"auto":"smooth"});row.classList.add("sethl");setTimeout(()=>row.classList.remove("sethl"),2400)},80)}
/* 9.0: próbki głosów przed pobraniem – nagrania z galerii głosów Piper (internet) */
const LK_SMP=["https://rhasspy.github.io/piper-samples/","https://raw.githubusercontent.com/rhasspy/piper-samples/master/"];let LK_AU=null;
function lkSample(v,b){const stop=()=>{if(LK_AU){LK_AU.pause();LK_AU=null}$$(".lksmp button").forEach(x=>{x.classList.remove("on");x.setAttribute("aria-pressed","false")})};
  const was=b&&b.classList.contains("on");stop();if(was)return;if(!isOnline()){toast("Próbki głosów potrzebują internetu","alert");return}
  stopSpeak();const go=i=>{if(i>=LK_SMP.length){stop();toast("Nie udało się odtworzyć próbki. Spróbuj później","alert");return}
    const a=new Audio(LK_SMP[i]+"samples/ru/ru_RU/"+v+"/medium/speaker_0.mp3");LK_AU=a;a.onended=stop;a.onerror=()=>{if(LK_AU===a)go(i+1)};
    a.play().catch(()=>{if(LK_AU===a)go(i+1)})};
  if(b){b.classList.add("on");b.setAttribute("aria-pressed","true")}buzz(6);go(0)}
function lkRows(){const L=LK(),busy=L.busy(),mb=v=>Math.round((L.hasRt()?L.VOICE_KB:L.VOICE_KB+L.RT_KB)/1024);
  return `<div class="irow static lksmp"><span class="lb">Posłuchaj próbek<small>Zanim pobierzesz głos</small></span><span class="lksb">${L.VOICES.map(([v,n])=>`<button type="button" class="chip" data-act="lksample" data-v="${v}" aria-pressed="false">${icon("play")}<span>${esc(n)}</span></button>`).join("")}</span></div>`+L.VOICES.map(([v,n,d])=>{const has=L.hasVoice(v);return `<button type="button" class="irow" data-act="lkpick" data-v="${v}" aria-pressed="${has&&S.pvoice===v}" aria-checked="${has&&S.pvoice===v}"><span class="lb">${esc(n)}<small id="lkp-${v}">${esc(d)} · ${has?(S.pvoice===v?"pobrany · wybrany":"pobrany"):busy===v?"pobieram…":`do pobrania – ok. ${mb(v)} MB`}</small></span>${has?(S.pvoice===v?icon("check","tick"):""):icon("download","chv")}</button>`}).join("")+
    (L.have().some(x=>/^v:/.test(x))?`<button type="button" class="irow" data-act="lkdel"><span class="lb" style="color:var(--bad)">Usuń pobrane głosy</span></button>`:"")}
function lkPick(v){const L=LK(),V=L.VOICES.find(x=>x[0]===v),re=()=>{if(VIEW==="settings"&&SET_PG==="tts"){const y=scrollY;settingsView("tts");scrollTo(0,y)}};if(!V)return;
  if(L.hasVoice(v)){S.pvoice=v;saveSettings();LK_FAIL=false;buzz(6);re();L.warm(v).then(ok=>{if(ok&&S.pvoice===v)sayRaw("Добрый день! Это мой голос.",()=>{})});return}
  if(L.busy()){toast("Trwa pobieranie innego głosu","info");return}
  if(!isOnline()){toast("Do pobrania głosu potrzebny jest internet","alert");return}
  const mb=Math.round((L.hasRt()?L.VOICE_KB:L.VOICE_KB+L.RT_KB)/1024);
  const o=sheet(`<div class="alert-ic">${icon("download")}</div><h2>Pobrać głos „${esc(V[1])}”?</h2><p>Ok. ${mb} MB – najlepiej przez Wi-Fi. Potem czyta bez internetu.</p>
    <div class="acts"><button type="button" class="btn" data-close>Anuluj</button><button type="button" class="btn primary" id="lkyes">Pobierz</button></div>`,"Pobieranie głosu",true);
  o.querySelector("#lkyes").onclick=()=>{closeLocal();re();
    L.download(v,(g,t)=>{const e=document.getElementById("lkp-"+v);if(e)e.textContent=`${V[2]} · pobieram… ${t?Math.round(g/t*100):0}%`})
      .then(()=>{S.pvoice=v;S.voice="piper";saveSettings();LK_FAIL=false;toast(`Głos „${V[1]}” gotowy`);re();L.warm(v).then(ok=>{if(ok&&S.pvoice===v&&VIEW==="settings")sayRaw("Добрый день! Это мой голос.",()=>{})})})
      .catch(()=>{toast("Nie udało się pobrać głosu. Spróbuj jeszcze raz","alert");re()})}}
const sq=(ic,c)=>`<span class="sq" style="background:${c}">${icon(ic)}</span>`;
const SETPAGES={
  "":{t:"Ustawienia",groups:[
    {h:"Postęp i synchronizacja",items:[{go:"sync",val:()=>syncOn()?"Włączona":"Wyłączona"},{go:"bk"}]},
    {h:"Wygląd",items:[{go:"wyglad",val:()=>({system:"Automatyczny",light:"Jasny",dark:"Ciemny"})[S.theme]||"Automatyczny"},{go:"tlo",val:()=>(BGS.find(x=>x[0]===S.bg)||BGS[0])[1]},
      {go:"menu"}]},
    {h:"Na dziś",items:[{go:"dzf",val:()=>S.dailyN+" słówek"},{go:"dzo",val:()=>S.odmKind==="train"?"Trening":"Zwykła"},{go:"dzn",val:()=>S.newsN+" dziennie"},{go:"dzs",val:()=>({pen:"Kartka A4",kbd:"W aplikacji",paper:"Na kartce"})[S.slMode]||""},{go:"motyw"},{go:"dzadv",val:()=>histDays()+" dni"},{go:"przyp",val:()=>S.notif&&ntSlots().length?ntSlots().length+"× dziennie":"Wyłączone"}]},
    {h:"Nauka",items:[{go:"fisz"},{go:"cw"},{go:"gry"}]},
    {h:"Pisanie",items:[{go:"typ"},{go:"pismo"}]},
    {h:"Głos i wymowa",items:[{go:"tts",val:()=>S.voice==="piper"&&lkOn()?"Naturalny":"Syntezator"},{s:"sound",l:"Dźwięki",ic:["sound","#FF3B30"]},{s:"haptics",l:"Wibracje",ic:["vib","#FF9500"]}]},
    {h:"Więcej",items:[{go:"ai",val:()=>aiOn()?"Włączony":"Wyłączony"},{go:"adv"}]}]},
  wyglad:{t:"Motyw",ic:"moon",c:"#A2845E",up:"",groups:[
    {items:[{r:"theme",o:[["system","Automatyczny"],["light","Jasny"],["dark","Ciemny"]]}]},
    {h:"Data na górze",items:[{seg:"dateLang",o:[["ru","Po rosyjsku"],["pl","Po polsku"]]},{seg:"dateNum",o:[["both","Cyframi i słownie"],["digits","Tylko cyframi"]]}],hi:"Data na ekranie Na dziś. • Słownie: pod datą, np. „двадцать восьмое ноября”. • Kreski akcentu pojawią się, gdy włączysz Akcenty."},
    {items:[{go:"tekst",val:()=>({s:"Mały",m:"Standard",l:"Duży",xl:"Bardzo duży",xxl:"Ogromny"})[S.textSize]||"Standard"},
      {s:"accents",l:"Akcenty",ic:["text","#FF9500"],d:"Kreska nad akcentowaną sylabą, np. тво́рчество. • Przy wpisywaniu akcentów nie piszesz."}]}]},
  tlo:{t:"Tło",ic:"image",c:"#30B0C7",up:"",groups:[
    {h:"Tło",hi:"Obraz pod menu z kółkami, zawsze przyciemniony. • „Moje zdjęcie” wybierasz z galerii. • „Pobierz obecne tło” zapisuje obraz do pliku (własne zdjęcie w zmniejszonej wersji).",items:[{html:()=>bgPicker()+(bgPhoto()?`<button type="button" class="irow" data-act="photo"><span class="lb" style="color:var(--accent)">Zmień moje zdjęcie</span>${icon("chev","chv")}</button>`:"")+(bgCur()?`<button type="button" class="irow" data-act="bgsave"><span class="lb" style="color:var(--accent)">Pobierz obecne tło</span>${icon("download","chv")}</button>`:"")}]},
    {h:"Przyciemnienie",when:()=>S.bg&&S.bg!=="none",items:[{seg:"bgDim",o:[["n","Prawie wcale"],["l","Lżej"],["m","Średnio"],["h","Mocniej"]]}]},
    {h:"Rozmycie zdjęcia",when:()=>S.bg==="photo",items:[{seg:"bgBlur",o:[["n","Bez"],["s","Lekkie"],["m","Średnie"],["h","Mocne"]]}]},
    {h:"Gdzie tło",when:()=>S.bg&&S.bg!=="none",items:[{r:"bgWhere",o:[["start","Ekran startowy","Pełne tło pod kołem „Начать” i w menu z kółkami. Inne ekrany mają czysty papier."],["soft","Start i delikatnie wszędzie","Na innych ekranach tło mocno przygaszone."],["all","Wszędzie","To samo tło pod każdym ekranem."]]}]},
    ],
    after:()=>applyBg(),
    acts:{bg:b=>{const v=b.dataset.v,re=()=>{const y=scrollY;settingsView("tlo");scrollTo(0,y)};
        if(v==="photo"&&!bgPhoto()){bgPick(re);return}
        S.bg=v;saveSettings();applyBg();buzz(6);re()},
      bgsave:()=>bgSave(),photo:()=>bgPick(()=>{const y=scrollY;settingsView("tlo");scrollTo(0,y)})}},
  tekst:{t:"Rozmiar tekstu",ic:"textsize",c:"#007AFF",up:"wyglad",groups:[
    {items:[{r:"textSize",o:[["s","Mały"],["m","Standard"],["l","Duży"],["xl","Bardzo duży"],["xxl","Ogromny"]]}]},
    {h:"Podgląd",items:[{html:()=>`<div class="irow static"><span class="lb"><span lang="ru" class="ru" style="font-weight:600">${ruH("суд приговорил обвиняемого")}</span><small>sąd skazał oskarżonego</small></span></div>`}]}]},
  motyw:{t:"Seria i motywacja",ic:"star",c:"#FFCC00",up:"",groups:[
    {items:[{s:"celebrate",l:"Konfetti po zestawie",d:"Po talii albo zestawie. • Złote, gdy nie było błędu."},
      {s:"showStreak",l:"Seria dni",d:"Licznik dni z rzędu w menu i w „Na dziś”. • Jeden opuszczony dzień w tygodniu nie przerywa serii."}]},
    {h:"Do serii trzeba zrobić",items:[{s:"streakFisz",l:"Fiszki dnia"},{s:"streakOdm",l:"Odmianę dnia"},{s:"streakNews",l:"Newsy dnia"},{s:"streakSluch",l:"Słuchanie dnia"}],f:"Dzień liczy się do serii, gdy zrobisz wszystkie zaznaczone."}]},
  menu:{t:"Menu i kółka",ic:"grid",c:"#007AFF",up:"",groups:[
    {h:"Kółka w menu",items:[{html:()=>ordRows("order1",{"sec:S":"Studia","sec:N":"Nauka","files":"Moje pliki"})}],f:"Strzałki zmieniają kolejność, przełącznik chowa kółko."},
    {h:"Kółka w „Nauka”",items:[{html:()=>ordRows("orderN",{"gry":"Gry","g:Gramatyka":"Gramatyka","daily":"Na dziś"})}]},
    ],
    acts:{up:b=>ordMove(b,-1),down:b=>ordMove(b,1),vis:b=>{const k=b.dataset.k,on=S[k]===false;S[k]=on;b.setAttribute("aria-checked",on);saveSettings();buzz(6)}}},
  fisz:{t:"Fiszki",ic:"cards",c:"#FF9500",up:"",groups:[
    {h:"Po stuknięciu karty",items:[{r:"flip",o:[["flip","Karta się obraca"],["below","Tłumaczenie pod słowem"]]}]},
    {items:[{s:"ctxCard",l:"Zdanie na odwrocie",d:"Pod tłumaczeniem zdanie z tym słowem, z lektorem."}]}]},
  cw:{t:"Ćwiczenia",ic:"ex",c:"#34C759",up:"",groups:[
    {h:"Odpowiadanie",items:[{r:"ansMode",o:[["click","Klikanie","Wybierasz formę albo układasz zdanie z kafelków, bez klawiatury."],["type","Wpisywanie","Wpisujesz odpowiedź jak na kolokwium."]]}]},
    {h:"Przy jednym słowie",items:[{r:"pickMode",o:[["mix","Na zmianę"],["form","Cała forma","Np. стола / столу / столом."],["end","Końcówka","Np. стол + -а / -у / -ом."]]}]},
    {h:"Pomoce",items:[{s:"tileFakes",l:"Fałszywe kafelki",d:"Wśród kafelków są podobne formy-pułapki."},{s:"exRule",l:"Reguła przy błędzie"},{s:"exSelf",l:"„Umiałem / Nie umiałem”",d:"Po „Pokaż odpowiedź” sam oceniasz, czy umiałeś."},{s:"drillOn",l:"Trening losowy"},{s:"exKbd",l:"Rosyjska klawiatura w aplikacji",d:"Klawiatura ЙЦУКЕН w aplikacji. Nie musisz instalować rosyjskiej w telefonie."}]},
    {h:"Sprawdzian",items:[{s:"exam",l:"Sprawdzian",d:"Losowe zadania bez podpowiedzi, wynik na końcu. • Karta na początku Ćwiczeń."},{r:"examLen",o:[["10","10 zadań"],["20","20 zadań"],["30","30 zadań"]]}]}]},
  dzf:{t:"Fiszki dnia",ic:"cards",c:"#FF9500",up:"",groups:[
    {h:"Fiszki dnia",items:[{r:"dailyN",o:[["10","10 słówek"],["25","25 słówek"],["40","40 słówek"]]}],f:"Zmiana działa od jutra."}]},
  dzo:{t:"Odmiana dnia",ic:"words",c:"#AC8E68",up:"",after:k=>{if(k==="odmKind"||k==="odmCases"){const y=scrollY;settingsView("dzo");scrollTo(0,y)}},groups:[
    {h:"Odmiana dnia – tryb",hi:"Zwykła: 10 zdań, odmieniasz rzeczownik z przymiotnikiem. • Trening przypadków: najpierw rozpoznajesz przypadek (i powód), potem odmieniasz. Błędy wracają jeszcze tego dnia i po 1, 3 i 7 dniach, a pod zadaniem widać statystyki przypadków. • Zmiana trybu przed pierwszą odpowiedzią daje nowe zdania na dziś.",
      items:[{r:"odmKind",o:[["std","Zwykła"],["train","Trening przypadków"]]}]},
    {h:"Trening – kroki w zdaniu",when:()=>S.odmKind==="train",items:[{r:"odmSteps",o:[["case","Przypadek, potem forma","Stukasz przypadek, widzisz powód, potem odmieniasz."],["reason","Przypadek, powód i forma","Do tego wskazujesz powód: przyimek, czasownik, нет, przynależność."],["form","Tylko forma","Odmieniasz od razu, po odpowiedzi widzisz przypadek i powód."]]}]},
    {h:"Trening – przypadki",when:()=>S.odmKind==="train",items:[{r:"odmCases",o:[["all","Wszystkie wymieszane"],["pick","Wybrane"],["auto","Więcej tych, w których się mylisz","Liczone ze statystyk pod Odmianą dnia."]]}]},
    {h:"Trening – wybrane przypadki",when:()=>S.odmKind==="train"&&S.odmCases==="pick",hi:"Zaznacz co najmniej jeden. • Mianownika nie ma, bo to forma podstawowa.",items:["Dopełniacz","Celownik","Biernik","Narzędnik","Miejscownik"].map((l,i)=>({s:"odmC"+(i+1),l}))},
    {h:"Odmiana dnia – poziom",items:[{r:"odmLevel",o:[["easy","Łatwiejszy","Krótkie zdania, tylko liczba pojedyncza."],["hard","Trudniejszy","Dłuższe zdania, rzadsze przyimki (без, благодаря, на фоне…), liczba mnoga."]]}],f:"Po zmianie poziomu dostajesz nowe zdania na dziś."},
    {h:"Odmiana dnia – tłumaczenie",hi:"Pod zdaniem jest zasłonięty pasek. Stuknij go, żeby zobaczyć całe zdanie po polsku.",items:[{s:"odmPl",l:"Zdanie po polsku"}]},
    {h:"Odmiana dnia – odpowiadanie",items:[{r:"odmMode",o:[["click","Klikam formę","Wybierasz poprawną formę spośród kilku."],["type","Wpisuję końcówki","Dopisujesz końcówki przymiotnika i rzeczownika."]]}]}]},
  dzn:{t:"Newsy dnia",ic:"text",c:"#FF3B30",up:"",groups:[
    {h:"Ile dziennie",items:[{r:"newsN",o:[["1","1"],["3","3"],["5","5"]]}],hi:"Tyle newsów przeczytasz (Newsy dnia) i wysłuchasz (Słuchanie dnia), żeby zaliczyć dzień."},
    {h:"Zaliczenie",hi:"Ze słów oznaczonych ☆ powstają Fiszki z newsów dnia (na dole Newsów dnia). Zrobienie ich zalicza Newsy dnia. • Jeśli nic nie oznaczysz, wystarczy przeczytać wszystkie artykuły.",items:[{r:"nfDone",o:[["ok","Wszystkie na „Umiem”","Karty „Nie umiem” wracają, aż każdą będziesz umieć."],["seen","Każda karta raz","Wystarczy raz ocenić każdą kartę: „Umiem” albo „Nie umiem”."]]}]},
    {h:"Źródła",items:[{s:"srcSwoboda",l:"Radio Swoboda"},{s:"srcMeduza",l:"Meduza"}]}]},
  dzs:{t:"Słuchanie dnia",ic:"headphones",c:"#34C759",up:"",groups:[
    {h:"Notatka",items:[{r:"slMode",o:[["pen","Rysikiem na kartce A4","Przycisk kartki obok Play – piszesz rysikiem, lektor czyta (odtwarzacz na kartce). • „Rozpoznaj pismo” – odczytuje AI (gdy jest klucz AI) albo rozpoznawanie pisma Google. • Odczytany tekst możesz poprawić, potem porównanie z oryginałem. • Kartka zapisuje się w historii dnia."],["kbd","W aplikacji","Notatka w aplikacji. • Po pokazaniu tekstu newsa zaznaczy słowa, które trafiłeś."],["paper","Na kartce"]]}]},
    {h:"Ile dziennie",hi:"Te same co w Newsach dnia.",items:[{r:"newsN",o:[["1","1 news"],["3","3 newsy"],["5","5 newsów"]]}]},
    {items:[{s:"slCut",l:"Krótsze newsy",d:"Lektor czyta tylko początek artykułu, ok. 650 znaków (około minuty). • Wyłączone: czyta cały news. • Zmiana działa od kolejnych newsów."}]}]},
  przyp:{t:"Przypomnienia",ic:"bell",c:"#FF3B30",up:"",when:()=>!!window.AndroidNotif,groups:[
    {items:[{s:"notif",l:"Przypomnienia o nauce",ic:["bell","#FF3B30"]}],f:()=>ntPermNote()},
    {h:"Godziny",hi:"Stuknij godzinę, żeby ją zmienić. • Przypomnienie przychodzi tylko wtedy, gdy zostało coś z zadań dnia. • Android może je opóźnić o kilka minut, żeby oszczędzać baterię.",items:[{html:()=>[1,2,3].map(ntRow).join("")}]},
    {h:"W treści",hi:"Każda godzina ma inny tekst: pora dnia, dzień tygodnia, seria, co zostało. • Teksty, przysłowia i ciekawostki nie powtarzają się, dopóki się nie skończą. • Bez internetu albo świeżej prognozy powiadomienie pomija pogodę.",items:[
      {s:"ntWeather",l:"Pogoda w Krakowie",d:"Tekst dopasowany do pogody, z rosyjskim słówkiem (дождь, снег…). • Prognoza z internetu (Open-Meteo), tylko na najbliższe 2 doby."},{s:"ntWord",l:"Słowo dnia"},
      {s:"ntProv",l:"Przysłowia i powiedzonka",d:"Rosyjskie przysłowie z polskim odpowiednikiem."},{s:"ntFact",l:"Ciekawostki",d:"Język, kultura, historia i geografia Rosji."},
      {s:"ntAkt",l:"Aktualne: gospodarka i polityka",d:"Krótkie fakty z datą (np. stopa procentowa, wybory) zamiast części ciekawostek. • Nieaktualne znikają."}]},
    {h:"Dźwięk",hi:"Po wybraniu usłyszysz dźwięk. • Głośność ustawiasz w telefonie (głośność powiadomień).",items:[{r:"ntSound",o:[["dzwonek","Miękki dzwoneczek","Dwie ciepłe nuty w górę."],["marimba","Marimba","Trzy krótkie drewniane nuty."],["struna","Struna","Dwa szarpnięcia struny, jak na bałałajce."]]}]},
    {items:[{html:()=>`<button type="button" class="irow" data-act="test"><span class="lb" style="color:var(--accent)">Wyślij próbne powiadomienie</span>${icon("bell","chv")}</button>`}]}],
    after:k=>{if(/^ntOn\d$/.test(k)){const i=$(`input.ntime[data-i="${k.slice(4)}"]`);if(i)i.disabled=!S[k]}
      if(k==="notif"){if(S.notif)ntAsk(true);const f=$("#ntperm");if(f)f.outerHTML=ntPermNote()}
      if(k==="ntWeather"&&S.ntWeather)wxRefresh();if(k==="ntSound")ntSoundPlay();ntSync(true)},
    acts:{test:()=>loadNt(()=>{const m=ntSample();try{if(AndroidNotif.setSound)AndroidNotif.setSound(ntSnd());AndroidNotif.test(m.ti,m.b)}catch(e){}toast("Wysłane. Zobacz u góry ekranu","info")}),perm:()=>ntAsk(true)},
    bind:app=>{app.querySelectorAll("input.ntime").forEach(inp=>{inp.onclick=e=>e.stopPropagation();
      inp.onchange=()=>{if(!/^\d\d?:\d\d$/.test(inp.value))return;const i=inp.dataset.i;S["ntT"+i]=inp.value;saveSettings();const l=inp.closest(".irow").querySelector(".lb");if(l)l.textContent=ntPhaseName(inp.value);buzz(6);ntSync(true)}})}},
  dzadv:{t:"Historia i zapas offline",ic:"calendar",c:"#8E8E93",up:"",groups:[
    {h:"Zapas newsów na offline",hi:"Z internetem dostajesz najświeższe newsy. • Bez sieci aplikacja zapyta, czy użyć zapasu. • Codziennie przy starcie najstarsze newsy z zapasu wymieniają się na nowe.",items:[{r:"offDays",o:[["7","7 dni"],["14","14 dni"],["30","30 dni"]]}],f:()=>{setTimeout(()=>{poolFill(true);poolInfo(i=>{const p=document.getElementById("poolst");if(p)p.textContent=poolText(i)+(i.n?` (ok. ${i.kb<1024?i.kb+" KB":(i.kb/1024).toFixed(1).replace(".",",")+" MB"}).`:"")})},0);
      return `<span id="poolst"></span>`}},
    {h:"Historia dni",items:[{r:"histDays",o:[["7","7 dni"],["14","14 dni"],["30","30 dni"],["60","60 dni"]]}],f:"Tyle dni aplikacja pamięta zadania, newsy, słuchanie, fiszki i odmianę z wynikami. Starsze usuwa przy starcie. • Moje pliki zostają zawsze."},
    {h:"Kalendarz – jak daleko wstecz",items:[{r:"calDays",o:[["7","7 dni"],["14","14 dni"],["30","30 dni"],["60","60 dni"]]}],hi:"Kalendarz 📅 jest w karcie serii w „Na dziś” i na dole Newsów, Słuchania i Odmiany. • Sięga najwyżej tak daleko jak historia dni.",f:()=>calDays()<(+S.calDays||30)?`Teraz najwyżej ${calDays()} dni.`:""}]},
  gry:{t:"Gry",ic:"play",c:"#FF2D55",up:"",groups:[
    {h:"Gra: Imiesłowy",items:[{html:()=>gqSetRows("im")}]},
    {h:"Gra: Rozkaz",items:[{html:()=>gqSetRows("rz")}],hi:"Zakres zadań wybierasz na ekranie gry. • Zdanie po polsku: pod rosyjskim zdaniem jest zasłonięty pasek, stuknij go, żeby zobaczyć tłumaczenie. • Zadania od AI wymagają klucza (Asystent AI)."}],
    acts:{gqs:b=>{const k=b.dataset.k,c=store.get("gq:"+k+":cfg",{})||{};if(b.dataset.f==="ai")c.ai=!gqCfg(k).ai;else if(b.dataset.f==="pl")c.pl=!gqCfg(k).pl;else c.mode=b.dataset.v;store.set("gq:"+k+":cfg",c);buzz(6);const y=scrollY;settingsView("gry");scrollTo(0,y)}}},
  typ:{t:"Klawiatura",ic:"keyboard",c:"#30B0C7",up:"",groups:[
    {h:"Sprawdzanie",items:[{r:"typeStrict",o:[["0","Pobłażliwe","ё = е, wielkość liter bez znaczenia, interpunkcja wpisuje się sama."],["1","Ścisłe","Każdy znak musi się zgadzać."]]}]}]},
  pismo:{t:"Pismo ręczne",ic:"pen",c:"#00A6A0",up:"",groups:[
    {h:"Wzór pisma",items:[{r:"hwStyle",o:[["school","Szkolne (прописи)"],["adult","Dorosłe","Swobodniejsze i mniej pochylone."]]}]},
    {h:"Tryby",items:[{s:"hwTrace",l:"Po wzorze"},{s:"hwCopy",l:"Obok wzoru"},{s:"hwMem",l:"Z pamięci"}]},
    {h:"Wielkość liter – ćwiczenia",items:[{r:"hwSize",o:[["s","Mała"],["m","Średnia"],["l","Duża"]]}]},
    {h:"Kartka A4",items:[{r:"hwPaper",o:[["propisi","Liniatura прописи"],["lines","W linie"],["grid","W kratkę"],["blank","Czysta"]]},{r:"hwKSize",o:[["s","Małe litery"],["m","Średnie litery"],["l","Duże litery"]]},
      {s:"hwKFull",l:"Na cały ekran",d:"Chowa paski telefonu na czas pisania. • Gdy piszesz rysikiem, strona zajmuje całą szerokość, a przewijasz palcem."},
      {s:"hwKGuard",l:"Ochrona przed przypadkowym dotknięciem",d:"Gdy rysik jest przy ekranie, przyciski nie reagują na dłoń ani palce. • Duży dotyk (dłoń) nigdy nie wciska przycisków."},
      {s:"hwSave",l:"Zapisuj kartki w Moich plikach",d:"Kartka trafia do Moich plików. • Możesz do niej wrócić albo zapisać jako obrazek."}]}]},
  tts:{t:"Lektor",ic:"speaker",c:"#A2845E",up:"",groups:[
    {h:"Głos lektora",hi:"Naturalny: sieć neuronowa w telefonie, brzmi jak człowiek i działa bez internetu. • Pobierasz raz silnik (ok. 29 MB) i głos (ok. 63 MB), najlepiej przez Wi-Fi. • Pierwsze czytanie po uruchomieniu trwa chwilę dłużej. • Syntezator telefonu: głos systemowy.",
      items:[{r:"voice",o:[["piper","Naturalny (w telefonie)"],["sys","Syntezator telefonu"]]}]},
    {h:"Naturalny głos",when:()=>S.voice==="piper"&&!!LK(),items:[{html:()=>lkRows()}],f:()=>LK_FAIL?"Naturalny głos nie uruchomił się na tym urządzeniu. Czyta syntezator telefonu.":LK().hasVoice(S.pvoice)?"":"Wybierz głos, żeby go pobrać. Do tego czasu czyta syntezator telefonu."},
    {h:"Tempo lektora",items:[{r:"ttsRate",o:[["s","Wolno"],["n","Normalnie"],["f","Szybko"]]}]},
    {h:"Bez czekania",when:()=>lkOn(),hi:"Aplikacja nagrywa w tle i trzyma nagrania w telefonie, więc stuknięcie czyta od razu, także bez internetu. • Za pierwszym razem nagrywa całe słownictwo (ok. 3 godziny mowy, 35 MB). Trwa to dłużej i wznawia się przy każdym uruchomieniu. • Otwarte tematy: potem przy starcie nagrywa treści dnia i tematy, które otwierasz. • Wszystko: przy każdym starcie dogrywa, czego brakuje. • Nagrania, których już nie użyje (stare newsy, inny głos albo tempo), usuwa sama.",
      items:[{seg:"lkPrep",o:[["topic","Otwarte tematy"],["all","Wszystko"]]},{html:()=>`<div class="irow static"><span class="lb"><small id="lkst">${lkStatus()}</small></span></div>`,l:"Gotowe nagrania"},
        {html:()=>`<button type="button" class="irow" data-act="lkall"><span class="lb" style="color:var(--accent)">Nagraj wszystko teraz</span></button><button type="button" class="irow" data-act="lkwipe"><span class="lb" style="color:var(--bad)">Usuń nagrania</span></button>`,l:"Nagraj wszystko teraz"}]},
    {h:"Długie teksty",when:()=>lkOn(),hi:"Od pierwszego zdania: czytanie startuje od razu, a dalsze zdania nagrywają się w trakcie. • Cały tekst wcześniej: teksty i newsy nagrywają się w całości z wyprzedzeniem (zajmują więcej miejsca).",
      items:[{seg:"lkLong",o:[["first","Od pierwszego zdania"],["whole","Cały tekst wcześniej"]]}]},
    {items:[{html:()=>`<button type="button" class="irow" data-act="tts"><span class="lb" style="color:var(--accent)">Posłuchaj: <span lang="ru">Добрый день</span></span>${icon("speaker","chv")}</button>`}],f:()=>ttsOfflineNote()}],
    after:k=>{if(k==="voice"){const y=scrollY;settingsView("tts");scrollTo(0,y)}if(k==="lkPrep"||k==="lkLong"||k==="ttsRate")lkPrepStart()},
    acts:{tts:b=>ttsTap("test","Добрый день",b),lkall:()=>{try{localStorage.removeItem("glos:all")}catch(e){}lkPrepStart();toast("Nagrywam wszystko w tle. Możesz dalej korzystać z aplikacji","info")},
      lkwipe:()=>confirmSheet("Usunąć gotowe nagrania?","Głos zostaje. • Słowa nagrają się znowu, przy stuknięciu i w tle.","Usuń",()=>{LK().wipe().then(()=>{try{localStorage.removeItem("glos:all")}catch(e){}const el=document.getElementById("lkst");if(el)el.innerHTML=lkStatus();toast("Usunięto nagrania","info")})}),lkpick:b=>lkPick(b.dataset.v),lksample:b=>lkSample(b.dataset.v,b),lkdel:()=>confirmSheet("Usunąć pobrane głosy?","Zwolni to ok. "+Math.round((LK().RT_KB+LK().VOICE_KB*LK().have().filter(x=>/^v:/.test(x)).length)/1024)+" MB. • Czytać będzie syntezator telefonu.","Usuń",async()=>{for(const x of LK().have())if(/^v:/.test(x))await LK().remove(x.slice(2));const y=scrollY;settingsView("tts");scrollTo(0,y)},true)}},
  adv:{t:"Zaawansowane",ic:"sliders",c:"#8E8E93",up:"",after:k=>{if(k==="hz")setTimeout(()=>{if(VIEW==="settings"&&SET_PG==="adv"){const y=scrollY;settingsView("adv");scrollTo(0,y)}},600)},groups:[
    {h:"Dodatki",items:[{s:"games",l:"Gry ze słówek",d:"„Który nie pasuje?” i „Do której grupy?” w Słówkach."},{s:"txTasks",l:"Zadania do tekstów",d:"Ogólny sens, prawda / fałsz i „Znajdź w tekście” pod tekstami."},{s:"umiem",l:"„Już umiem” i samoocena"},{s:"ldBar",l:"Pasek ładowania",d:"Pasek postępu i opis etapu na dole ekranu powitania."}]},
    {h:"Płynność",when:()=>hzMax()>60,items:[{r:"hz",o:[["max","Najwyższa – "+hzMax()+" Hz","Animacje i przewijanie tak płynne, jak pozwala ekran. • Zużywa trochę więcej baterii."],["60","60 Hz","Oszczędza baterię."]]}],f:()=>{let n=0;try{n=AndroidHz.now()}catch(e){}return n?"Teraz: "+n+" Hz.":""}},
    {h:"Plik z kopią",hi:"Postęp zapisuje się sam w pliku, który wskażesz w telefonie, np. w Dokumentach. • Jest w nim wszystko z Kopii postępu: fiszki, słowa i zapisane newsy, Moje pliki, kalendarz. • Plik zostaje po odinstalowaniu aplikacji. Po ponownej instalacji wybierz „Połącz z istniejącym plikiem” i wczytaj postęp.",items:[{html:()=>KP()?(kpName()?`<div class="irow static"><span class="lb">${esc(kpName())}<small>${kpStatus()}</small></span></div><button type="button" class="irow hasic" data-act="kpnow">${sq("share","#34C759")}<span class="lb">Zapisz teraz</span>${icon("chev","chv")}</button><button type="button" class="irow" data-act="kpoff"><span class="lb" style="color:var(--bad)">Odłącz plik</span></button>`:`<button type="button" class="irow hasic" data-act="kpnew">${sq("folder","#34C759")}<span class="lb">Utwórz nowy plik</span>${icon("chev","chv")}</button><button type="button" class="irow hasic" data-act="kplink">${sq("download","#007AFF")}<span class="lb">Połącz z istniejącym plikiem</span>${icon("chev","chv")}</button>`):`<div class="irow static"><span class="lb"><small>Automatyczny plik działa w aplikacji na Androida. Tutaj zapisuj postęp ręcznie w „Kopia postępu”.</small></span></div>`}]},
    {h:"Przenoszenie ustawień",hi:"Zapisz ustawienia do pliku i wczytaj go w Slovo na innym urządzeniu. • Postępu (fiszki, wyniki) to nie przenosi, do tego służy Kopia postępu.",items:[{html:()=>`<button type="button" class="irow hasic" data-act="setout">${sq("share","#34C759")}<span class="lb">Zapisz ustawienia do pliku</span>${icon("chev","chv")}</button><button type="button" class="irow hasic" data-act="setin">${sq("download","#007AFF")}<span class="lb">Wczytaj ustawienia z pliku</span>${icon("chev","chv")}</button>${store.get("setbk:prev",null)?`<button type="button" class="irow hasic" data-act="setundo">${sq("reset","#FF9500")}<span class="lb">Cofnij wczytanie ustawień</span>${icon("undo","chv")}</button>`:""}`}]},
    {items:[{html:()=>`<button type="button" class="irow" data-act="reset"><span class="lb" style="color:var(--bad)">Przywróć ustawienia domyślne</span></button>`}]},
    {h:"Informacje",items:[{html:()=>`<div class="irow static"><span class="lb"><small>Słownik w newsach: Wikisłownik (pl.wiktionary.org), CC BY-SA 4.0. Tłumaczenie z internetu: Tłumacz Google (szybkie), MyMemory (zapas), z kluczem – Gemini. Artykuły pobierają się z Radia Swoboda i Meduzy tylko na tym urządzeniu. Wzory pisma: Marck Script (Denis Masharov) i Bad Script, SIL Open Font License 1.1. Czcionki PT Serif (ParaType) i Onest, SIL Open Font License.</small></span></div>`}]}],
    acts:{kpnew:()=>kpNew(),kplink:()=>kpLink(),kpoff:()=>kpOff(),kpnow:()=>{kpWrite(true);toast("Zapisano kopię w pliku")},setout:()=>setOut(),setin:()=>setIn(),setundo:()=>confirmSheet("Cofnąć wczytanie ustawień?","Wrócą ustawienia sprzed ostatniego wczytania pliku.","Cofnij",()=>{const p=store.get("setbk:prev",null);if(p&&setApply(p,false)){store.del("setbk:prev");setDone("Przywrócono poprzednie ustawienia")}},true),reset:()=>confirmSheet("Przywrócić ustawienia domyślne?","Ustawienia wrócą do stanu z pierwszego uruchomienia. • Postęp, fiszki i wyniki zostają.","Przywróć",()=>{S=Object.assign({},DEFAULTS,{v29:true,v31:true,v41:true,v51:true,v511:true});saveSettings();applyLook();applyAccent();try{typing().setStrict(true)}catch(e){}toast("Przywrócono ustawienia domyślne");setTimeout(()=>settingsView("adv"),250)},true)}},
  ai:{t:"Asystent AI",ic:"spark",c:"#AC8E68",up:"",groups:[
    {h:"Klucz Gemini",hi:"Darmowy klucz od Google. AI łączy się prosto z telefonu, bez serwera. • Jak zdobyć: „Otwórz Google AI Studio” → zaloguj się kontem Google → „Create API key” → skopiuj klucz i wklej tutaj. • Darmowy limit wystarcza do nauki. Gdy się wyczerpie, AI wraca po chwili. • Klucz zostaje w telefonie, a z synchronizacją przechodzi na inne urządzenia.",
      items:[{html:()=>`<div class="irow static aifld"><label class="lb" for="aigkey">Klucz</label><input id="aigkey" class="aiin" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="AIza…" value="${esc(aiCfg().gkey)}"></div>
        <button type="button" class="irow hasic" data-act="aistudio">${sq("key","#4285F4")}<span class="lb">Otwórz Google AI Studio</span>${icon("chev","chv")}</button>
        <button type="button" class="irow hasic" data-act="aitest">${sq("check","#34C759")}<span class="lb">Sprawdź klucz</span>${icon("chev","chv")}</button>`}],f:()=>`<span id="aist">${aiSt()}</span>`},
    {h:"Gdzie pomaga AI",hi:"Rozmowa po rosyjsku: Nauka → Gry. • Zadania od AI: przełącznik w ustawieniach Gry: Imiesłowy i Gry: Rozkaz. • Odczyt pisma w Słuchaniu dnia. • AI może się pomylić.",
      items:[{s:"aiTr",l:"Tłumaczenia",d:"Słowa i zdania spoza słownika (Newsy, Słuchanie) tłumaczy AI. • Gdy AI nie odpowie, tłumaczy zwykły tłumacz z internetu."},
        {s:"aiWhy",l:"„Wyjaśnij” przy błędzie",d:"Przycisk pod złą odpowiedzią w ćwiczeniach, sprawdzianach i grach. • AI wyjaśnia po polsku, dlaczego jest źle, i daje podobny przykład."}]}],
    acts:{aistudio:()=>openExt("https://aistudio.google.com/apikey"),
      aitest:async b=>{aiSaveIn();const f=$("#aist");if(!aiOn()){toast("Wklej klucz z Google AI Studio","info");return}b.disabled=true;if(f)f.textContent="Sprawdzam…";
      try{const t=await aiAsk([{role:"user",content:"Ответь одним словом: привет"}],{max:20,timeout:30000});if(f)f.textContent="Działa. Odpowiedź AI: "+t.slice(0,60);toast("AI działa","")}
      catch(e){if(f)f.textContent=aiErr(e);toast(aiErr(e),"alert")}b.disabled=false}},
    bind:app=>{app.querySelectorAll("input.aiin").forEach(i=>{i.onclick=e=>e.stopPropagation();i.onchange=i.onblur=()=>{aiSaveIn();const f=$("#aist");if(f)f.textContent=aiSt()}})}},
  sync:{t:"Synchronizacja",ic:"share",c:"#5AC8FA",up:"",groups:[
    {h:"Google Drive",hi:"Ten sam postęp i te same zadania dnia na telefonie, tablecie i w wersji z GitHuba. • Dane leżą w ukrytym folderze aplikacji na Twoim Dysku Google. Slovo nie widzi innych plików. • Synchronizacja działa przy starcie, po zmianach i przy wyjściu. • Ustawienia przenosisz osobno (Zaawansowane).",
      items:[{html:()=>`<div class="irow static"><span class="lb"><small>${syncStatus()}</small></span></div>`+(syncOn()?`<button type="button" class="irow hasic" data-act="now">${sq("reset","#34C759")}<span class="lb">Synchronizuj teraz</span>${icon("chev","chv")}</button>${SY.err==="auth"&&(SYNC_DEV()||window.AndroidSync)?`<button type="button" class="irow hasic" data-act="on">${sq("share","#5AC8FA")}<span class="lb">Połącz ponownie</span>${icon("chev","chv")}</button>`:""}<button type="button" class="irow" data-act="off"><span class="lb" style="color:var(--bad)">Rozłącz to urządzenie</span></button>`
        :syncCfgOk()?`<button type="button" class="irow hasic" data-act="on">${sq("share","#5AC8FA")}<span class="lb">Połącz z Google Drive</span>${icon("chev","chv")}</button>`:"")}]}],
    acts:{on:()=>syncConnect(),now:async()=>{if(!window.AndroidSync&&!SY.tok&&!await syncToken(true)){toast("Nie udało się zalogować","alert");return}const f=$("#syncst");SY.busy=true;if(f)f.textContent="Synchronizuję…";SY.busy=false;const ok=await syncNow();toast(ok?"Zsynchronizowano":"Nie udało się zsynchronizować",ok?"":"alert")},
      off:()=>confirmSheet("Rozłączyć synchronizację?","To urządzenie przestanie się synchronizować. • Postęp w nim zostaje. • Dane na Dysku Google zostają dla innych urządzeń.","Rozłącz",()=>syncDisconnect(),true)}},
  bk:{t:"Kopia postępu",ic:"share",c:"#34C759",up:"",groups:[
    {items:[{html:()=>`<button type="button" class="irow hasic" data-act="out">${sq("share","#34C759")}<span class="lb">Zapisz kopię</span>${icon("chev","chv")}</button><button type="button" class="irow hasic" data-act="in">${sq("download","#007AFF")}<span class="lb">Wczytaj kopię</span>${icon("chev","chv")}</button>${store.get("backup:prev",null)?`<button type="button" class="irow hasic" data-act="undo">${sq("reset","#FF9500")}<span class="lb">Cofnij wczytanie</span>${icon("undo","chv")}</button>`:""}`}],
      hi:"Postęp jest tylko w tym urządzeniu. • Kopia przenosi cały postęp: fiszki, ćwiczenia, Moje pliki, słowa z newsów, newsy i słuchanie, serię i kalendarz. • Zapisz ją do pliku (np. na Dysk Google) i wczytaj na nowym telefonie. • Ustawienia przenosisz osobno: Zaawansowane › Przenoszenie ustawień.",h:"Kopia"}],
    acts:{out:()=>backupOut(),in:()=>{location.hash="ustawienia/kopia"},undo:()=>confirmSheet("Przywrócić postęp sprzed wczytania kopii?","Wróci stan z chwili przed ostatnim wczytaniem kopii.","Przywróć",()=>{const p=store.get("backup:prev",null);if(p&&p.data&&restoreData(p.data,false))histReplace(p.hist,()=>{toast("Przywrócono");setTimeout(()=>{location.hash="";location.reload()},700)})},true)}}
};
/* 8.57: ustawienia gier (te same co na ekranie gry) */
function gqSetRows(k){const c=gqCfg(k);
  return [["click","Klikam odpowiedź"],["type","Wpisuję odpowiedź"]].map(([v,l])=>`<div class="irow" role="radio" tabindex="0" data-act="gqs" data-k="${k}" data-v="${v}" aria-checked="${c.mode===v}"><span class="lb">${l}</span>${icon("check","tick")}</div>`).join("")+
    `<div class="irow static" data-act="gqs" data-k="${k}" data-f="pl"><span class="lb">Zdanie po polsku</span><span class="switch" role="switch" tabindex="0" aria-checked="${c.pl}" aria-label="Zdanie po polsku"><span class="tr"></span></span></div>`+
    `<div class="irow static" data-act="gqs" data-k="${k}" data-f="ai"><span class="lb">Zadania od AI</span><span class="switch" role="switch" tabindex="0" aria-checked="${c.ai}" aria-label="Zadania od AI"><span class="tr"></span></span></div>`}
/* kolejność i widoczność kółek */
function ordRows(k,names){const o=menuOrder(k,true);
  return o.map((x,i)=>`<div class="irow static"><span class="ord"><button type="button" data-act="up" data-k="${k}" data-x="${esc(x)}" aria-label="Wyżej: ${esc(names[x])}"${i===0?" disabled":""}>${icon("up")}</button><button type="button" data-act="down" data-k="${k}" data-x="${esc(x)}" aria-label="Niżej: ${esc(names[x])}"${i===o.length-1?" disabled":""}>${icon("down")}</button></span>
    <span class="lb">${esc(names[x]||x)}</span><span class="switch" role="switch" tabindex="0" data-act="vis" data-k="${MENU_VIS[x]}" aria-checked="${S[MENU_VIS[x]]!==false}" aria-label="Pokaż: ${esc(names[x])}"><span class="tr"></span></span></div>`).join("")}
function ordMove(b,d){const k=b.dataset.k,x=b.dataset.x,o=menuOrder(k,true),i=o.indexOf(x),j=i+d;if(i<0||j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];S[k]=o;saveSettings();buzz(6);
  const y=scrollY;settingsView("menu");scrollTo(0,y)}

/* ---------- Kopia postępu: cały zapis aplikacji jako tekst (udostępnij / wklej) ---------- */
const BK_TAG="ROSYJSKI-KOPIA";
/* 8.32: kopia = cały postęp: fiszki, ćwiczenia, Moje pliki (zapisane, kartki, zestawy), słowa z newsów, newsy i słuchanie, seria i kalendarz (IndexedDB).
   Poza kopią: ustawienia (i zdjęcie tła), podpowiedzi, pamięć podręczna (zapas artykułów offline, pogoda) i zapasowe kopie */
const BK_SKIP=/^(kp:.*|backup:prev|setbk:prev|pool:.*|wx|proxy|sync:.*|nt:test|sl:ink|glos:ok)$/;
const notProgress=k=>BK_SKIP.test(k)||SET_KEYS.includes(k)||k.startsWith("hint:");
function backupObj(){const data={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!notProgress(k))data[k]=localStorage.getItem(k)}}catch(e){}return data}
function backupFull(cb){histAll(h=>cb({app:BK_TAG,v:2,date:new Date().toISOString(),data:backupObj(),hist:h}))}
function backupOut(){backupFull(o=>{
  const txt=JSON.stringify(o),name="Slovo – kopia postępu "+new Date().toLocaleDateString("pl-PL"),file="slovo-kopia-"+new Date().toISOString().slice(0,10)+".json";
  /* Android – plik przez „Zapisz jako” (udostępnianie tekstem zawieszało się przy dużej kopii) */
  if(window.AndroidPick&&AndroidPick.saveFile){pickWait(A=>A.saveFile(file,txt),r=>{if(r==="ok")toast("Zapisano plik z kopią")});return}
  try{if(window.AndroidApp&&AndroidApp.share&&txt.length<200000){AndroidApp.share(txt,name);return}}catch(e){}
  try{if(navigator.share){const f=new File([txt],file,{type:"application/json"});
    if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:name}).catch(()=>{});return}}}catch(e){}
  try{const a=document.createElement("a"),u=URL.createObjectURL(new Blob([txt],{type:"application/json"}));a.href=u;a.download=file;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("Zapisano plik z kopią")}catch(e){toast("Nie udało się zapisać kopii","alert")}})}
/* kalendarz: wczytanie zastępuje całą historię dni (null = bez zmian) */
function histReplace(list,cb){if(!Array.isArray(list)){cb();return}const ok=list.filter(r=>r&&typeof r.day==="number");
  histTx("readwrite",(os,ls)=>{if(os){os.clear();ok.forEach(r=>os.put(r));return null}Object.keys(ls).forEach(k=>delete ls[k]);ok.forEach(r=>{ls[r.day]=r})},()=>cb())}
function backupIn(){const AP=!!(window.AndroidPick&&AndroidPick.pickFile);
  const o=sheet(`<h2>Wczytaj kopię postępu</h2>
    <p>Wybierz plik z kopią albo wklej jej tekst (zaczyna się od <b>{"app":"${BK_TAG}"</b>). Obecny postęp w tym urządzeniu zostanie zastąpiony.</p>
    <textarea id="bktxt" class="bktxt" rows="5" placeholder="Wklej kopię tutaj" spellcheck="false" autocomplete="off"></textarea>
    ${AP?`<button type="button" class="btn bkpick" id="bkapick">${icon("folder")}<span id="bkfname">Wybierz plik z kopią</span></button>`:`<label class="btn bkpick">${icon("folder")}<span id="bkfname">Wybierz plik z kopią</span><input type="file" id="bkfile" accept=".json,application/json,text/plain" hidden></label>`}
    <div class="acts"><button type="button" class="btn" data-close>Anuluj</button><button type="button" class="btn danger" id="bkgo">Wczytaj</button></div>`,"Wczytaj kopię postępu");
  let picked=null;const pick=(t,nm)=>{picked=t;const ta=o.querySelector("#bktxt");ta.value="";ta.placeholder="Wybrano plik. Stuknij „Wczytaj”";o.querySelector("#bkfname").textContent=(nm||"Wybrano plik")+" ("+Math.max(1,Math.round(t.length/1024))+" KB)"};
  const ap=o.querySelector("#bkapick");if(ap)ap.onclick=()=>pickWait(A=>A.pickFile(),t=>{if(t!=null)pick(t)});
  const f=o.querySelector("#bkfile");if(f)f.onchange=()=>{const x=f.files[0];if(!x)return;x.text().then(t=>pick(t,x.name),()=>toast("Nie udało się odczytać pliku","alert"))};
  o.querySelector("#bkgo").onclick=()=>{
    const typed=o.querySelector("#bktxt").value,raw=typed.trim()?typed:picked||"",a=raw.indexOf("{"),b=raw.lastIndexOf("}");
    if(raw.includes(BK_TAG)&&(a<0||b<a)){toast("Kopia jest ucięta. Wklej ją w całości","alert");return}
    let d=null;try{d=JSON.parse(raw.slice(a,b+1))}catch(e){}
    if(!d&&raw.includes(BK_TAG)){toast("Kopia jest ucięta albo uszkodzona. Wklej ją w całości","alert");return}
    if(!d||d.app!==BK_TAG||!d.data||typeof d.data!=="object"||Array.isArray(d.data)){toast("To nie jest kopia postępu z tej aplikacji","alert");return}
    const keys=Object.keys(d.data).filter(k=>typeof d.data[k]==="string"),srs=keys.filter(k=>k.startsWith("srs:"));
    if(!keys.some(k=>!notProgress(k))){toast("W tej kopii nie ma postępu","alert");return}
    let umiem=0;srs.forEach(k=>{try{const s=JSON.parse(d.data[k]);umiem+=Object.values(s.pl||{}).filter(e=>Array.isArray(e)&&e[0]>0).length}catch(e){}});
    const when=d.date?new Date(d.date):null,whenS=when&&!isNaN(when)?when.toLocaleDateString("pl-PL")+" "+when.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"}):"nieznana data";
    const len=k=>{try{const v=JSON.parse(d.data[k]||"[]");return Array.isArray(v)?v.length:0}catch(e){return 0}},hd=Array.isArray(d.hist)?d.hist.length:0,
      more=[[len("saved"),"zapisany","zapisane","zapisanych"," w Moich plikach"],[len("hw:notes"),"kartka","kartki","kartek",""],[len("newsdeck"),"słowo","słowa","słów"," z newsów"],[hd,"dzień","dni","dni"," w kalendarzu"]].filter(x=>x[0]).map(([n,a,b,c,t])=>n+" "+plural(n,a,b,c)+t).join(", ");
    confirmSheet("Wczytać tę kopię?",`Kopia z ${whenS}: ${umiem} ${plural(umiem,"karta","karty","kart")} „Umiem” (PL → RU) w ${srs.length} ${plural(srs.length,"temacie","tematach","tematach")}${more?"; "+more:""}. Obecny postęp zostanie zastąpiony, ale możesz to cofnąć w Ustawieniach („Cofnij wczytanie”). • Ustawienia zostają bez zmian.`,"Wczytaj",()=>bkApply(d))};
}
function bkApply(d){
  backupFull(prev=>{
    if(!restoreData(d.data,true)){toast("Nie udało się wczytać kopii. Postęp się nie zmienił","alert");return}
    histReplace(d.hist,()=>{
      /* do cofnięcia: poprzedni postęp; kalendarz tylko, jeśli się zmieści w pamięci */
      const keep=h=>{try{localStorage.setItem("backup:prev",JSON.stringify({date:prev.date,data:prev.data,hist:h}));return true}catch(e){return false}};
      if(!keep(Array.isArray(d.hist)?prev.hist:undefined))keep(undefined);
      toast("Wczytano kopię");setTimeout(()=>{location.hash="";location.reload()},700)})})}
/* 10.8: plik z kopią w wybranym miejscu telefonu (Android) – zapisuje się sam po zmianach i zostaje po odinstalowaniu */
const KP=()=>!!(window.AndroidPick&&AndroidPick.keepWrite);
const kpName=()=>{try{return KP()?String(AndroidPick.keepName()||"").split(/[\/:]/).pop():""}catch(e){return ""}};
const kpGet=k=>{try{return localStorage.getItem("kp:"+k)}catch(e){return null}},kpSet=(k,v)=>{try{v==null?localStorage.removeItem("kp:"+k):localStorage.setItem("kp:"+k,v)}catch(e){}};
let KP_T=0,KP_DUE=false,KP_LAST="";
function kpWrite(force){KP_DUE=false;clearTimeout(KP_T);if(!kpName())return;
  backupFull(o=>{const body=JSON.stringify([o.data,o.hist]);if(!force&&body===KP_LAST)return;let r=-1;try{r=AndroidPick.keepWrite(JSON.stringify(o))}catch(e){}
    if(r===1){KP_LAST=body;kpSet("t",String(Date.now()));kpSet("err",null)}else if(r===-1){if(!kpGet("err"))toast("Nie udało się zapisać pliku z kopią","alert");kpSet("err","1")}kpRe()})}
function kpSoon(ms){if(!KP()||!kpName())return;KP_DUE=true;clearTimeout(KP_T);KP_T=setTimeout(kpWrite,ms||8000)}
const kpRe=()=>{if(VIEW==="settings"&&SET_PG==="adv"){const y=scrollY;settingsView("adv");scrollTo(0,y)}};
function kpStatus(){const n=kpName();if(!n)return "";const t=+kpGet("t")||0;
  return kpGet("err")?"Ostatni zapis się nie udał. Połącz plik jeszcze raz.":t?"Zapisano "+new Date(t).toLocaleDateString("pl-PL")+" "+new Date(t).toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"})+".":"Czeka na pierwszy zapis."}
function kpNew(){backupFull(o=>pickWait(A=>A.keep("slovo-kopia.json",JSON.stringify(o)),r=>{if(r!=="ok")return;kpSet("t",String(Date.now()));kpSet("err",null);toast("Kopia będzie się zapisywać w tym pliku");kpRe()}))}
function kpLink(){pickWait(A=>A.link(),t=>{if(t==null)return;const raw=String(t).trim();kpSet("err",null);
  if(!raw){kpSet("t",null);kpWrite();toast("Kopia będzie się zapisywać w tym pliku");return}
  let d=null;try{d=JSON.parse(raw)}catch(e){}
  if(!d||d.app!==BK_TAG||!d.data||typeof d.data!=="object"||Array.isArray(d.data)){try{AndroidPick.keepClear()}catch(e){}kpRe();toast("To nie jest plik z kopią Slovo","alert");return}
  kpSet("t",d.date?String(Date.parse(d.date)||""):null);kpRe();
  const when=d.date?new Date(d.date):null,whenS=when&&!isNaN(when)?when.toLocaleDateString("pl-PL")+" "+when.toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"}):"nieznana data";
  confirmSheet("Wczytać postęp z pliku?",`W pliku jest kopia z ${whenS}. • „Wczytaj” zastąpi obecny postęp tym z pliku. • „Anuluj” zostawi obecny postęp i przy następnej zmianie zapisze go w tym pliku.`,"Wczytaj",()=>bkApply(d),true)})}
function kpOff(){confirmSheet("Odłączyć plik z kopią?","Plik zostaje w telefonie, ale Slovo przestanie go uzupełniać.","Odłącz",()=>{try{AndroidPick.keepClear()}catch(e){}kpSet("t",null);kpSet("err",null);clearTimeout(KP_T);KP_DUE=false;KP_LAST="";setTimeout(kpRe,0)},true)}
/* ======================================================================
   8.38 – SYNCHRONIZACJA przez Google Drive (ukryty folder aplikacji „appDataFolder”)
   Jeden plik slovo-sync.json: {keys:{klucz:[wartość,czas zmiany]}, hist:{dzień:rekord}}.
   Łączenie: nowsza zmiana wygrywa; postęp, który się sumuje (seria, aktywność, fiszki „Umiem”),
   łączy się z obu urządzeń; treści dnia (fiszki dnia, odmiana, newsy, słuchanie) – wygrywa ta,
   która pierwsza trafiła do chmury, chyba że na tym urządzeniu jest już w niej więcej zrobione.
   Ustawienia się nie synchronizują (do tego jest plik w Zaawansowanych).
   ====================================================================== */
const SYNC_CFG=Object.assign({web:"90239952781-6kenpgoae42sderhj51j1phbc27ug1vg.apps.googleusercontent.com",android:"90239952781-q80rim470ev75to4fa4jkbf0uv6eb9i9.apps.googleusercontent.com",androidSecret:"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",tv:"",tvSecret:""},window.SLOVO_SYNC_CFG||{});
/* 8.58: logowanie kodem (OAuth dla urządzeń: klient „TVs and Limited Input devices”) – to samo na Androidzie, iPhonie i w przeglądarce, bez okienek i przekierowań */
const SYNC_DEV=()=>!!(SYNC_CFG.tv&&SYNC_CFG.tvSecret);
const OA_TOKEN="https://oauth2.googleapis.com/token";
const SYNC_FILE="slovo-sync.json",SYNC_SCOPE="https://www.googleapis.com/auth/drive.appdata",DRV="https://www.googleapis.com";
const syncCfgOk=()=>SYNC_DEV()?true:window.AndroidSync?!!(SYNC_CFG.android&&SYNC_CFG.androidSecret):!!SYNC_CFG.web;
const syncOn=()=>store.get("sync:on",false)===true;
let SY={busy:false,again:false,timer:0,fileId:null,tok:null,tokExp:0,applying:false,err:""};
{const t=store.get("sync:tok",null);if(t&&t.tok&&t.exp>Date.now()+120e3){SY.tok=t.tok;SY.tokExp=t.exp}}
const syncTokSave=()=>store.set("sync:tok",SY.tok?{tok:SY.tok,exp:SY.tokExp}:null);
let SMT=null;const smt=()=>SMT||(SMT=store.get("sync:mt",{}));
let SMT_T=0;const smtSave=()=>{clearTimeout(SMT_T);SMT_T=setTimeout(()=>{try{localStorage.setItem("sync:mt",JSON.stringify(smt()))}catch(e){}},400)};
SYNC_HOOK=k=>{if(notProgress(k))return;kpSoon();if(SY.applying)return;smt()[k]=Date.now();smtSave();if(syncOn())syncSoon(5000)};
function syncSoon(ms){clearTimeout(SY.timer);SY.timer=setTimeout(()=>syncNow(),ms)}
/* --- połączenie z Drive: Android (natywnie, z tokenem odświeżania) albo przeglądarka (Google Identity Services) --- */
function andCall(start){return new Promise(res=>{const A=window.AndroidSync;try{start(A)}catch(e){res(null);return}
  const t=setInterval(()=>{let st=3;try{st=A.state()}catch(e){}if(st===1)return;clearInterval(t);let r=null;if(st===2)try{r=A.take()}catch(e){}else try{SY.err=A.take()||""}catch(e){}res(r)},120)})}
let GIS=null;
function gisLoad(){return new Promise(res=>{if(window.google&&google.accounts&&google.accounts.oauth2){res(true);return}
  const s=document.createElement("script");s.src="https://accounts.google.com/gsi/client";s.onload=()=>res(true);s.onerror=()=>res(false);document.head.appendChild(s)})}
/* interactive=true tylko po stuknięciu (przeglądarka otwiera okno logowania) */
async function syncToken(interactive){if(SYNC_DEV())return devToken();if(window.AndroidSync)return "android";
  if(SY.tok&&Date.now()<SY.tokExp-60e3)return SY.tok;if(!interactive)return null;if(!await gisLoad())return null;
  return new Promise(res=>{try{if(!GIS)GIS=google.accounts.oauth2.initTokenClient({client_id:SYNC_CFG.web,scope:SYNC_SCOPE,callback:()=>{}});
    GIS.callback=r=>{if(r&&r.access_token){SY.tok=r.access_token;SY.tokExp=Date.now()+(+r.expires_in||3600)*1e3;syncTokSave();res(SY.tok)}else res(null)};
    GIS.error_callback=()=>res(null);GIS.requestAccessToken({prompt:store.get("sync:on",false)?"":"consent"})}catch(e){res(null)}})}
/* ważny token z tokenu odświeżania (logowanie kodem) */
async function devToken(){if(SY.tok&&Date.now()<SY.tokExp-60e3)return SY.tok;const rt=store.get("sync:rt","");if(!rt)return null;
  try{const r=await fetch(OA_TOKEN,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:SYNC_CFG.tv,client_secret:SYNC_CFG.tvSecret,refresh_token:rt,grant_type:"refresh_token"})});
    const j=await r.json();if(j.access_token){SY.tok=j.access_token;SY.tokExp=Date.now()+(+j.expires_in||3600)*1e3;syncTokSave();return SY.tok}
    if(j.error==="invalid_grant"||j.error==="invalid_client"){store.del("sync:rt");SY.err="auth"}return null}catch(e){return null}}
async function drv(method,url,body,ctype){if(window.AndroidSync&&!SYNC_DEV()){const r=await andCall(A=>A.req(method,url,body||"",ctype||""));if(!r)return {s:0,t:""};try{return JSON.parse(r)}catch(e){return {s:0,t:""}}}
  const tok=await syncToken(false);if(!tok)return {s:401,t:""};
  try{const h={Authorization:"Bearer "+tok};if(ctype)h["Content-Type"]=ctype;const r=await fetch(url,{method,headers:h,body:body||undefined});return {s:r.status,t:await r.text()}}catch(e){return {s:0,t:""}}}
async function drvFind(){if(SY.fileId)return SY.fileId;const r=await drv("GET",DRV+"/drive/v3/files?spaces=appDataFolder&fields=files(id,name)&q="+encodeURIComponent("name='"+SYNC_FILE+"'"));
  if(r.s!==200)throw r.s;const f=(JSON.parse(r.t).files||[])[0];return SY.fileId=f?f.id:null}
async function drvGet(id){const r=await drv("GET",DRV+"/drive/v3/files/"+id+"?alt=media");if(r.s===404){SY.fileId=null;return null}if(r.s!==200)throw r.s;try{return JSON.parse(r.t)}catch(e){return null}}
async function drvPut(id,obj){const txt=JSON.stringify(obj);
  if(id){const r=await drv("PATCH",DRV+"/upload/drive/v3/files/"+id+"?uploadType=media",txt,"application/json");if(r.s!==200)throw r.s;return}
  const B="slovo"+Date.now(),body=`--${B}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({name:SYNC_FILE,parents:["appDataFolder"]})}\r\n--${B}\r\nContent-Type: application/json\r\n\r\n${txt}\r\n--${B}--`;
  const r=await drv("POST",DRV+"/upload/drive/v3/files?uploadType=multipart&fields=id",body,"multipart/related; boundary="+B);if(r.s!==200)throw r.s;try{SY.fileId=JSON.parse(r.t).id}catch(e){}}
/* --- stan lokalny i łączenie --- */
function syncLocal(){const keys={},m=smt();try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(!notProgress(k))keys[k]=[localStorage.getItem(k),m[k]||0]}}catch(e){}
  Object.keys(m).forEach(k=>{if(!(k in keys)&&!notProgress(k))keys[k]=[null,m[k]]});return keys}
const jp=v=>{try{return JSON.parse(v)}catch(e){return null}};
const isObj=o=>o&&typeof o==="object"&&!Array.isArray(o);
/* l, r = [wartość, czas]; zwraca wartość po połączeniu (tekst JSON albo null) */
function syncMergeVal(k,l,r,first){const newer=first?r:l[1]>r[1]?l:r;/* remis (np. stare dane bez czasu) – wygrywa chmura */if(l[0]==null||r[0]==null)return newer[0];
  const a=jp(l[0]),b=jp(r[0]),J=x=>JSON.stringify(x);if(a==null||b==null)return newer[0];
  if(k==="streakdays"&&isObj(a)&&isObj(b))return J(Object.assign({},a,b));
  if((k==="st6"||k==="type:miss")&&isObj(a)&&isObj(b)){const o=Object.assign({},b,a);Object.keys(b).forEach(x=>{if(typeof a[x]==="number"&&typeof b[x]==="number")o[x]=Math.max(a[x],b[x])});return J(o)}
  if(k==="act"&&isObj(a)&&isObj(b)){const o=Object.assign({},b,a);Object.keys(b).forEach(d=>{if(isObj(a[d])&&isObj(b[d])){const x=Object.assign({},b[d],a[d]);Object.keys(b[d]).forEach(f=>{x[f]=Math.max(+a[d][f]||0,+b[d][f]||0)});o[d]=x}});return J(o)}
  if((k==="act1"||k==="nd:read")&&isObj(a)&&isObj(b)){const f=k==="act1"?"k":"ids";if(a.day===b.day)return J(Object.assign({},a,{[f]:[...new Set([...(a[f]||[]),...(b[f]||[])])]}));return J(a.day>b.day?a:b)}
  if(/^srs:/.test(k)&&isObj(a)&&isObj(b)){const o={};["pl","ru"].forEach(dr=>{const x=a[dr]||{},y=b[dr]||{},m=Object.assign({},y,x);
      Object.keys(y).forEach(id=>{if(Array.isArray(x[id])&&Array.isArray(y[id]))m[id]=(y[id][1]>x[id][1]||(y[id][1]===x[id][1]&&y[id][0]>x[id][0]))?y[id]:x[id]});o[dr]=m});return J(Object.assign({},b,a,o))}
  if(k==="sl:notes"&&isObj(a)&&isObj(b)){const o=Object.assign({},b,a);Object.keys(b).forEach(id=>{if(a[id]&&(b[id].t||0)>(a[id].t||0))o[id]=b[id]});return J(o)}
  if((k==="nfd"||k==="sfd")&&isObj(a)&&isObj(b)){const nw=newer===l?a:b,o=Object.assign({},b,a);Object.keys(b).forEach(d=>{if(isObj(a[d])&&isObj(b[d])){const u=f=>[...new Set([...(a[d][f]||[]),...(b[d][f]||[])])];o[d]={w:nw[d].w||[],seen:u("seen"),ok:u("ok")}}});return J(o)}
  if(k==="wmarks"&&isObj(a)&&isObj(b)){const o=Object.assign({},b,a);Object.keys(b).forEach(id=>{if(Array.isArray(a[id])&&Array.isArray(b[id]))o[id]=[...new Set([...a[id],...b[id]])]});return J(o)}
  /* treści dnia: ten sam dzień – zostaje pierwsza z chmury (r), chyba że tu zrobiono więcej; postęp z obu się łączy */
  if(k==="daily:set"&&isObj(a)&&isObj(b)){if(a.day!==b.day)return J(a.day>b.day?a:b);
    if(J(a.keys)===J(b.keys)){const done=[...new Set([...(a.done||[]),...(b.done||[])])];return J(Object.assign({},b,{done,q:(a.q||[]).filter(x=>!done.includes(x)),rounds:Math.max(a.rounds||0,b.rounds||0)}))}
    return J((a.done||[]).length>(b.done||[]).length?a:b)}
  if(k==="odm"&&isObj(a)&&isObj(b)){if(a.day!==b.day)return J(a.day>b.day?a:b);const na=Object.keys(a.a||{}).length,nb=Object.keys(b.a||{}).length;
    if(a.lv===b.lv&&J((a.items||[]).map(x=>x.uk))===J((b.items||[]).map(x=>x.uk)))return J(Object.assign({},b,{a:Object.assign({},b.a,a.a)}));return J(na>nb?a:b)}
  if((k==="nd:today"||k==="sl:today")&&isObj(a)&&isObj(b)){if(a.day!==b.day)return J(a.day>b.day?a:b);return J(b)}
  return newer[0]}
function syncMerge(L,R,first){const out={},loc=[];let up=false;R=R||{};
  new Set([...Object.keys(L),...Object.keys(R)]).forEach(k=>{if(notProgress(k))return;const l=L[k],r=R[k];
    if(!r){out[k]=l;up=true;return}if(!l){out[k]=r;loc.push([k,r[0],r[1]]);return}
    if(l[0]===r[0]){out[k]=[l[0],Math.max(l[1],r[1])];if(l[1]>r[1])up=true;return}
    const v=syncMergeVal(k,l,r,first),t=Math.max(l[1],r[1]);out[k]=[v,t];if(v!==l[0])loc.push([k,v,t]);if(v!==r[0]||l[1]>r[1])up=true});
  return {out,loc,up}}
/* zastosowanie zmian z chmury; otwarty temat dostaje świeże fiszki od razu */
function syncApply(loc){if(!loc.length)return;SY.applying=true;const m=smt();
  try{loc.forEach(([k,v,t])=>{try{if(v==null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}m[k]=t})}finally{SY.applying=false}smtSave();
  try{if(T&&VIEW==="topic"&&loc.some(x=>x[0]==="srs:"+T.id||x[0]==="unk2:"+T.id)){SRS=store.get("srs:"+T.id,SRS);const u=store.get("unk2:"+T.id,null);if(u)UNK=u;srsSets()}}catch(e){}
  try{if(VIEW==="home"&&$("#stage.lv0")&&!$(".ovl:not(.closing)")){VIEW="";home(0)}else if(VIEW==="daily"&&typeof DY!=="undefined"&&DY&&!$(".ovl:not(.closing)"))dailySub(DY.sub||"")}catch(e){}}
function syncHist(remote,cb){histAll(loc=>{const L={};loc.forEach(r=>{L[r.day]=r});const out={},put=[];let up=false;
  new Set([...Object.keys(L),...Object.keys(remote||{})]).forEach(d=>{const l=L[d],r=(remote||{})[d];
    if(!r){out[d]=l;up=true}else if(!l){out[d]=r;put.push(r)}else if((r.at||0)>(l.at||0)){out[d]=r;put.push(r)}else{out[d]=l;if((l.at||0)>(r.at||0))up=true}});
  let n=put.length;if(!n){cb(out,up);return}put.forEach(r=>histPut(r,()=>{if(!--n)cb(out,up)}))})}
/* jedna runda: pobierz → połącz → zapisz lokalnie → wyślij, jeśli coś się zmieniło */
async function syncNow(opt){opt=opt||{};if(!syncOn()||!syncCfgOk()||!isOnline())return false;if(SY.busy){SY.again=true;return false}
  SY.busy=true;let ok=false;
  try{const id=await drvFind(),R=id?await drvGet(id):null;const m=syncMerge(syncLocal(),R&&R.keys,!store.get("sync:last",0)&&!!R);syncApply(m.loc);
    await new Promise(res=>syncHist(R&&R.hist,(hist,hup)=>{m.hist=hist;m.hup=hup;res()}));
    if(!R||m.up||m.hup)await drvPut(SY.fileId,{v:1,at:Date.now(),keys:m.out,hist:m.hist});
    store.set("sync:last",Date.now());SY.err="";ok=true}
  catch(e){SY.err=e===401||e===403?"auth":String(e||"błąd");if(SY.err==="auth"){SY.tok=null;syncTokSave()}}
  finally{SY.busy=false;const f=$("#syncst");if(f)f.outerHTML=syncStatus();if(SY.again){SY.again=false;syncSoon(1500)}}
  return ok}
/* przy starcie: najpierw synchronizacja (najwyżej 5 s), potem treści dnia – dzięki temu wszystkie urządzenia mają te same */
function syncStart(done){syncRelink();if(!syncOn()||!syncCfgOk()||!isOnline()||(!SYNC_DEV()&&!window.AndroidSync&&!SY.tok)){done();return}let fin=false;const end=()=>{if(!fin){fin=true;done()}};setTimeout(end,5000);syncNow().then(end,end)}
/* 8.57: raz na urządzeniu bez synchronizacji – prośba o połączenie z Google Drive (w automatycznych testach pomijana) */
function syncAsk(){if(syncOn()||!syncCfgOk()||store.get("sync:ask",false)||navigator.webdriver||!isOnline())return;
  if(VIEW!=="home"||$(".ovl:not(.closing)")||document.getElementById("splash")){setTimeout(syncAsk,4000);return}
  store.set("sync:ask",true);
  const o=sheet(`<div class="alert-ic">${icon("share")}</div><h2>Włączyć synchronizację?</h2><p>Ten sam postęp, zadania dnia i klucz AI na telefonie, tablecie i w wersji z GitHuba. • Dane są w ukrytym folderze aplikacji na Twoim Dysku Google.</p>
    <div class="acts"><button type="button" class="btn" data-close>Nie teraz</button><button type="button" class="btn primary" id="syyes">Połącz z Google</button></div>`,"Synchronizacja",true);
  o.querySelector("#syyes").onclick=()=>{closeLocal();setTimeout(()=>syncConnect(),300)}}
/* Android: logowanie w przeglądarce mogło skończyć się w innym oknie aplikacji – token jest zapisany natywnie, więc włącz synchronizację */
function syncRelink(){try{if(!SYNC_DEV()&&window.AndroidSync&&AndroidSync.linked()&&!syncOn()&&store.get("sync:pend",false)){store.set("sync:on",true);store.del("sync:pend")}}catch(e){}}
/* logowanie kodem: aplikacja pokazuje kod, wpisujesz go na google.com/device (na dowolnym urządzeniu), aplikacja sama czeka na zgodę */
function devLogin(){return new Promise(async res=>{let d=null;
  try{const r=await fetch("https://oauth2.googleapis.com/device/code",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:SYNC_CFG.tv,scope:SYNC_SCOPE})});d=await r.json()}catch(e){}
  if(!d||!d.device_code){res(false);return}
  const url=d.verification_url||d.verification_uri||"https://www.google.com/device";let over=false,iv=Math.max(5,+d.interval||5)*1e3;const end=ok=>{if(over)return;over=true;clearTimeout(pt);if(o&&o.isConnected)closeLocal();res(ok)};
  const o=sheet(`<div class="alert-ic">${icon("share")}</div><h2>Połącz z Google</h2><p>1. Otwórz <b>${esc(url.replace(/^https?:\/\//,""))}</b> (tu albo na innym urządzeniu) i zaloguj się.<br>2. Wpisz kod:</p>
    <p class="devcode" lang="en">${esc(d.user_code)}</p><p class="note" id="devst">Czekam na potwierdzenie w Google…</p>
    <div class="acts"><button type="button" class="btn" id="devcp">Skopiuj kod</button><button type="button" class="btn primary" id="devgo">Otwórz stronę Google</button></div>`,"Połącz z Google",true);
  o.querySelector("#devgo").onclick=()=>{try{navigator.clipboard&&navigator.clipboard.writeText(d.user_code)}catch(e){}openExt(url)};
  o.querySelector("#devcp").onclick=()=>{try{navigator.clipboard.writeText(d.user_code);toast("Skopiowano kod","info")}catch(e){toast("Przepisz kod ręcznie","info")}};
  const t0=Date.now(),ttl=(+d.expires_in||1800)*1e3;let pt=0;
  const poll=async()=>{if(over)return;if(!o.isConnected||o.classList.contains("closing")){end(false);return}if(Date.now()-t0>ttl){const s=document.getElementById("devst");if(s)s.textContent="Kod wygasł. Zamknij i spróbuj jeszcze raz.";return}
    let j=null;try{const r=await fetch(OA_TOKEN,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:SYNC_CFG.tv,client_secret:SYNC_CFG.tvSecret,device_code:d.device_code,grant_type:"urn:ietf:params:oauth:grant-type:device_code"})});j=await r.json()}catch(e){}
    if(j&&j.access_token){if(j.refresh_token)store.set("sync:rt",j.refresh_token);SY.tok=j.access_token;SY.tokExp=Date.now()+(+j.expires_in||3600)*1e3;syncTokSave();end(true);return}
    if(j&&(j.error==="access_denied"||j.error==="expired_token"||j.error==="invalid_client")){const s=document.getElementById("devst");if(s)s.textContent=j.error==="access_denied"?"Odmówiono dostępu w Google.":"Nie udało się. Spróbuj jeszcze raz.";return}
    if(j&&j.error==="slow_down")iv+=5e3;pt=setTimeout(poll,iv)};
  const chk=()=>{if(over)return;if(!o.isConnected||o.classList.contains("closing"))end(false);else setTimeout(chk,500)};
  pt=setTimeout(poll,iv);setTimeout(chk,500)})}
async function syncConnect(){if(!syncCfgOk()){toast("Synchronizacja nie jest jeszcze skonfigurowana","alert");return}
  if(SYNC_DEV()){if(!isOnline()){toast("Do połączenia potrzebny jest internet","alert");return}if(!await devLogin()){toast("Nie połączono z Google","alert");return}}
  else if(window.AndroidSync){store.set("sync:pend",true);toast("Otwieram logowanie Google w przeglądarce…","info");const r=await andCall(A=>A.login(SYNC_CFG.android,SYNC_CFG.androidSecret));if(r!=="ok"){toast("Nie udało się zalogować"+(SY.err?" ("+SY.err+")":""),"alert");return}}
  else if(!await syncToken(true)){toast("Nie udało się zalogować","alert");return}
  store.del("sync:pend");store.del("sync:last");store.set("sync:on",true);toast("Połączono z Google Drive. Synchronizuję…","info");const ok=await syncNow();toast(ok?"Zsynchronizowano":"Nie udało się zsynchronizować",ok?"":"alert");
  if(VIEW==="settings"&&SET_PG==="sync")settingsView("sync")}
function syncDisconnect(){store.set("sync:on",false);SY.tok=null;SY.fileId=null;store.del("sync:tok");store.del("sync:rt");try{if(window.AndroidSync)AndroidSync.logout()}catch(e){}toast("Rozłączono. Dane w tym urządzeniu zostają");settingsView("sync")}
/* wyjście z aplikacji – od razu; powrót po dłuższej chwili – pobierz zmiany z innych urządzeń */
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncRelink();if(!syncOn())return;if(document.hidden)syncNow();else if(Date.now()-store.get("sync:last",0)>60e3)syncNow()});
setInterval(()=>{if(syncOn()&&!document.hidden)syncNow()},5*60e3);
function syncStatus(){const last=+store.get("sync:last",0),ago=last?Math.round((Date.now()-last)/6e4):-1;
  const txt=!syncCfgOk()?"Czeka na konfigurację logowania Google.":!syncOn()?"Wyłączona. Postęp jest tylko w tym urządzeniu.":SY.busy?"Synchronizuję…":SY.err==="auth"?(SYNC_DEV()||window.AndroidSync?"Logowanie wygasło. Połącz ponownie.":"Stuknij „Synchronizuj teraz”, żeby zalogować się ponownie."):SY.err?"Ostatnia próba się nie udała. Aplikacja spróbuje znowu.":last?"Zsynchronizowano "+(ago<1?"przed chwilą":ago<60?ago+" min temu":new Date(last).toLocaleString("pl-PL",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))+".":"Jeszcze nie synchronizowano.";
  return `<span id="syncst">${esc(txt)}</span>`}
/* ---------- 8.28: przenoszenie samych ustawień (plik .json) – postęp zostaje ---------- */
const SET_TAG="SLOVO-USTAWIENIA",SET_KEYS=["settings","hide","fdir","ford","recent:hide","bg:photo"];
function setSnap(photo){const d={};SET_KEYS.forEach(k=>{if(k==="bg:photo"&&!photo)return;try{const v=localStorage.getItem(k);if(v!=null)d[k]=v}catch(e){}});return d}
function setOut(){const ph=bgPhoto();
  const save=photo=>{const txt=JSON.stringify({app:SET_TAG,v:1,date:new Date().toISOString(),data:setSnap(photo)}),name="slovo-ustawienia-"+new Date().toISOString().slice(0,10)+".json";
    if(window.AndroidPick&&AndroidPick.saveFile){pickWait(A=>A.saveFile(name,txt),r=>{if(r==="ok")toast("Zapisano plik z ustawieniami")});return}
    try{const a=document.createElement("a"),u=URL.createObjectURL(new Blob([txt],{type:"application/json"}));a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("Zapisano plik z ustawieniami")}catch(e){toast("Nie udało się zapisać pliku","alert")}};
  if(!ph){save(false);return}
  const o=sheet(`<h2>Zapisz ustawienia</h2><p>Dołączyć Twoje zdjęcie tła? Plik będzie wtedy większy (ok. ${Math.max(1,Math.round(ph.length/1024))} KB).</p>
    <div class="acts"><button type="button" class="btn" id="sbno">Bez zdjęcia</button><button type="button" class="btn primary" id="sbyes">Ze zdjęciem</button></div>`,"Zapisz ustawienia",true);
  o.querySelector("#sbno").onclick=()=>{closeLocal();save(false)};o.querySelector("#sbyes").onclick=()=>{closeLocal();save(true)}}
function setIn(){
  const got=raw=>{if(raw==null)return;let d=null;try{const a=raw.indexOf("{");d=JSON.parse(raw.slice(a,raw.lastIndexOf("}")+1))}catch(e){}
    if(d&&d.app===BK_TAG){toast("To kopia postępu. Wczytaj ją w „Kopia postępu”","alert");return}
    if(!d||d.app!==SET_TAG||!d.data||typeof d.data!=="object"||typeof d.data.settings!=="string"){toast("To nie jest plik z ustawieniami Slovo","alert");return}
    let ok=false;try{ok=!!JSON.parse(d.data.settings)}catch(e){}if(!ok){toast("Plik z ustawieniami jest uszkodzony","alert");return}
    const when=new Date(d.date),whenS=isNaN(when)?"":" z "+when.toLocaleDateString("pl-PL");
    confirmSheet("Wczytać ustawienia?",`Ustawienia${whenS}${d.data["bg:photo"]?" razem ze zdjęciem tła":""} zastąpią obecne. • Postęp, fiszki i wyniki zostają. • Możesz to cofnąć w Zaawansowanych.`,"Wczytaj",()=>{
      const prev=setSnap(true);if(setApply(d.data,true)){store.set("setbk:prev",prev);setDone("Wczytano ustawienia")}},true)};
  if(window.AndroidPick&&AndroidPick.pickFile){pickWait(A=>A.pickFile(),got);return}
  const i=document.createElement("input");i.type="file";i.accept=".json,application/json,text/plain";i.hidden=true;document.body.appendChild(i);
  i.onchange=()=>{const f=i.files&&i.files[0];i.remove();if(f)f.text().then(got,()=>toast("Nie udało się odczytać pliku","alert"))};i.click()}
/* podmienia klucze ustawień (bez zdjęcia w pliku – zostaje obecne); przy błędzie wraca stan sprzed */
function setApply(data,keepPhoto){const old=setSnap(true);
  try{SET_KEYS.forEach(k=>{if(k==="bg:photo"&&keepPhoto&&data[k]==null)return;if(typeof data[k]==="string")localStorage.setItem(k,data[k]);else localStorage.removeItem(k)});return true}
  catch(e){try{SET_KEYS.forEach(k=>{if(old[k]!=null)localStorage.setItem(k,old[k]);else localStorage.removeItem(k)})}catch(e2){}toast("Za mało miejsca, nie udało się wczytać","alert");return false}}
function setDone(msg){toast(msg);setTimeout(()=>{location.hash="";location.reload()},700)}
/* zapis „wszystko albo nic”: jeśli się nie uda, wraca poprzedni stan */
function restoreData(data,keepPrev){
  const old={};try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);old[k]=localStorage.getItem(k)}}catch(e){return false}
  try{localStorage.clear();Object.entries(old).forEach(([k,v])=>{if(notProgress(k)&&(keepPrev||k!=="backup:prev"))localStorage.setItem(k,v)});
    Object.entries(data).forEach(([k,v])=>{if(typeof v==="string"&&!notProgress(k))localStorage.setItem(k,v)});
    try{const m={},now=Date.now();Object.keys(data).forEach(k=>{if(!notProgress(k))m[k]=now});localStorage.setItem("sync:mt",JSON.stringify(m))}catch(e){}return true}
  catch(e){try{localStorage.clear();Object.entries(old).forEach(([k,v])=>localStorage.setItem(k,v))}catch(_){}return false}}

/* ======================================================================
   EKRAN TEMATU – pasek u góry (powrót), nawigacja sekcji na dole / z lewej
   ====================================================================== */
let T,DECK,KEYIDS,SRS,UNK,known=new Set,unknown=new Set,due=new Set,F,KEYS,D,EX,hide="none",W="all",WQ="";
const TABS=[["teoria","Teoria","book"],["slowka","Słówka","words"],["teksty","Teksty","text"],["czasowniki","Czasowniki","verb"],["cwiczenia","Ćwiczenia","ex"],["fiszki","Fiszki","cards"]];
function saveEx(){store.set(exKey(T),EX)}
function sourcesOf(){return [...new Set([...(T.wordsDeck?[T.wordsDeck]:[]),...DECK.map(c=>c.src)])]}
/* 8.46: kilka działów naraz – „A||B” */
const inS=(c,s)=>s==="all"||c.src===s||(!!c.grp&&c.grp===s)||(s.includes("||")&&s.split("||").some(x=>c.src===x||(!!c.grp&&c.grp===x)));
const srcLabel=s=>s==="all"?"Wszystko":s.split("||").join(" + ");
const curDir=()=>F?F.dir:store.get("fdir","pl");
/* zbiory dla bieżącego kierunku: known = opanowane (powtórka później), due = do powtórki dziś, unknown = „nie umiem” */
function srsSets(){const m=SRS[curDir()]||{};known=new Set;due=new Set;
  Object.entries(m).forEach(([id,e])=>{if(Array.isArray(e)&&e[0]>0)known.add(id)});
  unknown=new Set(UNK[curDir()]||[])}
function saveSrs(){store.set("srs:"+T.id,SRS);store.set("unk2:"+T.id,UNK)}
const idsOf=c=>KEYIDS.get(ckey(c))||[c.id];
function judge(c,yes){
  const dir=curDir(),m=SRS[dir],today=DAY(),ids=idsOf(c),cur=m[c.id];
  const b=cur&&cur[0]>0?Math.min(IV.length-1,cur[1]<=today?cur[0]+1:cur[0]):1;
  ids.forEach(id=>{if(yes)m[id]=[b,today+IV[b]];else delete m[id]});
  const u=new Set(UNK[dir]);ids.forEach(id=>yes?u.delete(id):u.add(id));UNK[dir]=[...u];
  saveSrs();srsSets();
  try{feel(yes);act("c");dayMark(c,yes)}catch(e){}
  /* 10.9: licznik liczy karty – ta sama karta odłożona kilka razy to jedno „nie umiem”, a gdy potem ją umiesz, przechodzi na „umiem” */
  if(yes){SESS.fn.delete(c.id);SESS.fy.add(c.id)}else{SESS.fy.delete(c.id);SESS.fn.add(c.id);SESS.fm.add(c.id)}fsCount()
}
const fsCount=()=>{SESS.y=SESS.fy.size;SESS.n=SESS.fn.size};
const fsLeft=l=>l.filter(c=>c&&!SESS.fn.has(c.id)).length;
/* Cofanie oceny: zapamiętujemy wpisy karty (i jej powtórzeń) sprzed oceny */
function snapMarks(c){const dir=curDir(),m=SRS[dir];return {c,dir,ent:idsOf(c).map(id=>[id,m[id]?m[id].slice():null]),unk:UNK[dir].slice(),sy:SESS.y,sn:SESS.n,fs:[[...SESS.fy],[...SESS.fn],[...SESS.fm]]}}
function restoreMarks(h){const m=SRS[h.dir];h.ent.forEach(([id,e])=>{if(e)m[id]=e;else delete m[id]});UNK[h.dir]=h.unk;if(h.fs){SESS.fy=new Set(h.fs[0]);SESS.fn=new Set(h.fs[1]);SESS.fm=new Set(h.fs[2]);fsCount();SESS.done=false}saveSrs();srsSets()}
const undoBtn=id=>`<button type="button" class="btn undo" id="${id}" aria-label="Cofnij ostatnią ocenę" disabled>${icon("undo")}<span>Cofnij</span></button>`;
const shortWord=c=>{const w=stripAcc(F.dir==="pl"?c.pl:c.ru);return w.length>28?w.slice(0,27)+"…":w};

/* T7: tematy bez ćwiczeń dostają dwa zestawy ze swoich słówek (klikane) */
function autoSets(t){const cards=uniqCards(DECK).filter(c=>c.pl&&c.ru&&c.src!=="Zdania"&&stripAcc(c.ru).length<=40&&c.pl.length<=60);if(cards.length<8)return null;
  const rng=klRng("auto|"+t.id),pick=klShuf(cards,rng).slice(0,15),n=6;
  const pl1=c=>String(c.pl).split(/[;(]/)[0].trim(),ru1=c=>firstAlt(stripAcc(c.ru)).split(/\s+\/\s+/)[0];
  const others=(c,f)=>{const v=f(c),len=v.length;return klShuf(cards.filter(x=>x!==c&&f(x)!==v),rng).sort((a,b)=>Math.abs(f(a).length-len)-Math.abs(f(b).length-len)).slice(0,n-1).map(f)};
  return [{title:"Wybierz rosyjskie słowo",pl:true,note:"Wybierz rosyjskie słowo, które pasuje do polskiego.",items:pick.map(c=>({q:pl1(c),a:[ru1(c)],opts:[ru1(c),...others(c,ru1)]}))},
    {title:"Wybierz tłumaczenie",note:"Wybierz polskie tłumaczenie rosyjskiego słowa.",items:pick.map(c=>({q:ru1(c),a:[pl1(c)],k:pl1(c),opts:[pl1(c),...others(c,pl1)]}))}]}
function topicView(t,tab,y){
  closeOverlays(true);
  T=t;lkTopic(t);DECK=deckOf(t);KEYIDS=new Map;DECK.forEach(c=>{const k=ckey(c);if(!KEYIDS.has(k))KEYIDS.set(k,[]);KEYIDS.get(k).push(c.id)});
  ({s:SRS,u:UNK}=loadSrs(t));F=null;srsSets();KEYS={};VIEW="topic";WQ="";
  if(!t.exsets&&!t.gaps&&!(t.trans&&t.trans.length)&&!t.conj)try{const ax=autoSets(t);if(ax)t.exsets=ax}catch(e){}
  const anim=enterClass(1);
  document.title=t.pl+" · Slovo";document.body.classList.remove("nonav");
  const has={teoria:!!(t.theory&&t.theory.length),slowka:DECK.length>0,teksty:!!(t.texts&&t.texts.length),czasowniki:!!t.conj,cwiczenia:!!(t.gaps||(t.trans&&t.trans.length)||t.conj||(t.exsets&&t.exsets.length)),fiszki:DECK.length>0};
  let tabs=TABS.filter(([id])=>has[id]);
  /* 8.49: talie z newsów – same fiszki, bez zakładek Słówka i Ćwiczenia */
  if(t.only&&has[t.only])tabs=TABS.filter(([id])=>id===t.only);
  $("#app").innerHTML=`<div class="screen scr-topic ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz – ${esc(backLabel(t))}">${icon("back")}<span>${esc(backLabel(t))}</span></button>
      <div class="appbar-title"><b lang="ru">${esc(t.ru)}</b><span>${esc(t.pl)}</span></div>
      <button type="button" class="morebtn" id="more" aria-label="Więcej opcji">${icon("more")}</button>
    </div></header>
    ${tabs.length>1?`<nav class="tabnav" aria-label="Sekcje tematu"><div class="tabs">${tabs.map(([id,l,ic])=>`<button class="tab" data-tab="${id}">
      <span class="pill">${icon(ic)}</span><span class="lbl">${l}</span></button>`).join("")}</div></nav>`:""}
    <main class="content">${tabs.map(([id])=>`<section class="wrap section" id="${id}" hidden></section>`).join("")}</main>
    <button type="button" class="totop" id="totop" hidden aria-label="Na górę listy">${icon("back")}</button>
    <div class="mini" id="mini" hidden><button type="button" class="mbtn" id="mplay" aria-label="Pauza"></button><button type="button" class="mt" id="mtitle"></button><button type="button" class="mbtn x" id="mstop" aria-label="Zatrzymaj nagranie">${icon("close")}</button></div>
  </div>`;
  AUD=null;AUDINFO=null;PLAYVIS=true;
  $("#mplay").onclick=()=>{if(AUDINFO)AUDINFO.toggle()};
  $("#mstop").onclick=()=>{if(AUD){AUD.pause();AUD.currentTime=0}mini()};
  $("#mtitle").onclick=()=>{const i=AUDINFO&&AUDINFO.i;showTab("teksty",true);const a=$("#tx"+i);if(a)setTimeout(()=>a.scrollIntoView({block:"start"}),30)};
  $("#back").onclick=()=>{if(!navLocked())goBack()};
  $("#more").onclick=e=>{e.stopPropagation();const it=[];
    if(curTab==="fiszki"){it.push({l:"Talia i kierunek",ic:"sliders",f:()=>openOverlay("talia")});if(F&&F.cur)it.push({l:"Pełny ekran",ic:"expand",f:()=>openOverlay("full")});it.push({l:"Zacznij od nowa",ic:"reset",red:1,f:()=>openOverlay("reset-fiszki")})}
    if(curTab==="slowka"){const srcs=sourcesOf();if(srcs.length>1)it.push({l:"Dział: "+(W==="all"?"Wszystko":W),ic:"list",f:()=>{const b=$("#more");menuPop(b,[["all","Wszystko"],...srcs.map(x=>[x,x])].map(([v,l])=>({l:(W===v?"✓ ":"")+l,f:()=>{W=v;store.set("wsrc:"+T.id,W);renderWords()}})))}})}
    if(curTab==="cwiczenia")it.push({l:"Zacznij od nowa",ic:"reset",red:1,f:()=>openOverlay("reset-cw")});
    if(!it.length)return;menuPop(e.currentTarget,it)};
  $$(".tab").forEach(b=>b.onclick=()=>{buzz(4);showTab(b.dataset.tab,true)});
  $("#totop").onclick=()=>scrollTo({top:0,behavior:reduceMotion()?"auto":"smooth"});
  /* 8.26: zakładka buduje się dopiero przy pierwszym wejściu (temat otwiera się ok. 3× szybciej);
     błąd w jednej sekcji nie może zablokować otwarcia tematu */
  const safe=f=>{try{f()}catch(e){console.error(e)}},RENDER={teoria:renderTeoria,slowka:renderSlowka,teksty:renderTeksty,czasowniki:renderCzas,cwiczenia:renderCw,fiszki:renderFiszki},done={};
  LAZY=id=>{if(done[id]||!RENDER[id]||T!==t)return;done[id]=1;safe(RENDER[id]);if(id===tabs[0][0])safe(()=>umiemBlock(tabs));const sec=document.getElementById(id);if(sec)safe(()=>infoBody(sec))};
  /* wejście z kółka: zawsze pierwsza sekcja tematu, od góry */
  let fresh=false;if(tab==="__first"){tab=tabs[0][0];y=0;fresh=true}
  else if(!tab||!document.getElementById(tab))tab=store.get("tab:"+t.id,"");
  showTab(tab&&document.getElementById(tab)&&TABS.some(x=>x[0]===tab)?tab:tabs[0][0],false,fresh);
  if(y)requestAnimationFrame(()=>requestAnimationFrame(()=>scrollTo(0,y)));
  infoize($("#app"));
}
/* Pobieranie z internetu (Newsy dnia, Słuchanie dnia) */
/* 7.2: w wersji przeglądarkowej (GitHub) strony z newsami blokują bezpośrednie pobieranie (CORS) –
   wtedy aplikacja pobiera je na tym urządzeniu przez publiczny pośrednik; zapamiętuje ten, który zadziałał */
const PROXIES=[u=>"https://api.allorigins.win/raw?url="+encodeURIComponent(u),u=>"https://corsproxy.io/?url="+encodeURIComponent(u),u=>"https://api.codetabs.com/v1/proxy/?quest="+encodeURIComponent(u)];
function xhrGet(url,cb){const ext=/^https?:\/\//.test(url)&&!url.startsWith(location.origin);
  if(window.AndroidApp||!ext){xhrRaw(url,cb);return}
  xhrRaw(url,t=>{if(t){cb(t);return}const pref=+store.get("proxy",0)||0,order=[pref,...[0,1,2].filter(i=>i!==pref)];let k=0;
    const next=()=>{if(k>=order.length){cb(null);return}const i=order[k++];xhrRaw(PROXIES[i](url),t2=>{if(t2&&t2.length>200){store.set("proxy",i);cb(t2)}else next()})};next()})}
function xhrRaw(url,cb,tmo){try{const x=new XMLHttpRequest();x.open("GET",url,true);x.timeout=tmo||15000;x.onload=()=>cb(x.status>=200&&x.status<300&&x.responseText?x.responseText:null);x.onerror=x.ontimeout=()=>cb(null);x.send()}catch(e){cb(null)}}
/* tekst z HTML (RSS, tłumacz) – DOMParser niczego nie uruchamia ani nie wczytuje */
const htmlText=s=>{let d;try{d=new DOMParser().parseFromString(String(s||""),"text/html")}catch(e){return ""}return ((d.body&&d.body.textContent)||"").replace(/\s+/g," ").trim()};
/* ---------- „Już umiem” i samoocena tematu (tylko to, co sam zaznaczysz) ---------- */
const SELF_L=["","słabo","średnio","dobrze"];
function umiemBlock(tabs){const L=(window.ROSYJSKI_UMIEM||{})[T.id];if(!L||!tabs.length||!S.umiem)return;const sec=$("#"+tabs[0][0]);if(!sec)return;
  const ch=store.get("umiem:"+T.id,[]),sr=store.get("self:"+T.id,0),done=L.filter((x,i)=>ch.includes(i)).length;
  const html=`<details class="umiem" id="umiem"><summary><span>${icon("check","inl")} Już umiem</span><span class="uml">${done} / ${L.length}${sr?` · <i class="sdot s${sr}"></i> ${SELF_L[sr]}`:""}</span></summary>
    <ul>${L.map((x,i)=>`<li><label><input type="checkbox" data-um="${i}"${ch.includes(i)?" checked":""}><span>${esc(x)}</span></label></li>`).join("")}</ul>
    <p class="umq">Jak oceniasz ten temat?</p><div class="seg full" id="selfSeg" role="group">${[1,2,3].map(v=>`<button type="button" data-v="${v}" aria-pressed="${sr===v}">${SELF_L[v][0].toUpperCase()+SELF_L[v].slice(1)}</button>`).join("")}</div>
    <p class="note tip">Ocena pojawi się jako kropka na kółku tematu.</p></details>`;
  const head=sec.querySelector(".sechead");if(head)head.insertAdjacentHTML("afterend",html);else sec.insertAdjacentHTML("afterbegin",html);
  const d=$("#umiem"),upd=()=>{const c=store.get("umiem:"+T.id,[]),s=store.get("self:"+T.id,0);d.querySelector(".uml").innerHTML=`${L.filter((x,i)=>c.includes(i)).length} / ${L.length}${s?` · <i class="sdot s${s}"></i> ${SELF_L[s]}`:""}`};
  d.onchange=e=>{const i=+e.target.dataset.um;if(isNaN(i))return;let c=store.get("umiem:"+T.id,[]);c=e.target.checked?[...new Set([...c,i])]:c.filter(x=>x!==i);store.set("umiem:"+T.id,c);upd();buzz(6)};
  d.querySelector("#selfSeg").onclick=e=>{const v=+e.target.dataset.v;if(!v)return;const cur=store.get("self:"+T.id,0),nv=cur===v?0:v;store.set("self:"+T.id,nv);segPress("selfSeg",String(nv));upd();buzz(8)}}
let LAZY=null;
function showTab(id,user,fresh){VIEW_T0=Date.now();if(LAZY)LAZY(id);try{const mb=document.getElementById("more");if(mb){const tb=arguments[0];mb.hidden=!(tb==="fiszki"||tb==="cwiczenia"||(tb==="slowka"&&sourcesOf().length>1))}}catch(e){}
  $$(".tab").forEach(b=>{if(b.dataset.tab===id)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});
  $$("main section").forEach(s=>{s.hidden=s.id!==id;if(!s.hidden&&user){s.classList.remove("enter-fade");void s.offsetWidth;s.classList.add("enter-fade")}});
  curTab=id;if(T)store.set("tab:"+T.id,id);fzLock();if(id==="cwiczenia")setTimeout(()=>{try{exSetNow()}catch(e){}},60);
  /* Teksty: wraca w miejsce czytania */
  const ty=id==="teksty"&&T&&!fresh?store.get("ty:"+T.id,0):0;scrollTo(0,0);if(ty>0)requestAnimationFrame(()=>scrollTo(0,ty));saveLast();mini();
}
const sechead=(title,right)=>`<div class="sechead"><h2>${title}</h2>${right||""}</div>`;
/* nagłówek zakładki tematu: nazwę widać już na pasku zakładek – zostaje dla czytnika ekranu i jako miejsce na ⓘ */
const tabhead=title=>`<div class="sechead tabhead"><h2>${title}</h2></div>`;
function segHTML(id,opts,cur,cls){return `<div class="seg${cls?" "+cls:""}" id="${id}" role="group">${opts.map(([v,l])=>`<button type="button" data-v="${esc(v)}" aria-pressed="${cur===v}">${esc(l)}</button>`).join("")}</div>`}
function segPress(id,v){const el=$("#"+id);if(el)el.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===v))}
function chipsHTML(id,opts,cur){return `<div class="chips" id="${id}" role="group">${opts.map(([v,l,n])=>`<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${cur===v}">${esc(l)}${n!=null?` <span class="n">${n}</span>`:""}</button>`).join("")}</div>`}
function segPressChips(id,v){$("#"+id).querySelectorAll(".chip").forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===v))}
/* lista słówek: w trybie zasłaniania wiersz jest przyciskiem odsłaniającym; obok przycisk wymowy (i usuwania we własnych słówkach) */
function rowsHTML(items,h,q,opt){
  opt=opt||{};
  return `<div class="list">${items.map(([r,p],i)=>{
    const ru=`<span class="ru" lang="ru">${highlightRu(r,q)}</span>`,pl=`<span class="pl">${highlight(p,q)}</span>`;
    const side=`${sayBtn(r)}${opt.del?`<button type="button" class="say del" data-del="${i}" aria-label="Usuń ${esc(r)} z moich słówek">${icon("trash")}</button>`:""}`;
    if(h==="none")return `<div class="wrow"><div class="wmain">${ru}${pl}</div>${side}</div>`;
    const veil=`<span class="veil">${icon("tap","icsm")} pokaż</span>`;
    return `<div class="wrow"><button type="button" class="wmain" aria-expanded="false" data-ru="${esc(r)}" data-pl="${esc(p)}">${h==="ru"?veil:ru}${h==="pl"?veil:pl}</button>${side}</div>`;
  }).join("")}</div>`;
}
function bindReveal(root){
  root.querySelectorAll("button.wmain").forEach(b=>b.onclick=()=>{
    if(b.getAttribute("aria-expanded")==="true")return;
    b.setAttribute("aria-expanded","true");
    b.innerHTML=`<span class="ru" lang="ru">${ruH(b.dataset.ru)}</span><span class="pl">${esc(b.dataset.pl)}</span>`;
  });
}

/* ---------- Słówka: wszystkie pozycje + filtr + wyszukiwarka ---------- */
function wordGroups(){
  const out=[];
  (T.words||[]).forEach(s=>s.groups.forEach((g,gi)=>out.push({src:s.fl||s.h,grp:s.nl?null:T.wordsDeck,sec:s.h,title:g.t,items:g.items,note:g.note||(gi===s.groups.length-1?s.note:null)})));
  (T.texts||[]).filter(x=>x.words&&x.words.length).forEach(x=>out.push({src:"Teksty",sec:"Słownictwo z tekstów",title:"Tekst: "+x.t,items:x.words}));
  if(T.trans&&T.trans.length)out.push({src:"Zdania",sec:"Zdania z ćwiczeń",title:"Zdania do tłumaczenia",items:T.trans.map(([p,r])=>[firstAlt(r[0]),p])});
  const my=store.get("my:"+T.id,[]).filter(x=>Array.isArray(x)&&x[0]);
  if(my.length)out.push({src:"Moje",sec:"Moje słówka",title:"Dodane z tekstów",items:my,del:true});
  return out;
}
function renderSlowka(){
  const el=$("#slowka"),srcs=sourcesOf();
  W=store.get("wsrc:"+T.id,"all");if(W!=="all"&&!srcs.includes(W))W="all";
  hide=store.get("hide","none");if(!["none","pl","ru"].includes(hide))hide="none";
  const nAll=uniqCards(DECK).length;
  el.innerHTML=`<div class="sechead"><h2 lang="ru">${esc(T.ru)}</h2></div><p class="lsub">${T.pl&&T.pl!==T.ru?esc(T.pl)+" · ":""}${nAll} ${plural(nAll,"słowo","słowa","słów")}</p>`+`
    <div class="search">${icon("search")}<input type="search" id="wq" placeholder="Szukaj po polsku lub rosyjsku" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Szukaj słówek">
      <button type="button" class="clear" id="wqx" aria-label="Wyczyść wyszukiwanie" hidden>${icon("close")}</button></div>
    <div class="block wfil">
      ${segHTML("hideSeg",[["none","Wszystko"],["pl","Ukryj PL"],["ru","Ukryj RU"]],hide,"full")}</div>
    ${S.games&&gameCats().length?`<div class="games"><span>Gry:</span><button type="button" class="chip" id="g-odd">${icon("help","inl")} Który nie pasuje?</button><button type="button" class="chip" id="g-grp">${icon("list","inl")} Do której grupy?</button></div>`:""}
    <div id="wres" class="block" aria-live="polite"></div>`;
  if($("#g-odd")){$("#g-odd").onclick=()=>gameOpen("odd");$("#g-grp").onclick=()=>gameOpen("grp")}
  const inp=$("#wq");inp.value=WQ;
  inp.oninput=()=>{WQ=inp.value;$("#wqx").hidden=!WQ;renderWords()};
  $("#wqx").onclick=()=>{WQ="";inp.value="";$("#wqx").hidden=true;renderWords();inp.focus()};
  $("#hideSeg").onclick=e=>{const v=e.target.dataset.v;if(!v)return;hide=v;store.set("hide",v);segPress("hideSeg",v);renderWords()};
  $("#wres").onclick=e=>{const b=e.target.closest("[data-del]");if(!b)return;const my=store.get("my:"+T.id,[]).filter(x=>Array.isArray(x)&&x[0]),x=my[+b.dataset.del];if(!x)return;
    my.splice(+b.dataset.del,1);store.set("my:"+T.id,my);refreshDeck();renderWords();toast("Usunięto: "+x[0],"info")};
  renderWords();
}
/* ---------- Gry ze słówek tematu: „Który nie pasuje?” i „Do której grupy?” ---------- */
function gameCats(){const lv=[];
  const secs=(T.words||[]).filter(s=>!s.nl).map(s=>({n:s.fl||s.h,w:s.groups.flatMap(g=>g.items)})).filter(c=>c.w.length>=3);
  if(secs.length>=2)lv.push(secs);
  const m=new Map;(T.words||[]).filter(s=>!s.nl).forEach(s=>s.groups.forEach(g=>{if(!m.has(g.t))m.set(g.t,[]);m.get(g.t).push(...g.items)}));
  const grs=[...m].map(([n,w])=>({n,w})).filter(c=>c.w.length>=3);if(grs.length>=2)lv.push(grs);
  return lv}
function gameOpen(kind){const LV=gameCats(),R=klRng(Date.now()),G={kind,i:0,ok:0,n:10};
  const o=sheet(`<div class="game"><div class="ghead"><b>${kind==="odd"?"Który nie pasuje?":"Do której grupy?"}</b><span id="gcnt"></span></div><div id="gbody"></div></div>`,kind==="odd"?"Który nie pasuje?":"Do której grupy?",true);
  const body=o.querySelector("#gbody"),pick=a=>a[Math.floor(R()*a.length)],key=w=>lowE(firstAlt(w[0]));
  const round=()=>{o.querySelector("#gcnt").textContent=`${G.i+1} / ${G.n} · dobrze: ${G.ok}`;const cats=pick(LV);
    if(kind==="odd"){const A=pick(cats.filter(c=>c.w.length>=3)),B=pick(cats.filter(c=>c!==A)),inA=new Set(A.w.map(key));
      const three=klShuf(A.w,R).filter((w,i,a)=>a.findIndex(x=>key(x)===key(w))===i).slice(0,3),odd=klShuf(B.w.filter(w=>!inA.has(key(w))),R)[0];
      if(!odd||three.length<3)return round();const opts=klShuf([...three.map(w=>({w,odd:false})),{w:odd,odd:true}],R);
      body.innerHTML=`<p class="gq">Trzy słowa łączy jedna grupa. Które nie pasuje?</p><div class="kopts">${opts.map((x,j)=>`<button type="button" class="kopt" lang="ru" data-g="${j}">${ruH(firstAlt(x.w[0]))}</button>`).join("")}</div><div id="gfb"></div>`;
      body.onclick=e=>{const b=e.target.closest("[data-g]");if(!b||b.disabled)return;const x=opts[+b.dataset.g],ok=x.odd;if(ok)G.ok++;buzz(ok?12:20);
        body.querySelectorAll("[data-g]").forEach(q=>{q.disabled=true;const y=opts[+q.dataset.g];if(y.odd)q.classList.add("right");else if(q===b)q.classList.add("chosen")});
        gameFb(ok,`<b>${ruH(firstAlt(odd[0]))}</b> – ${esc(odd[1])} → „${esc(B.n)}”. Pozostałe: „${esc(A.n)}” (${three.map(w=>`<span lang="ru">${ruH(firstAlt(w[0]))}</span> – ${esc(w[1])}`).join(", ")}).`)}}
    else{const A=pick(cats),w=pick(A.w),others=klShuf(cats.filter(c=>c!==A&&!c.w.some(x=>key(x)===key(w))),R).slice(0,3),opts=klShuf([A,...others],R);
      body.innerHTML=`<p class="gq big" lang="ru">${ruH(firstAlt(w[0]))}</p><p class="gq">Do której grupy należy to słowo?</p><div class="gopts">${opts.map((c,j)=>`<button type="button" class="kopt" data-g="${j}">${esc(c.n)}</button>`).join("")}</div><div id="gfb"></div>`;
      body.onclick=e=>{const b=e.target.closest("[data-g]");if(!b||b.disabled)return;const ok=opts[+b.dataset.g]===A;if(ok)G.ok++;buzz(ok?12:20);
        body.querySelectorAll("[data-g]").forEach(q=>{q.disabled=true;if(opts[+q.dataset.g]===A)q.classList.add("right");else if(q===b)q.classList.add("chosen")});
        gameFb(ok,`<b lang="ru">${ruH(firstAlt(w[0]))}</b> – ${esc(w[1])} → „${esc(A.n)}”.`)}}};
  const gameFb=(ok,html)=>{body.querySelector("#gfb").innerHTML=`<div class="fb ${ok?"ok":"bad"}">${icon(ok?"check":"close")}<span><b>${ok?"Dobrze!":"Nie."}</b> ${html}</span></div><div class="acts"><button type="button" class="btn primary" id="gnext">${G.i+1<G.n?"Dalej":"Wynik"}</button></div>`;
    body.querySelector("#gnext").onclick=e=>{e.stopPropagation();G.i++;if(G.i<G.n)round();else end()}};
  const end=()=>{o.querySelector("#gcnt").textContent="";body.onclick=null;body.innerHTML=`<p class="gq big">${G.ok} / ${G.n}</p><div class="acts"><button type="button" class="btn primary" id="gagain">Jeszcze raz</button><button type="button" class="btn" data-close>Zamknij</button></div>`;
    body.querySelector("#gagain").onclick=()=>{G.i=0;G.ok=0;round()}};
  round()}
function renderWords(){
  const q=fold(stripAcc(WQ.trim()));let html="",n=0,lastSec=null;
  const WG=wordGroups(),oneSec=new Set(WG.map(g=>g.sec)).size<2;
  WG.forEach(g=>{
    if(W!=="all"&&g.src!==W&&!(g.grp&&g.grp===W))return;
    const items=q?g.items.filter(([r,p])=>fold(stripAcc(r)).includes(q)||fold(p).includes(q)):g.items;
    if(!items.length)return;
    n+=items.length;
    const secTitle=!oneSec&&g.sec!==lastSec?`<h3>${esc(g.sec)}</h3>`:"";lastSec=g.sec;
    html+=`<div class="group">${secTitle}<h4>${esc(g.title)}</h4>${rowsHTML(items,hide,q,{del:g.del&&!q})}</div>`;
    if(g.note&&!q)html+=`<p class="info">${icon("info")}<span>${esc(g.note)}</span></p>`;
  });
  const head=!q&&hide==="none"?"":`<p class="count">${q?`Znaleziono: ${n}`:`${n} ${plural(n,"pozycja","pozycje","pozycji")}`}${hide!=="none"?" · stuknij wiersz, żeby zobaczyć ukryte":""}</p>`;
  $("#wres").innerHTML=n?head+html:`<p class="empty"><b>Nic nie znaleziono dla „${esc(WQ.trim())}”</b>Sprawdź pisownię albo wybierz „Wszystko” w filtrze.</p>`;
  bindReveal($("#wres"));
}
/* po dodaniu / usunięciu własnego słówka: przelicz talię */
function refreshDeck(){DECK=deckOf(T);KEYIDS=new Map;DECK.forEach(c=>{const k=ckey(c);if(!KEYIDS.has(k))KEYIDS.set(k,[]);KEYIDS.get(k).push(c.id)});SYN_T=null;if(F&&$("#fiszki"))buildQueue()}

/* ---------- Teksty (z nagraniem): spis, odtwarzacz, stuknięcie słowa → tłumaczenie ---------- */
let AUD=null,AUDINFO=null,PLAYVIS=true;
const mmss=x=>{x=Math.max(0,Math.floor(x||0));return Math.floor(x/60)+":"+String(x%60).padStart(2,"0")};
function stopAudio(){if(AUD){try{AUD.pause()}catch(e){}}}
/* aplikacja w tle (Android onPause / zakładka ukryta): wycisz nagranie i wymowę */
window.__appHidden=()=>{try{histSave(true)}catch(e){}try{if(KP_DUE)kpWrite()}catch(e){}try{if(window.AndroidNotif){AndroidNotif.foreground(false);ntSync(true)}}catch(e){}stopAudio();try{if(window.AndroidApp)AndroidApp.stop();else if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}};
document.addEventListener("visibilitychange",()=>{if(document.hidden)window.__appHidden()});
function playerHTML(i,x){return `<div class="player" data-p="${i}">
  <button type="button" class="pbtn" data-a="play" aria-label="Odtwórz nagranie">${icon("play")}</button>
  <div class="pmid"><input type="range" class="pseek" min="0" max="1000" value="0" step="1" aria-label="Przewijanie nagrania"><div class="prow"><span class="ptime">0:00</span><span class="pdur">${x.dur?mmss(x.dur):"–:––"}</span></div></div>
  <button type="button" class="pb2" data-a="back" aria-label="Cofnij o 5 sekund">${icon("back5")}</button>
  <button type="button" class="pb2 pspeed" data-a="speed" aria-label="Tempo nagrania">1×</button></div>`}
const TW_RE=/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g;
/* 7.42: teksty newsów i słuchania bez akcentów – akcenty dopiero w słowach zapisanych do fiszek (i ich zdaniach) */
const tokHTML=t=>esc(t).replace(TW_RE,w=>`<span class="tw">${esc(w)}</span>`);
function renderTeksty(){
  const el=$("#teksty"),many=T.texts.length>1;
  el.innerHTML=tabhead("Teksty")+(many?`<nav class="tindex" aria-label="Spis tekstów">${T.texts.map((x,i)=>`<button type="button" class="tix" data-go="${i}"><span class="n">${i+1}</span><span class="t">${esc(x.t)}</span>${x.audio?icon("headphones","icsm"):""}</button>`).join("")}</nav>`:"")+
    `<p class="note tip">Stuknij słowo, żeby zobaczyć tłumaczenie i dodać je do fiszek.</p>`+
    T.texts.map((x,i)=>`<article class="textcard" id="tx${i}">
      <h3>${esc(x.t)}</h3>
      ${x.audio?playerHTML(i,x):""}
      <div class="tsw">${x.pl?`<button type="button" class="switch" role="switch" aria-checked="false" data-tr="${i}"><span class="tr"></span><span>Pokaż tłumaczenie</span></button>`:""}
      ${x.audio?`<button type="button" class="switch" role="switch" aria-checked="false" data-hide="${i}"><span class="tr"></span><span>Ukryj tekst</span></button>`:""}</div>
      <div class="bil" id="bil${i}"><p class="ru" lang="ru" data-tx="${i}">${String(x.ru).split(/\n+/).map(tokHTML).join(' <span class="pbreak"></span>')}</p>${x.pl?`<p class="pl" hidden>${String(x.pl).split(/\n+/).map(esc).join(' <span class="pbreak"></span>')}</p>`:""}<p class="hid" hidden>${icon("headphones")}<span>Tekst ukryty – słuchaj i spróbuj zrozumieć. Wyłącz „Ukryj tekst”, żeby sprawdzić.</span></p></div>
      ${txTasks(i)}
      ${x.words&&x.words.length?`<details class="vocab"><summary>Słownictwo z tekstu <span class="n">${x.words.length}</span></summary>${rowsHTML(x.words,"none","")}</details>`:""}
    </article>`).join("");
  const sync=i=>{const bil=$("#bil"+i),tr=el.querySelector(`[data-tr="${i}"]`),hd=el.querySelector(`[data-hide="${i}"]`);
    const showTr=tr&&tr.getAttribute("aria-checked")==="true",hide=hd&&hd.getAttribute("aria-checked")==="true";
    bil.querySelector(".ru").hidden=hide;const pl=bil.querySelector(".pl");if(pl)pl.hidden=hide||!showTr;
    bil.querySelector(".hid").hidden=!hide;bil.classList.toggle("two",showTr&&!hide)};
  el.querySelectorAll("[data-tr],[data-hide]").forEach(b=>b.onclick=()=>{
    b.setAttribute("aria-checked",b.getAttribute("aria-checked")!=="true");sync(b.dataset.tr||b.dataset.hide)});
  el.querySelectorAll(".player").forEach(setupPlayer);
  el.querySelectorAll(".tix").forEach(b=>b.onclick=()=>{const a=$("#tx"+b.dataset.go);if(a)scrollTo({top:a.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h"))||56)-8,behavior:reduceMotion()?"auto":"smooth"})});
  el.querySelectorAll("p.ru[data-tx]").forEach(p=>p.onclick=e=>{const w=e.target.closest(".tw");if(!w)return;
    if(FIND&&FIND.xi===+p.dataset.tx){findTap(w);return}
    const all=[...p.querySelectorAll(".tw")];wordPop(+p.dataset.tx,all.indexOf(w),stripAcc(w.textContent))});
  el.querySelectorAll(".txtasks").forEach(bindTasks);
}
/* ---------- Zadania do tekstu: ogólny sens → szczegóły → „Znajdź w tekście” ---------- */
let FIND=null;
const ZAD=xi=>((window.ROSYJSKI_ZADANIA||{})[T.id]||[])[xi];
function txTasks(xi){const Z=ZAD(xi);if(!Z||!S.txTasks)return "";const n=(Z.mc||[]).length+(Z.tf||[]).length+(Z.find||[]).length;
  const mc=(m,j)=>`<div class="tq" data-k="m${j}"><p><b>${j===0?"Ogólny sens: ":""}</b>${esc(m.q)}</p><div class="gopts">${m.o.map((o,k)=>`<button type="button" class="kopt" data-mc="${j}|${k}">${esc(o)}</button>`).join("")}</div><div class="tfb"></div></div>`;
  return `<details class="txtasks" data-x="${xi}"><summary>${icon("check","inl")} Zadania do tekstu <span class="n">${n}</span></summary>
    <p class="note tip">Najpierw przeczytaj tekst bez tłumaczenia i spróbuj złapać ogólny sens.</p>
    ${(Z.mc||[]).slice(0,1).map(mc).join("")}
    ${(Z.tf||[]).length?`<h4>Prawda czy fałsz?</h4>`+Z.tf.map(([s],j)=>`<div class="tq" data-k="t${j}"><p>${esc(s)}</p><div class="tfrow"><button type="button" class="kopt" data-tf="${j}|1">Prawda</button><button type="button" class="kopt" data-tf="${j}|0">Fałsz</button></div><div class="tfb"></div></div>`).join(""):""}
    ${(Z.mc||[]).slice(1).map((m,j)=>mc(m,j+1)).join("")}
    ${(Z.find||[]).length?`<h4>Znajdź w tekście</h4>`+Z.find.map((f,j)=>`<div class="tq" data-k="f${j}"><p>${esc(f.q)}</p><button type="button" class="btn" data-find="${j}">${icon("tap")}<span>Stuknę słowo w tekście</span></button><div class="tfb"></div></div>`).join(""):""}
    <p class="tscore count"></p></details>`}
function bindTasks(d){const xi=+d.dataset.x,Z=ZAD(xi),R={};
  const score=()=>{const v=Object.values(R),ok=v.filter(Boolean).length;d.querySelector(".tscore").textContent=v.length?`Dobrze: ${ok} z ${v.length}`:""};
  const mark=(box,ok,html)=>{const f=box.querySelector(".tfb");f.innerHTML=`<div class="fb ${ok?"ok":"bad"}">${icon(ok?"check":"close")}<span>${html}</span></div>`;R[box.dataset.k]=ok;score();buzz(ok?12:20)};
  d.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const box=b.closest(".tq");
    if(b.dataset.mc){const [j,k]=b.dataset.mc.split("|").map(Number),m=Z.mc[j],ok=k===m.a;
      box.querySelectorAll("[data-mc]").forEach(q=>{q.disabled=true;const kk=+q.dataset.mc.split("|")[1];if(kk===m.a)q.classList.add("right");else if(q===b)q.classList.add("chosen")});
      mark(box,ok,ok?"<b>Dobrze!</b>":`<b>Nie.</b> Wróć do tekstu i sprawdź jeszcze raz.`)}
    if(b.dataset.tf){const [j,v]=b.dataset.tf.split("|").map(Number),t=Z.tf[j],ok=!!v===t[1];
      box.querySelectorAll("[data-tf]").forEach(q=>{q.disabled=true;const vv=+q.dataset.tf.split("|")[1];if(!!vv===t[1])q.classList.add("right");else if(q===b)q.classList.add("chosen")});
      mark(box,ok,ok?"<b>Dobrze!</b>":`<b>Nie.</b> To zdanie jest ${t[1]?"prawdziwe":"fałszywe"}.`)}
    if(b.dataset.find){const j=+b.dataset.find;FIND={xi,j,box,mark,Z};d.querySelectorAll("[data-find]").forEach(q=>q.classList.toggle("on",q===b));
      const p=$(`p.ru[data-tx="${xi}"]`);if(p){p.classList.add("finding");const r=p.getBoundingClientRect();if(r.top<60||r.top>innerHeight*.6)scrollBy({top:r.top-80,behavior:reduceMotion()?"auto":"smooth"})}
      toast("Stuknij słowo w tekście","info")}}}
function findTap(w){const F2=FIND,f=F2.Z.find[F2.j],tok=lowE(w.textContent),ok=f.w.some(x=>lowE(x)===tok);
  const p=w.closest("p.ru");p.classList.remove("finding");FIND=null;
  const btn=F2.box.querySelector("[data-find]");btn.disabled=true;btn.classList.remove("on");
  w.classList.add(ok?"fok":"fbad");setTimeout(()=>w.classList.remove("fbad"),1600);
  F2.mark(F2.box,ok,ok?`<b>Dobrze!</b> <span lang="ru">${ruH(w.textContent)}</span>`:`<b>Nie.</b> Szukane słowo: <span class="ans" lang="ru">${f.w.slice(0,3).map(ruH).join(" / ")}</span>`);
  F2.box.scrollIntoView({block:"center",behavior:reduceMotion()?"auto":"smooth"})}
/* ---------- Słowo w tekście → hasło ze słowniczka tekstu albo tematu (dopasowanie po rdzeniu, także wyrażenia) ---------- */
const PLACEHOLD=new Set(["кого","чего","кому","чему","кем","чём","ком","что-либо","кого-либо"]);
const lowE=w=>stripAcc(w).toLowerCase().replace(/ё/g,"е");
/* rdzeń hasła: bez -ся, końcówki bezokolicznika i końcowych samogłosek (суд, судь→суд, приговорить→приговор) */
const stemOf=w=>{w=lowE(w);let s=w.replace(/(ся|сь)$/,"").replace(/(ть|ти|чь)$/,"").replace(/[аеиоуыэюяйь]{1,2}$/,"");return s.length>=2?s:w};
const cpl=(a,b)=>{let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i};
let CZ_ENT=null;
function vocabEntries(xi){
  const out=[],add=(r,p,pri)=>{String(r).split(/\s+\/\s+/).forEach(v=>{const raw=(v.match(TW_RE)||[]).filter(t=>!PLACEHOLD.has(lowE(t)));if(raw.length)out.push({ru:r,pl:p,w:raw.map(lowE),st:raw.map(stemOf),cap:raw.map(t=>/^[А-ЯЁ]/.test(t)),pri})})};
  ((T.texts[xi]||{}).words||[]).forEach(([r,p])=>add(r,p,3));
  (T.words||[]).forEach(s=>s.groups.forEach(g=>g.items.forEach(([r,p])=>add(r,p,2))));
  (T.texts||[]).forEach((x,i)=>{if(i!==xi)(x.words||[]).forEach(([r,p])=>add(r,p,1))});
  /* zapas: baza częstych słów z Pisania (tylko pojedyncze słowa) */
  if(!CZ_ENT){CZ_ENT=[];const C=window.ROSYJSKI_CZESTE;if(C&&C.words)C.words.split("\n").forEach(l=>{const [r,p]=l.split("|");if(r&&p&&!/\s/.test(r.trim()))CZ_ENT.push([r.trim(),p.trim()])})}
  CZ_ENT.forEach(([r,p])=>add(r,p,0));
  return out;
}
/* czy forma z tekstu pasuje do słowa hasła: wspólny początek obejmuje rdzeń, a reszta to końcówka (najwyżej 5 liter) */
function wordScore(tok,cap,w,st,ecap){
  if(tok===w)return 3;
  if(cap&&!ecap)return 0; /* nazwa własna w środku zdania – tylko dokładne trafienie */
  const c=cpl(tok,w);if(c<Math.max(2,st.length-1)||tok.length-c>5||c<Math.min(3,tok.length))return 0;
  return 1+c/Math.max(w.length,tok.length)}
function lookupWord(xi,k){
  const raw=T.texts[xi].ru.match(TW_RE)||[],toks=raw.map(lowE),caps=raw.map((t,i)=>/^[А-ЯЁ]/.test(t)&&i>0&&!/[.!?»]\s*$/.test(T.texts[xi].ru.slice(0,T.texts[xi].ru.indexOf(t))));let best=null;
  vocabEntries(xi).forEach(e=>{const m=e.w.length;
    for(let o=0;o<m;o++){const st=k-o;if(st<0||st+m>toks.length)continue;
      let sum=0,okAll=true;for(let j=0;j<m;j++){const s=wordScore(toks[st+j],caps[st+j],e.w[j],e.st[j],e.cap[j]);if(!s){okAll=false;break}sum+=s}
      if(okAll){const sc=m*100+sum*10+e.pri;if(!best||sc>best.sc)best=Object.assign({sc},e);break}}});
  return best;
}
/* karta tematu z tym słowem (także jako część pary „a / b”) */
function inDeck(ru){const k=lowE(ru).replace(/\s+/g," ").trim();if(!k)return null;
  return DECK.find(c=>{const ck=lowE(c.ru).replace(/\s+/g," ").trim();return ck===k||ck.split(/\s*\/\s*/).includes(k)})||null}
function wordPop(xi,k,word){
  const m=lookupWord(xi,k),my=()=>store.get("my:"+T.id,[]).filter(x=>Array.isArray(x)&&x[0]);
  const have=m?(inDeck(m.ru)||inDeck(firstAlt(m.ru).split(/\s+\/\s+/)[0])):inDeck(word);
  const where=c=>c.src==="Moje"?"w Twoich słówkach („Moje”)":c.src==="Teksty"?"w słowniczku tekstu":c.src==="Zdania"?"w zdaniach do tłumaczenia":"na liście słówek";
  const o=sheet(`<div class="wpop"><p class="pw" lang="ru">${ruH(word)} ${sayBtn(word)}</p>
    ${m?`<p class="pm"><span lang="ru">${ruH(m.ru)}</span> – ${esc(m.pl)}</p>`:have?"":`<div id="wdict"><p class="pm none">Szukam w słowniku…</p></div>
      <input id="wpl" class="wpl" type="text" placeholder="Polskie tłumaczenie" autocomplete="off" aria-label="Tłumaczenie" hidden>`}
    ${have?`<p class="indeck">${icon("check")}<span>Już jest w fiszkach – ${where(have)}</span></p>`:""}
    <div class="acts"><button type="button" class="btn${have?" primary":""}" data-close>Zamknij</button>${have?"":`<button type="button" class="btn primary" id="wadd">${icon("plus")}<span>Do fiszek</span></button>`}</div></div>`,"Słowo z tekstu",true);
  if(have)return;
  /* U3: słowo spoza słowniczka – tłumaczenie ze słownika (bez wpisywania); wpisać trzeba tylko, gdy słownik go nie zna */
  let dres=null;
  if(!m){const show=()=>{const box=o.querySelector("#wdict"),inp=o.querySelector("#wpl");if(!box)return;
      if(dres){box.innerHTML=`<p class="pm"><span lang="ru">${ruH(dres.ru)}</span> – ${esc(dres.pl.length>160?dres.pl.slice(0,157)+"…":dres.pl)}</p>`;inp.value=dres.pl.split(/[;]/)[0].slice(0,80)}
      else{box.innerHTML=`<p class="pm none">Nie znalazłem w słowniku. Wpisz tłumaczenie, a dodasz je do fiszek.</p>`;inp.hidden=false}};
    const net=()=>netTranslate(word,t=>{dres=t?{ru:word.toLowerCase(),pl:t}:null;show()});
    dres=dictLookup(word);if(dres)show();else if(SLOWNIK_ST<2)loadSlownik(()=>{dres=dictLookup(word);dres?show():net()});else net()}
  o.querySelector("#wadd").onclick=()=>{
    const pair=m?[firstAlt(m.ru).split(/\s+\/\s+/)[0],m.pl]:dres&&o.querySelector("#wpl").hidden?[stripAcc(dres.ru),dres.pl.split(/[;]/)[0].slice(0,80)]:[lowE(word)===word.toLowerCase()?word.toLowerCase():word,(o.querySelector("#wpl").value||"").trim()];
    if(!pair[1]){toast("Wpisz polskie tłumaczenie","alert");o.querySelector("#wpl").focus();return}
    const list=my();
    if(inDeck(pair[0])||list.some(x=>lowE(x[0])===lowE(pair[0]))){toast("To słowo już jest w fiszkach tego tematu","info");closeLocal();return}
    list.push(pair);store.set("my:"+T.id,list);refreshDeck();if($("#wres"))renderSlowka();closeLocal();toast("Dodano do fiszek („Moje”)")};
}
const SPEEDS=[1,.85,.7];
function audioSrc(path,cb){
  /* iPad: plik przez fetch → blob (schemat rosyjski:// nie obsługuje zakresów bajtów); Android: bezpośrednio */
  if(location.protocol==="rosyjski:"&&window.fetch){fetch(path).then(r=>r.blob()).then(b=>cb(URL.createObjectURL(b))).catch(()=>cb(path))}
  else cb(path);
}
/* mini-odtwarzacz nad dolną nawigacją: widać go, gdy nagranie gra, a jego odtwarzacz jest poza ekranem albo w innej sekcji */
function mini(){const m=$("#mini");if(!m)return;
  const on=AUD&&AUDINFO&&(!AUD.paused||AUD.currentTime>0)&&(curTab!=="teksty"||!PLAYVIS);
  m.hidden=!on;if(!on)return;
  m.querySelector(".mt").textContent=AUDINFO.t;m.querySelector("#mplay").innerHTML=icon(AUD.paused?"play":"pause");
  m.querySelector("#mplay").setAttribute("aria-label",AUD.paused?"Odtwórz":"Pauza")}
function setupPlayer(box){
  const i=+box.dataset.p,x=T.texts[i],a=new Audio();a.preload="metadata";
  const btn=box.querySelector(".pbtn"),seek=box.querySelector(".pseek"),tm=box.querySelector(".ptime"),du=box.querySelector(".pdur"),sp=box.querySelector(".pspeed");
  let ready=false,seeking=false,si=0;
  const load=cb=>{if(ready)return cb();audioSrc(x.audio,u=>{a.src=u;ready=true;cb()})};
  const paint=()=>{const d=a.duration||0;if(!seeking)seek.value=d?Math.round(a.currentTime/d*1000):0;
    seek.style.setProperty("--p",(seek.value/10)+"%");tm.textContent=mmss(a.currentTime);if(d&&isFinite(d))du.textContent=mmss(d)};
  const setBtn=()=>{const on=!a.paused;btn.innerHTML=icon(on?"pause":"play");btn.setAttribute("aria-label",on?"Pauza":"Odtwórz nagranie");box.classList.toggle("on",on)};
  /* pozycja nagrania zapamiętana między wejściami do tematu */
  const pk="apos:"+T.id+":"+i;let lastSave=0;const savePos=()=>{lastSave=Date.now();store.set(pk,a.ended?0:Math.floor(a.currentTime))};
  a.addEventListener("timeupdate",()=>{paint();if(Date.now()-lastSave>2000)savePos()});a.addEventListener("durationchange",paint);
  a.addEventListener("loadedmetadata",()=>{const p=store.get(pk,0);if(p>2&&a.duration&&p<a.duration-2&&a.currentTime<1)a.currentTime=p;paint()});
  a.addEventListener("pause",savePos);
  const wave=on=>{document.querySelectorAll(".tix.playing").forEach(e=>e.classList.remove("playing"));if(on){const t=document.querySelector(`.tix[data-go="${i}"]`);if(t)t.classList.add("playing")}};
  a.addEventListener("play",()=>{setBtn();AUD=a;AUDINFO={i,t:x.t,toggle:()=>btn.click()};mini();wave(true)});a.addEventListener("pause",()=>{setBtn();mini();wave(false)});a.addEventListener("ended",()=>{a.currentTime=0;paint();setBtn();mini()});
  if(window.IntersectionObserver){const io=new IntersectionObserver(es=>{es.forEach(en=>{if(AUD===a){PLAYVIS=en.isIntersecting;mini()}})});io.observe(box)}
  a.addEventListener("error",()=>{if(ready)toast("Nie udało się odtworzyć nagrania","alert")});
  box.onclick=e=>{const b=e.target.closest("button");if(!b)return;const k=b.dataset.a;
    if(k==="play")load(()=>{if(a.paused){if(AUD&&AUD!==a)stopAudio();stopSpeak();AUD=a;a.playbackRate=SPEEDS[si];a.play().catch(()=>{});try{actOnce("t"+(T?T.id:"")+i,"r","listen")}catch(e){}}else a.pause()});
    if(k==="back")load(()=>{a.currentTime=Math.max(0,a.currentTime-5);paint()});
    if(k==="speed"){si=(si+1)%SPEEDS.length;a.playbackRate=SPEEDS[si];sp.textContent=String(SPEEDS[si]).replace(".",",")+"×"}};
  seek.oninput=()=>{seeking=true;seek.style.setProperty("--p",(seek.value/10)+"%");if(a.duration)tm.textContent=mmss(seek.value/1000*a.duration)};
  seek.onchange=()=>{load(()=>{const go=()=>{a.currentTime=seek.value/1000*a.duration;seeking=false;paint()};a.duration?go():a.addEventListener("loadedmetadata",go,{once:true})})};
  if(!/^rosyjski:/.test(location.protocol))load(()=>{});
}

/* ---------- Odmiana: karta na czasownik, końcówki pogrubione, bez przewijania w bok ---------- */
function stemSplit(forms){
  let p=forms[0]||"";forms.forEach(f=>{while(p&&!f.startsWith(p))p=p.slice(0,-1)});
  /* akcent wstawiony w całe słowo, potem podział na temat i (pogrubioną) końcówkę */
  return f=>{const af=accent(f),ai=af.indexOf("\u0301"),cut=ai>=0&&ai<=p.length?p.length+1:p.length;
    return `<span class="st">${esc(af.slice(0,cut))}</span><span class="en">${esc(af.slice(cut))}</span>`};
}
function renderCzas(){
  const C=T.conj,V=C.verbs,vs=Object.keys(V);
  $("#czasowniki").innerHTML=tabhead("Czasowniki")+`
    ${C.note?`<p class="info">${icon("info")}<span>${esc(C.note)}</span></p>`:""}${ttsAvailable()?`<p class="note tip">Stuknij formę, żeby ją usłyszeć.</p>`:""}
    <div class="verbs">${vs.map(v=>{const x=V[v],sp=stemSplit(x.pr),sa=x.pa?stemSplit(x.pa):null;
      return `<article class="verb"><header><b lang="ru">${ruH(v)}</b><span>${esc(x.pl)}</span>${sayBtn(v)}</header>
        <div class="forms"><div><h5>Teraźniejszy / przyszły</h5><ol lang="ru">${x.pr.map((f,i)=>`<li${ttsAvailable()?` data-say="${esc(PERS_SHORT[i]+" "+f)}" class="sayable"`:""}><i>${PERS_SHORT[i]}</i><span>${sp(f)}</span></li>`).join("")}</ol></div>
        ${sa?`<div><h5>Przeszły</h5><ol lang="ru">${x.pa.map((f,i)=>`<li${ttsAvailable()?` data-say="${esc(PAST_SHORT[i]+" "+f)}" class="sayable"`:""}><i>${PAST_SHORT[i]}</i><span>${sa(f)}</span></li>`).join("")}</ol></div>`:""}</div></article>`}).join("")}</div>`;
}

/* ---------- Teoria ----------
   T.theory=[{h, blocks:[{h}|{p}|{rule}|{warn}|{ex:[[ru,pl]]}|{tr:[[z,na,pl]]}|{tbl:{head,rows,ru:[kolumny po rosyjsku]}}]}]
   W tekście: **pogrubienie**, [[po rosyjsku]] (z akcentami). */
function ruIn(x){return String(x).split(/(\*\*[\s\S]+?\*\*)/).map(q=>q.startsWith("**")&&q.endsWith("**")?`<b>${ruH(q.slice(2,-2))}</b>`:ruH(q)).join("")}
function inl(s){return String(s).split(/(\[\[[\s\S]+?\]\]|\*\*[\s\S]+?\*\*)/).map(p=>p.startsWith("[[")?`<span lang="ru" class="ru">${ruIn(p.slice(2,-2))}</span>`:p.startsWith("**")&&p.endsWith("**")?`<b>${esc(p.slice(2,-2))}</b>`:esc(p)).join("")}
function sayAttr(ru){return ttsAvailable()?` data-say="${esc(stripAcc(ru).replace(/\*\*/g,""))}" class="sayable"`:""}
function thBlock(b){
  if(b.h)return `<h3 class="th3">${inl(b.h)}</h3>`;
  if(b.p)return `<p class="tp">${inl(b.p)}</p>`;
  if(b.rule)return `<div class="info trule">${icon("info")}<span>${inl(b.rule)}</span></div>`;
  if(b.warn)return `<div class="info twarn">${icon("alert")}<span>${inl(b.warn)}</span></div>`;
  if(b.ex)return `<ul class="tex">${b.ex.map(([r,p])=>`<li${sayAttr(r)}><span lang="ru">${ruIn(r)}</span><small>${esc(p)}</small></li>`).join("")}</ul>`;
  if(b.tr)return `<div class="ttrs">${b.tr.map(([a,z,p])=>`<div class="ttr"><p class="from" lang="ru">${ruIn(a)}</p><p class="to"${sayAttr(z)}>${icon("right","inl")}<span lang="ru">${ruIn(z)}</span></p><small>${esc(p)}</small></div>`).join("")}</div>`;
  if(b.tbl){const t=b.tbl,ru=new Set(t.ru||[]),wide=(t.head||t.rows[0]).length>=4,cell=(c,i)=>ru.has(i)&&!/\[\[|\*\*/.test(c)?`<span lang="ru"${wide?"":' class="rc"'}>${ruIn(c)}</span>`:inl(c);
    return `<div class="ttabw"><table class="ttab">${t.head?`<thead><tr>${t.head.map((c,i)=>`<th>${/[А-Яа-яЁё]/.test(c)&&!/[ąćęłńóśźżA-Za-z]/.test(c)?cell(c,i):inl(c)}</th>`).join("")}</tr></thead>`:""}<tbody>${t.rows.map(r=>`<tr>${r.map((c,i)=>`<td>${cell(c,i)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`}
  return ""}
function renderTeoria(){
  const L=T.theory;
  $("#teoria").innerHTML=tabhead("Teoria")+`
    ${L.length>1?`<div class="chips scroll" id="thnav" role="navigation" aria-label="Lekcje">${L.map((l,i)=>`<button type="button" class="chip" data-go="les${i}">${i+1}. ${esc(l.h)}</button>`).join("")}</div>`:""}
    ${ttsAvailable()?`<p class="note tip">Stuknij przykład po rosyjsku, żeby go usłyszeć.</p>`:""}
    ${L.map((l,i)=>`<article class="lesson" id="les${i}"><h2 class="th2">${L.length>1?`<span class="n">${i+1}</span>`:""}${esc(l.h)}</h2>${l.blocks.map(thBlock).join("")}</article>`).join("")}`;
  $("#teoria").onclick=e=>{const b=e.target.closest("[data-go]");if(!b)return;const t=$("#"+b.dataset.go);if(t)scrollTo({top:t.getBoundingClientRect().top+scrollY-130,behavior:reduceMotion()?"auto":"smooth"})};
}

/* ---------- Ćwiczenia ---------- */
const KLIK=()=>S.ansMode!=="type";
function exBlock(id,num,q,ru,sub){
  if(KLIK()){const K=KEYS[id];K.m=klModel(id,K,q);
    return `<div class="ex klik" id="${id}"><p class="q"${ru?' lang="ru"':""}><span class="n">${num}</span>${ru?ruH(q):esc(q)}${sub?` <small class="exsub" lang="pl">(${esc(sub)})</small>`:""}</p>
    <input type="hidden" id="in-${id}">${klHTML(id,K.m)}
    <div class="acts kshow"><button type="button" class="btn text" data-show="${id}">Pokaż odpowiedź</button></div>
    <div class="fb" id="fb-${id}" hidden></div></div>`}
  return `<div class="ex" id="${id}"><p class="q"${ru?' lang="ru"':""}><span class="n">${num}</span>${ru?ruH(q):esc(q)}${sub?` <small class="exsub" lang="pl">(${esc(sub)})</small>`:""}</p>
    <input id="in-${id}" class="rukin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="ru" enterkeyhint="done" placeholder="Wpisz po rosyjsku" aria-label="Odpowiedź do zadania ${num}"${S.exKbd?' inputmode="none"':""}>
    <div class="acts"><button type="button" class="btn primary" data-chk="${id}">Sprawdź</button><button type="button" class="btn text" data-show="${id}">Pokaż odpowiedź</button></div>
    <div class="fb" id="fb-${id}" hidden></div></div>`;
}
/* ======================================================================
   KLIK – odpowiadanie bez klawiatury (5.1)
   - jedno słowo: wybór z 4 form albo wybór końcówki do gotowego rdzenia
   - kilka słów: układanie z kafelków (z fałszywymi formami)
   Formy-pułapki: najpierw prawdziwe formy z danych aplikacji (ten sam rdzeń),
   potem formy z nawiasu w poleceniu, na końcu zamiana końcówki.
   ====================================================================== */
const KL_CYR=/[А-Яа-яЁё́-]+/g;
const klLow=w=>String(w).replace(/́/g,"").toLowerCase().replace(/ё/g,"е");
let KL_BANK=null;
/* wszystkie rosyjskie słowa ze wszystkich tematów (teoria, ćwiczenia, teksty, słówka) */
function klBank(){
  if(KL_BANK)return KL_BANK;const set=new Set();
  const walk=o=>{if(o==null)return;if(typeof o==="string"){(o.replace(/\[|\]|\|/g," ").match(KL_CYR)||[]).forEach(t=>{t=t.replace(/^-+|-+$/g,"").replace(/́/g,"");if(t.length>=2&&/[а-яё]/i.test(t))set.add(t.toLowerCase())});return}
    if(Array.isArray(o)){o.forEach(walk);return}if(typeof o==="object")Object.keys(o).forEach(k=>{if(k!=="audio"&&k!=="id")walk(o[k])})};
  TOPICS.forEach(walk);
  KL_BANK={all:[...set],by:new Map};
  KL_BANK.all.forEach(w=>{const k=klLow(w).slice(0,2);if(!KL_BANK.by.has(k))KL_BANK.by.set(k,[]);KL_BANK.by.get(k).push(w)});
  return KL_BANK}
/* odmiany zaimków osobowych i kilku częstych zaimków – formy z jednej rodziny są najlepszą pułapką */
const KL_FAM=[["я","меня","мне","мной","мною"],["ты","тебя","тебе","тобой"],["он","его","ему","им","нём","него","нему","ним"],["она","её","ей","ею","неё","ней","нею"],["оно","его","ему","им","нём"],["мы","нас","нам","нами"],["вы","вас","вам","вами"],["они","их","им","ими","них","ним","ними"],["себя","себе","собой"],
  ["кто","кого","кому","кем","ком"],["что","чего","чему","чем","чём"],["чей","чья","чьё","чьи","чьего","чьей","чьих"],["весь","вся","всё","все","всего","всей","всех","всем","всеми"],["один","одна","одно","одни","одного","одной","одному","одним","одних"],
  ["два","две","двух","двум","двумя"],["три","трёх","трём","тремя"],["четыре","четырёх","четырём","четырьмя"]];
/* deterministyczne losowanie – te same opcje po powrocie do zadania */
function klRng(seed){let h=2166136261;for(const c of String(seed)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const klShuf=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const KL_ADJE=["ыми","ими","ого","его","ому","ему","ый","ий","ая","яя","ое","ее","ые","ие","ую","юю","ых","их","ым","им","ой","ей"],KL_NOUNE=["ами","ями","ам","ям","ах","ях","ов","ев","ей","ой","ом","ем","а","я","у","ю","о","е","ы","и"];
const klBadSpell=w=>/[кгхжшчщ]ы|[жшчщ]я|[жшчщ]ю|[кгх]я|[кгх]ю|[аеиоуыэюя]ь|^ь|ьь/.test(klLow(w));
/* pułapki dla jednego słowa */
function klDistract(word,q,n,rng,bankOnly){
  const w=klLow(word),out=[],seen=new Set([w]),add=x=>{const k=klLow(x);if(!k||seen.has(k)||k.length<1)return;seen.add(k);out.push(x)};
  /* 1. formy podane w nawiasie: „(мне, меня)” albo forma podstawowa „(встреча)” */
  const par=[...String(q||"").matchAll(/\(([^)]*)\)/g)].map(m=>m[1]);
  let closed=false;
  par.forEach(p=>{const ws=(p.match(KL_CYR)||[]).map(t=>t.replace(/\u0301/g,""));if(!ws.length||ws.length>8||!ws.every(t=>/[а-яё]/i.test(t)))return;
    /* zamknięta lista w nawiasie, w której jest poprawna odpowiedź – tylko te opcje */
    if(ws.length>=3&&ws.some(t=>klLow(t)===w)){closed=true;ws.forEach(t=>add(t));return}
    if(ws.length<=3)ws.forEach(t=>{if(ws.length>1||cplK(klLow(t),w)>=2)add(t.toLowerCase())})});
  if(closed)return klShuf(out,rng).slice(0,n);
  /* 2. ta sama rodzina zaimka */
  KL_FAM.forEach(f=>{if(f.map(klLow).includes(w))klShuf(f,rng).forEach(add)});
  /* 3. prawdziwe formy z tym samym rdzeniem */
  if(out.length<n){const B=klBank(),cands=(B.by.get(w.slice(0,2))||[]).map(c=>{const k=klLow(c),p=cplK(k,w),need=Math.max(2,Math.min(w.length-1,3),Math.max(k.length,w.length)-4);
      return p>=need&&Math.abs(k.length-w.length)<=3&&k!==w?{c,s:p*10-Math.abs(k.length-w.length)+rng()}:null}).filter(Boolean).sort((a,b)=>b.s-a.s);
    cands.slice(0,12).forEach(x=>{if(out.length<n+2)add(x.c)})}
  /* 4. zamiana końcówki */
  /* 4a. czasowniki: tylko końcówki osobowe (bez doklejania końcówek rzeczownika) */
  const verb=/(ся|сь|ть|ти|чь|шь|ет|ёт|ит|ют|ут|ат|ят|ется|ётся|ится|ются|утся|атся|ятся|юсь|усь)$/.test(w)&&!adj0(w)&&!/(дцать|десят|сят|ьдесят)$/.test(w);
  if(out.length<n&&!bankOnly&&verb&&!/-/.test(w)){
    const refl=/(ся|сь)$/.test(w),base=refl?w.slice(0,-2):w,raw=word.toLowerCase().replace(/\u0301/g,"");
    const PE=["ешь","ёшь","ишь","ете","ёте","ите","ет","ёт","ит","ем","ём","им","ют","ут","ат","ят","ю","у"].find(e=>base.endsWith(e)&&base.length-e.length>=2);
    if(PE){const fam=/ё/.test(PE)?["у","ёшь","ёт","ём","ёте","ут"]:/и|ат|ят/.test(PE)?["ю","ишь","ит","им","ите","ят"]:["ю","ешь","ет","ем","ете","ют"];
      const stem=raw.slice(0,base.length-PE.length);
      klShuf(fam,rng).forEach(e2=>{if(out.length>=n||e2===PE)return;let f=stem+e2;if(/[жшчщ]$/.test(stem)&&/^[юя]/.test(e2))f=stem+(e2==="ю"?"у":"ат");if(refl)f+=/[аеёиоуыэюя]$/.test(f)?"сь":"ся";if(!klBadSpell(f))add(f)})}}
  /* 4b. zamiana końcówki (rzeczowniki, przymiotniki) */
  const nounOk=!verb&&!/-/.test(w)&&!KL_FAM.some(f=>f.map(klLow).includes(w));
  const num=/(дцат|десят|сот)/.test(w),softM=w.match(/ь(ю)?$/);
  if(out.length<n&&!bankOnly&&nounOk&&softM&&w.length>=5){const stem=word.toLowerCase().replace(/\u0301/g,"").slice(0,w.length-softM[0].length);
    klShuf(num?["ь","и","ью"]:["ь","и","ью","ей","ям","ями","ях"],rng).forEach(e2=>{if(out.length<n)add(stem+e2)})}
  if(out.length<n&&!bankOnly&&nounOk&&!num&&!softM&&!/[ьй]$/.test(w)){const adj=KL_ADJE.find(e=>w.endsWith(e)&&w.length-e.length>=3),L=adj?KL_ADJE:KL_NOUNE,e=adj||L.find(e=>w.endsWith(e)&&w.length-e.length>=2)||"",stem=word.toLowerCase().replace(/\u0301/g,"").slice(0,w.length-e.length);
    const soft=/[ьйяеёюи]$/.test(e)&&!/[жшчщцкгх]$/.test(stem);
    klShuf(L,rng).forEach(e2=>{if(out.length<n&&e2!==e&&!/[ьй]$/.test(stem)){const f=stem+e2;const sib=/[жшчщц]$/.test(stem),vel=/[кгх]$/.test(stem);if(!klBadSpell(f)&&(!adj||(sib?!/^[оыяю]/.test(e2):vel?!/^[ыяюе]/.test(e2)||e2==="ее":/^[еияю]/.test(e2)===soft)))add(f)}})}
  return klShuf(out,rng).slice(0,n)}
const adj0=w=>/(ый|ий|ой|ая|яя|ое|ее|ые|ие|ого|его|ому|ему|ым|им|ых|их|ую|юю|ыми|ими)$/.test(w)&&!/(ешь|ишь)$/.test(w);
function cplK(a,b){let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;return i}
/* tokeny odpowiedzi (bez interpunkcji) */
const klToks=s=>(String(s).match(/[^\s.,!?;:«»„“”"…()–—]+(?:-[^\s.,!?;:«»„“”"…()–—]+)*/g)||[]).filter(t=>t!=="-");
/* odpowiedź do pokazania w trybie klikania: pierwszy wariant klucza */
function klMain(K){return (K.a&&K.a[0])||K.k||""}
/* model zadania: {mode:"pick"|"end"|"tiles", opts, stem?, toks?} */
function klModel(id,K,q){
  if(K.opts){const r0=klRng((T?T.id:"")+"|"+id);return {mode:"pick",opts:klShuf(K.opts,r0)}}
  const main=klMain(K),toks=klToks(main),rng=klRng((typeof T!=="undefined"&&T?T.id:"")+"|"+id+"|"+main);
  if(toks.length===1){
    const opts=klShuf([toks[0],...klDistract(toks[0],q,5,rng)],rng);
    const pref=opts.reduce((p,o)=>p.slice(0,cplK(p,o.toLowerCase())),opts[0].toLowerCase());
    const endOk=pref.length>=Math.max(3,toks[0].length-4)&&opts.every(o=>o.length>pref.length);
    const pm=(typeof S!=="undefined"&&S.pickMode)||"mix",useEnd=endOk&&(pm==="end"||(pm==="mix"&&rng()<.5));
    return useEnd?{mode:"end",opts,stem:opts[0].slice(0,pref.length)}:{mode:"pick",opts}}
  /* kafelki: słowa odpowiedzi + do 3 fałszywych form */
  const fake=[],used=new Set(toks.map(klLow));
  klShuf(toks.map((t,i)=>i),rng).forEach(i=>{if(!S.tileFakes||fake.length>=Math.min(3,Math.max(1,Math.round(toks.length/3))))return;const t=toks[i];if(t.length<4)return;
    const d=klDistract(t,"",1,rng,true)[0];if(d&&!used.has(klLow(d))){used.add(klLow(d));fake.push(/^[А-ЯЁ]/.test(t)?d[0].toUpperCase()+d.slice(1):d)}});
  return {mode:"tiles",toks,tiles:klShuf(toks.concat(fake).map((t,i)=>({t,i})),rng)}}
/* HTML zadania w trybie klikania */
function klHTML(id,M){
  if(M.mode==="pick")return `<div class="kopts" role="group" aria-label="Wybierz formę">${M.opts.map(o=>`<button type="button" class="kopt" lang="ru" data-kv="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
  if(M.mode==="end")return `<div class="kend"><span class="kstem" lang="ru">${esc(M.stem)}<i>…</i></span><div class="kopts" role="group" aria-label="Wybierz końcówkę">${M.opts.map(o=>`<button type="button" class="kopt" lang="ru" data-kv="${esc(o)}" aria-label="${esc(o)}">-${esc(o.slice(M.stem.length))}</button>`).join("")}</div></div>`;
  return `<div class="ktiles"><div class="kline" lang="ru" aria-live="polite"><span class="kph">Stukaj słowa w kolejności</span></div>
    <div class="kpool" role="group" aria-label="Kafelki">${M.tiles.map((x,j)=>`<button type="button" class="ktile" lang="ru" data-kt="${j}">${esc(x.t)}</button>`).join("")}</div>
    <div class="acts"><button type="button" class="btn primary" data-kchk="${id}">Sprawdź</button><button type="button" class="btn text" data-kclr="${id}">Wyczyść</button></div></div>`}
/* kafelki: stuknięcie przenosi słowo do zdania, stuknięcie w zdaniu – z powrotem */
function klTileClick(box,btn){
  const line=box.querySelector(".kline"),ph=line.querySelector(".kph");
  if(btn.closest(".kline")){const j=btn.dataset.kt;btn.remove();const src=box.querySelector(`.kpool [data-kt="${j}"]`);if(src)src.disabled=false;if(!line.querySelector(".ktile")&&ph)ph.hidden=false;return}
  if(btn.disabled)return;btn.disabled=true;if(ph)ph.hidden=true;
  const c=document.createElement("button");c.type="button";c.className="ktile in";c.lang="ru";c.dataset.kt=btn.dataset.kt;c.textContent=btn.textContent;line.appendChild(c);buzz(4)}
const klLine=box=>[...box.querySelectorAll(".kline .ktile")].map(b=>b.textContent).join(" ");
function klClear(box){box.querySelectorAll(".kline .ktile").forEach(b=>b.remove());box.querySelectorAll(".kpool .ktile").forEach(b=>b.disabled=false);const ph=box.querySelector(".kph");if(ph)ph.hidden=false}
/* po odpowiedzi: zaznacz wybraną opcję i zablokuj */
function klLock(box,val,ok){if(!box)return;box.querySelectorAll(".kopt").forEach(b=>{b.disabled=true;const v=klLow(b.dataset.kv);b.classList.toggle("chosen",v===klLow(val));b.classList.toggle("right",ok&&v===klLow(val))});
  box.querySelectorAll(".ktile").forEach(b=>b.disabled=true);box.querySelectorAll("[data-kchk],[data-kclr]").forEach(b=>b.hidden=true)}
/* poprawna forma z podświetleniem miejsca, w którym różni się od wybranej (zwykle końcówka) */
function klDiff(given,correct){
  const g=klLow(given).split(/\s+/),c=String(correct).split(/\s+/);
  return c.map((w,i)=>{const lw=klLow(w),gw=g[i]||"";if(lw===gw)return ruH(w);const p=cplK(lw,gw),base=w.replace(/́/g,"");
    /* akcent stawiamy w całym słowie, dopiero potem dzielimy na rdzeń i końcówkę */
    const A=accent(w);let k=0,cnt=0;while(k<A.length&&cnt<p){if(A[k]!=="\u0301")cnt++;k++}if(A[k]==="\u0301")k++;
    return p>=Math.min(3,base.length-1)&&p<base.length?`${esc(A.slice(0,k))}<mark>${esc(A.slice(k))}</mark>`:`<mark>${esc(A)}</mark>`}).join(" ")}
/* jedna linijka reguły do błędu */
function klRule(K){return K.rule&&S.exRule?`<span class="krule">${icon("info","inl")}<span>${inl(K.rule)}</span></span>`:""}
/* ---------- reguły do treningu (po etykiecie zadania) ---------- */
const KL_NOUN={"Dopełniacz lp.":"D. lp.: m. i n. **-а/-я** (стола, моря), ż. **-ы/-и** (книги – po к, г, х, ж, ш, ч, щ zawsze -и); na -ия → **-ии**; ż. na -ь → **-и**.",
 "Celownik lp.":"C. lp.: m. i n. **-у/-ю** (столу), ż. **-е** (книге); na -ия → **-ии**; ż. na -ь → **-и**.",
 "Biernik lp.":"B. lp.: ż. na -а/-я → **-у/-ю**; m. żywotny = dopełniacz (брата), m. nieżywotny i n. = mianownik; ż. na -ь bez zmian.",
 "Narzędnik lp.":"N. lp.: m. i n. **-ом/-ем** (pod akcentem -ём), ż. **-ой/-ей**; po ж, ш, ч, щ, ц bez akcentu **-ем/-ей**; ż. na -ь → **-ью**.",
 "Miejscownik lp.":"Ms. lp.: **-е** (о столе); na -ия, -ие, -ий → **-ии**; ż. na -ь → **-и**; wyjątki в/на + **-у́** (в лесу́).",
 "Mianownik lm.":"M. lm.: m. i ż. **-ы/-и** (po к, г, х, ж, ш, ч, щ → -и); n. **-а/-я**; część m. ma **-а́** (города́).",
 "Dopełniacz lm.":"D. lm.: m. **-ов/-ев** (po ж, ш, ч, щ i na -ь → **-ей**); ż. i n. na -а/-о → **zero** (книг, мест); na -ия/-ие → **-ий**; ż. na -ь → **-ей**.",
 "Celownik lm.":"C. lm.: zawsze **-ам/-ям**.",
 "Biernik lm.":"B. lm.: nieżywotne = mianownik, żywotne = dopełniacz (вижу студентов).",
 "Narzędnik lm.":"N. lm.: zawsze **-ами/-ями** (wyjątki: людьми́, детьми́).",
 "Miejscownik lm.":"Ms. lm.: zawsze **-ах/-ях**."};
const KL_ADJ={"Dopełniacz":"Przymiotnik D.: m. i n. **-ого/-его**, ż. **-ой/-ей**, lm. **-ых/-их**.",
 "Celownik":"Przymiotnik C.: m. i n. **-ому/-ему**, ż. **-ой/-ей**, lm. **-ым/-им**.",
 "Biernik":"Przymiotnik B.: ż. **-ую/-юю**; m. i lm.: żywotne = dopełniacz, nieżywotne = mianownik; n. = mianownik.",
 "Narzędnik":"Przymiotnik N.: m. i n. **-ым/-им**, ż. **-ой/-ей**, lm. **-ыми/-ими**.",
 "Miejscownik":"Przymiotnik Ms.: m. i n. **-ом/-ем**, ż. **-ой/-ей**, lm. **-ых/-их**.",
 "Mianownik":"Przymiotnik M.: m. **-ый/-ий/-ой**, ż. **-ая/-яя**, n. **-ое/-ее**, lm. **-ые/-ие** (po к, г, х, ж, ш, ч, щ → -и-).",
 "forma krótka":"Forma krótka: m. bez końcówki (прочитан), ż. **-а**, n. **-о**, lm. **-ы**; w imiesłowach -нн- → **-н-**."};
const KL_PRON={"Dopełniacz":"Zaimki D. = B.: меня, тебя, его, её, нас, вас, их; po przyimku z н-: у него, у неё, у них.",
 "Celownik":"Zaimki C.: мне, тебе, ему, ей, нам, вам, им; po przyimku: к нему, к ней, к ним.",
 "Biernik":"Zaimki B.: меня, тебя, его, её, нас, вас, их; po przyimku: про него, на неё.",
 "Narzędnik":"Zaimki N.: мной, тобой, им, ей, нами, вами, ими; po przyimku: с ним, с ней, с ними.",
 "Miejscownik":"Zaimki Ms. (zawsze z przyimkiem): обо мне, о тебе, о нём, о ней, о нас, о вас, о них."};
function drillRule(lab){const t=typeof T!=="undefined"&&T?T:{};lab=String(lab||"");
  if(t.drillRules&&t.drillRules[lab])return t.drillRules[lab];
  if(/^rz/.test(t.id||"")&&KL_NOUN[lab])return KL_NOUN[lab];
  const cas=Object.keys(KL_ADJ).find(c=>lab.startsWith(c));
  if(/^zaimos/.test(t.id||"")){const c=Object.keys(KL_PRON).find(c=>lab.startsWith(c));if(c)return KL_PRON[c]}
  if(/^(prz|im|zaimten)/.test(t.id||"")&&cas)return KL_ADJ[cas];
  return t.drillRule||REG().drill||""}
const REG=()=>((window.ROSYJSKI_REGULY||{})[T&&T.id]||{});
window.__kl=()=>KEYS;
window.__fx=(k,a,b)=>k==="sfx"?sfx(a,b):k==="word"?newsWordPop(a,b||"",null):k==="combo"?comboPop(a):k==="hit"?(tapF(a||523,b||.6),flash(document.querySelector(".orb.center")||document.body)):confetti(a,b);

/* ---------- Rosyjska klawiatura w aplikacji (Ćwiczenia, trening odmiany, fiszki z wpisywaniem) ----------
   Pole z klasą „rukin”: przy włączonej klawiaturze telefon nie pokazuje swojej (inputmode=none).
   Przytrzymaj е → ё, ь → ъ. „Klawiatura telefonu” przełącza na systemową. */
let KB=null,KB_IN=null;
function kbdEl(){
  if(KB)return KB;KB=document.createElement("div");KB.id="rukbd";KB.className="rukbd";KB.hidden=true;KB.setAttribute("role","group");KB.setAttribute("aria-label","Rosyjska klawiatura");
  const row=s=>`<div class="kr">${s.split(" ").map(c=>`<button type="button" class="kk" data-c="${c}" lang="ru" aria-label="${c}">${c}${c==="е"?'<sup>ё</sup>':c==="ь"?'<sup>ъ</sup>':""}</button>`).join("")}</div>`;
  KB.innerHTML=row("й ц у к е н г ш щ з х")+row("ф ы в а п р о л д ж э")+`<div class="kr">${row("я ч с м и т ь б ю").slice(16,-6)}<button type="button" class="kk kw" data-c="bk" aria-label="Usuń">⌫</button></div>
    <div class="kr"><button type="button" class="kk kw ksys" data-c="sys" aria-label="Klawiatura telefonu">${icon("keyboard")}</button><button type="button" class="kk kw" data-c="-" aria-label="Łącznik">-</button><button type="button" class="kk kspace" data-c=" " aria-label="Spacja">spacja</button><button type="button" class="kk kw kok" data-c="ok" aria-label="Sprawdź">OK</button></div>`;
  document.body.appendChild(KB);
  let t=null,long=false;
  const put=s=>{const i=KB_IN;if(!i)return;const a=i.selectionStart??i.value.length,b=i.selectionEnd??a;
    if(s==="bk"){if(a===b&&a>0){i.value=i.value.slice(0,a-1)+i.value.slice(b);i.setSelectionRange(a-1,a-1)}else{i.value=i.value.slice(0,a)+i.value.slice(b);i.setSelectionRange(a,a)}}
    else{i.value=i.value.slice(0,a)+s+i.value.slice(b);i.setSelectionRange(a+s.length,a+s.length)}
    i.dispatchEvent(new Event("input",{bubbles:true}));buzz(4)};
  KB.addEventListener("pointerdown",e=>{e.preventDefault();const k=e.target.closest(".kk");if(!k)return;k.classList.add("down");long=false;
    const c=k.dataset.c;if(c==="е"||c==="ь"){t=setTimeout(()=>{long=true;put(c==="е"?"ё":"ъ")},380)}});
  const up=e=>{clearTimeout(t);KB.querySelectorAll(".down").forEach(x=>x.classList.remove("down"));const k=e.target.closest&&e.target.closest(".kk");if(!k||e.type!=="pointerup")return;if(long)return;
    const c=k.dataset.c;
    if(c==="sys"){S.exKbd=false;saveSettings();$$(".rukin").forEach(x=>x.removeAttribute("inputmode"));const i=KB_IN;kbdHide();if(i){i.blur();setTimeout(()=>i.focus(),60)}toast("Klawiatura telefonu – wrócisz do tej w Ustawieniach","info");return}
    if(c==="ok"){const i=KB_IN;if(i)i.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}));return}
    put(c)};
  KB.addEventListener("pointerup",up);KB.addEventListener("pointercancel",up);KB.addEventListener("pointerleave",up);
  return KB}
function kbdShow(i){if(!S.exKbd)return;const k=kbdEl();KB_IN=i;k.hidden=false;document.body.classList.add("kbdon");
  requestAnimationFrame(()=>{document.body.style.setProperty("--kbh",k.offsetHeight+"px");const r=i.getBoundingClientRect();if(r.bottom>innerHeight-k.offsetHeight-12)scrollBy({top:r.bottom-(innerHeight-k.offsetHeight-24),behavior:"auto"})})}
function kbdHide(){if(KB)KB.hidden=true;KB_IN=null;document.body.classList.remove("kbdon")}
document.addEventListener("focusin",e=>{const i=e.target;if(i.classList&&i.classList.contains("rukin")){if(S.exKbd){i.setAttribute("inputmode","none");kbdShow(i)}}else if(KB&&!KB.hidden&&!(KB.contains(i)))kbdHide()});
document.addEventListener("focusout",e=>{if(e.target.classList&&e.target.classList.contains("rukin"))setTimeout(()=>{const a=document.activeElement;if(!(a&&a.classList&&a.classList.contains("rukin")))kbdHide()},120)});
const latWarn=`${icon("alert")}<span><b>Piszesz łacińskimi literami.</b> Przełącz klawiaturę telefonu na rosyjską albo włącz klawiaturę w aplikacji (Ustawienia → Ćwiczenia).</span>`;
function renderCw(){
  let h="",n=0;
  if(T.gaps){n++;h+=`<div class="block"><h3 style="font-size:1.25rem">${n}. ${esc(T.gaps.title||"Uzupełnij luki")}</h3><p class="note">Literę ё możesz pisać jako е.</p></div>`;
    T.gaps.items.forEach((g,i)=>{const id="g"+i;KEYS[id]={a:g.a.flatMap(alts),k:g.k||g.a.map(firstAlt).join(" · "),pl:g.pl,rule:g.rule||T.gaps.rule||REG().gaps};h+=exBlock(id,(i+1)+".",g.q,true)})}
  if(T.trans&&T.trans.length){n++;h+=`<div class="block"><h3 style="font-size:1.25rem">${n}. Przetłumacz na rosyjski</h3><p class="note">${KLIK()?"Ułóż zdanie z kafelków. Część z nich to fałszywe formy. Szyk może się różnić.":"Szyk wyrazów może się różnić. Po pierwszym błędzie masz drugą próbę, potem aplikacja pokaże odpowiedź."}</p></div>`;
    T.trans.forEach((t,i)=>{const id="t"+i;KEYS[id]={a:t[1].flatMap(alts),k:t[1].map(firstAlt).slice(0,3).join(" · "),free:true,rule:T.transRule||REG().trans};h+=exBlock(id,(i+1)+".",t[0],false)})}
  exOrder().forEach(si=>{const set=T.exsets[si],lv=exLevel(set);n++;h+=`<div class="block exset" id="set${si}"><p class="exlv lv${lv}">${["","Poziom 1 · forma","Poziom 2 · wyrażenie w zdaniu","Poziom 3 · tłumaczenie"][lv]}</p><h3 style="font-size:1.25rem">${n}. ${esc(set.title)}</h3>${set.note&&exNote(set.note,lv)?`<p class="note">${esc(exNote(set.note,lv))}</p>`:""}</div>`;
    set.items.forEach((g,i)=>{const id="x"+si+"_"+i;KEYS[id]={a:g.a.flatMap(alts),k:g.k||firstAlt(g.a[0]),pl:g.pl,free:!!set.free,rule:g.rule||set.rule||(REG().sets||[])[si],opts:g.opts};h+=exBlock(id,(i+1)+".",g.q,!set.pl,g.sub)})});
  if((T.conj||T.drill)&&S.drillOn){n++;h+=`<div class="block exset" id="setdr"><h3 style="font-size:1.25rem">${n}. ${T.drillTitle||(T.drill?"Trening: odmiana i imiesłowy":"Trening odmiany")}</h3><p class="note">${KLIK()?(T.drill?"Losowe zadania bez limitu. Wybierz formę.":"Losowy czasownik i osoba. Wybierz formę."):(T.drill?"Losowe zadania bez limitu. Wpisz formę.":"Losowy czasownik i osoba. Wpisz formę.")}</p></div><div class="ex drill" id="drill"></div>`}
  EX=store.get(exKey(T),{a:{},dr:{ok:0,n:0}});if(!EX.a||typeof EX.a!=="object")EX.a={};if(!EX.dr||typeof EX.dr!=="object"||!(EX.dr.n>=0))EX.dr={ok:0,n:0};
  const el=$("#cwiczenia");
  el.innerHTML=tabhead("Ćwiczenia")+`
    <div class="progress exsticky" id="exstk" role="button" tabindex="0" aria-label="Postęp ćwiczeń. Stuknij, żeby przejść do zestawu"><div class="row"><span class="count" id="exprog"></span><span class="exsetn" id="exsetn"></span></div><div class="pbar"><i id="exbar"></i></div></div>`+examCard()+h;
  if($("#exstart"))$("#exstart").onclick=examStart;
  el.oninput=e=>{const id=e.target.id;if(id&&id.startsWith("in-")&&id!=="in-drill"){const k=id.slice(3),p=EX.a[k]||{};EX.a[k]={v:e.target.value,s:"",n:p.n||0,h:p.h||0};saveEx();
    const b=$("#"+k);b.classList.remove("ok","bad");$("#fb-"+k).hidden=true;exProgress()}};
  Object.entries(EX.a).forEach(([id,x])=>{if(!KEYS[id]||!x||typeof x!=="object")return;$("#in-"+id).value=x.v||"";if(x.s==="ok"||x.s==="bad")check(id,true);else if(x.s==="key")reveal(id,true)});
  if(KLIK())el.querySelectorAll(".ex.klik").forEach(b=>{const x=EX.a[b.id];if(x&&x.s==="ok"&&x.self)selfMark(b.id,true)});
  exProgress();exStickyInit();
  el.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.chk)check(b.dataset.chk);if(b.dataset.show)reveal(b.dataset.show);
    const ex=b.closest(".ex.klik");
    if(ex&&b.dataset.kv!=null&&!b.disabled){$("#in-"+ex.id).value=b.dataset.kv;check(ex.id);return}
    if(ex&&b.dataset.kt!=null){klTileClick(ex,b);return}
    if(b.dataset.kchk){const x=$("#"+b.dataset.kchk),v=klLine(x);if(!v){toast("Najpierw ułóż odpowiedź z kafelków","info");return}$("#in-"+x.id).value=v;check(x.id);return}
    if(b.dataset.kclr){klClear($("#"+b.dataset.kclr));return}
    if(b.dataset.self){const [id,y]=b.dataset.self.split("|");selfJudge(id,y==="1");return}
    if(b.dataset.go){const t=$("#"+b.dataset.go);if(t)scrollTo({top:t.getBoundingClientRect().top+scrollY-130,behavior:reduceMotion()?"auto":"smooth"})}};
  el.onkeydown=e=>{if(e.key==="Enter"&&e.target.id&&e.target.id.startsWith("in-")){e.preventDefault();const id=e.target.id.slice(3);
    if(id==="drill"){drillCheck();return}
    const st=EX.a[id]&&EX.a[id].s;
    if(st==="ok"||st==="key"||(st==="bad"&&(EX.a[id].n||0)>=2))nextEx(id);else{check(id);if(EX.a[id]&&EX.a[id].s==="ok")setTimeout(()=>nextEx(id),350)}}};
  if((T.conj||T.drill)&&S.drillOn)newDrill();
}
/* ---------- Sprawdzian: losowe zadania bez podpowiedzi, wynik na końcu ---------- */
let EXM=null;
function examPool(){const out=[];
  if(T.gaps)T.gaps.items.forEach(g=>out.push({q:g.q,ru:true,lv:1,K:{a:g.a.flatMap(alts),k:g.k||g.a.map(firstAlt).join(" · "),pl:g.pl,rule:g.rule||T.gaps.rule||REG().gaps}}));
  if(T.trans)T.trans.forEach(t=>out.push({q:t[0],ru:false,lv:3,K:{a:t[1].flatMap(alts),k:t[1].map(firstAlt).slice(0,3).join(" · "),free:true,rule:T.transRule||REG().trans}}));
  (T.exsets||[]).forEach((set,si)=>{const lv=exLevel(set);set.items.forEach(g=>out.push({q:g.q,sub:g.sub,ru:!set.pl,lv,K:{a:g.a.flatMap(alts),k:g.k||firstAlt(g.a[0]),pl:g.pl,free:!!set.free,rule:g.rule||set.rule||(REG().sets||[])[si],opts:g.opts}}))});
  return out}
function examCard(){const n=examPool().length;if(n<5||!S.exam)return "";const last=store.get("exam:"+T.id,null);
  return `<div class="examcard"><div><b>Sprawdzian</b><span>${Math.min(+S.examLen||20,n)} losowych zadań ze wszystkich zestawów, bez podpowiedzi. Wynik i błędy z regułami na końcu.${last?` Ostatnio: <b>${last.p}%</b>.`:""}</span></div><button type="button" class="btn primary" id="exstart">${icon("play")}<span>Zacznij</span></button></div>`}
function examStart(){const pool=examPool(),r=klRng(Date.now());EXM={items:klShuf(pool,r).slice(0,+S.examLen||20).sort((a,b)=>a.lv-b.lv),i:0,res:[],seed:Date.now()};examDraw();scrollTo(0,0)}
function examDraw(){const el=$("#cwiczenia"),it=EXM.items[EXM.i],id="exm"+EXM.i,K=it.K;el.onclick=null;el.oninput=null;el.onkeydown=null;
  K.m=KLIK()?klModel(id+EXM.seed,K,it.q):null;
  el.innerHTML=sechead("Sprawdzian",`<button type="button" class="btn text small" id="exquit">${icon("close")}<span>Przerwij</span></button>`)+
    `<div class="progress"><div class="row"><span class="count">Zadanie ${EXM.i+1} z ${EXM.items.length}</span></div><div class="pbar"><i style="width:${EXM.i/EXM.items.length*100}%"></i></div></div>
    <div class="ex${KLIK()?" klik":""}" id="${id}"><p class="q"${it.ru?' lang="ru"':""}>${it.ru?ruH(it.q):esc(it.q)}${it.sub?` <small class="exsub" lang="pl">(${esc(it.sub)})</small>`:""}</p>
    ${KLIK()?klHTML(id,K.m):`<input id="in-${id}" class="rukin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="ru" enterkeyhint="done" placeholder="Wpisz po rosyjsku"${S.exKbd?' inputmode="none"':""}><div class="acts"><button type="button" class="btn primary" id="exmok">Dalej</button></div>`}</div>`;
  const ans=v=>{EXM.res.push({it,v,ok:isRight(norm(v),K)});EXM.i++;buzz(8);if(EXM.i<EXM.items.length)examDraw();else examEnd()};
  const box=$("#"+id);
  box.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;
    if(b.dataset.kv!=null){ans(b.dataset.kv);return}
    if(b.dataset.kt!=null){klTileClick(box,b);return}
    if(b.dataset.kchk){const v=klLine(box);if(!v){toast("Najpierw ułóż odpowiedź z kafelków","info");return}ans(v);return}
    if(b.dataset.kclr){klClear(box);return}
    if(b.id==="exmok"){const v=$("#in-"+id).value;if(!v.trim()){toast("Wpisz odpowiedź","info");return}ans(v)}};
  if(!KLIK()){const i=$("#in-"+id);i.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();$("#exmok").click()}};setTimeout(()=>i.focus(),50)}
  $("#exquit").onclick=()=>{EXM=null;renderCw();scrollTo(0,0)}}
function examEnd(){const ok=EXM.res.filter(x=>x.ok).length,n=EXM.res.length,p=Math.round(ok/n*100),el=$("#cwiczenia");
  store.set("exam:"+T.id,{p,d:Date.now()});
  const bad=EXM.res.filter(x=>!x.ok);
  el.innerHTML=sechead("Wynik sprawdzianu")+`<div class="examres"><p class="big"><b>${p}%</b></p><p>${ok} z ${n} dobrze</p></div>`+
    (bad.length?`<h3 class="exbadh">Do poprawy (${bad.length})</h3>`+bad.map(x=>`<div class="ex bad"><p class="q"${x.it.ru?' lang="ru"':""}>${x.it.ru?ruH(x.it.q):esc(x.it.q)}</p>
      <div class="fb bad">${icon("close")}<span>Twoja odpowiedź: <span lang="ru">${esc(x.v)}</span><br>Poprawnie: <span class="ans" lang="ru">${klDiff(x.v,x.it.K.m&&x.it.K.m.mode==="tiles"||/[a-ząćęłńóśźż]/i.test(x.it.K.k)?klMain(x.it.K):x.it.K.k)}</span>${x.it.K.pl?`<span class="tr">${esc(x.it.K.pl)}</span>`:""}${klRule(x.it.K)}${aiWhyBtn(x.v==="—"?"":x.v,x.it.K.m&&x.it.K.m.mode==="tiles"||/[a-ząćęłńóśźż]/i.test(x.it.K.k)?klMain(x.it.K):x.it.K.k)}</span></div></div>`).join(""):`<p class="note">Bez błędów!</p>`)+
    `<div class="acts examacts"><button type="button" class="btn primary" id="exagain">${icon("reset")}<span>Nowy sprawdzian</span></button><button type="button" class="btn" id="exback">Wróć do ćwiczeń</button></div>`;
  $("#exagain").onclick=examStart;$("#exback").onclick=()=>{EXM=null;renderCw();scrollTo(0,0)};scrollTo(0,0)}
/* stopnie trudności: najpierw pojedyncze formy, potem wyrażenia w zdaniu, na końcu tłumaczenia */
function exLevel(set){if(set.pl)return 3;const one=set.items.filter(g=>klToks(firstAlt(g.a[0])).length===1).length;return one>=set.items.length/2?1:2}
function exOrder(){return (T.exsets||[]).map((s,si)=>[exLevel(s),si]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[1])}
/* w trybie klikania notatki „wpisz…” zamieniają się na „wybierz…” */
function exNote(t,lv){if(!KLIK())return t;const v=lv>=2?"Ułóż":"Wybierz";return String(t).replace(/\s*(Literę )?ё możesz pisać jako е\.?/g,"").replace(/\s*Po pierwszym błędzie[^.]*\./g,"").replace(/,? oddzielone przecinkami,?/g,"").replace(/\s*(Liczbę|Rok|Godzinę) możesz [^.]*\./g,"").replace(/\bWpisz\b/g,v).replace(/\bwpisz\b/g,v.toLowerCase()).replace(/Wybierz fragment z imiesłowem/g,"Ułóż fragment z imiesłowem").trim()}
/* 7.6: pasek postępu przyklejony pod nagłówkiem – numer zestawu, spis zestawów po stuknięciu */
function exHeads(){return [...document.querySelectorAll("#cwiczenia .block h3")]}
function exSetNow(){const hs=exHeads(),lim=(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bar-h"))||56)+120;let k=0;hs.forEach((h,i)=>{if(h.getBoundingClientRect().top<lim)k=i});const n=$("#exsetn");if(n)n.textContent=hs.length>1?`Zestaw ${k+1}/${hs.length}`:""}
let EX_SCROLL=null;
function exStickyInit(){const b=$("#exstk");if(!b)return;setTimeout(exSetNow,60);
  if(EX_SCROLL)removeEventListener("scroll",EX_SCROLL);let raf=0;EX_SCROLL=()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(curTab==="cwiczenia")exSetNow()})};addEventListener("scroll",EX_SCROLL,{passive:true});
  const open=()=>{const hs=exHeads();if(hs.length<2)return;buzz(6);menuPop(b,hs.map(h=>({l:h.textContent.replace(/\s+/g," ").trim().slice(0,46),f:()=>scrollTo({top:h.getBoundingClientRect().top+scrollY-130,behavior:reduceMotion()?"auto":"smooth"})})))};
  b.onclick=e=>{e.stopPropagation();open()};b.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open()}}}
function plusOne(){const b=$("#exstk");if(!b||reduceMotion())return;const p=document.createElement("span");p.className="plus1";p.textContent="+1";b.appendChild(p);setTimeout(()=>p.remove(),900)}
function exProgress(){const total=Object.keys(KEYS).length,ok=Object.keys(KEYS).filter(k=>EX.a[k]&&EX.a[k].s==="ok"&&!EX.a[k].h).length,help=Object.keys(KEYS).filter(k=>EX.a[k]&&EX.a[k].s==="ok"&&EX.a[k].h).length;
  $("#exprog").textContent=`Zrobione samodzielnie: ${ok} z ${total}${help?` · po podpowiedzi: ${help}`:""}`;$("#exbar").style.width=(total?ok/total*100:0)+"%"}
const dropPron=v=>v.replace(/^(они|он|она|оно|мы|вы|я|ты) /,"");
const bag=s=>s.split(" ").filter(Boolean).sort().join(" ");
/* poprawne, gdy zgadza się z wariantem klucza: dosłownie, bez zaimka (tylko po stronie odpowiedzi), w innym szyku (tłumaczenia), „63%” = forma z klucza */
function isRight(v,K){return K.a.some(a=>{const n=norm(a),cands=[n,dropPron(n)];if(/\d %/.test(v))cands.push(...cands.map(x=>x.replace(/(\d) процент\S*/g,"$1 %")));
  return cands.some(k=>k===v||(K.free&&bag(k)===bag(v)))})}
/* pierwsze słowo, które różni się od najbliższej poprawnej odpowiedzi */
function firstBad(v,K){const w=v.split(" ");let best=null;
  K.a.forEach(a=>{const c=norm(a).split(" ");let i=0;while(i<w.length&&i<c.length&&w[i]===c[i])i++;if(!best||i>best.i)best={i}});
  return best&&best.i<w.length?best.i:null}
function nextEx(id){const ids=Object.keys(KEYS),i=ids.indexOf(id);
  const nx=ids.slice(i+1).concat(ids.slice(0,i)).find(k=>!(EX.a[k]&&(EX.a[k].s==="ok"||EX.a[k].s==="key")));
  if(nx){const inp=$("#in-"+nx);if(inp){inp.focus({preventScroll:true});inp.scrollIntoView({block:"center",behavior:reduceMotion()?"auto":"smooth"})}}}
function check(id,restoring){const raw=$("#in-"+id).value,v=norm(raw),K=KEYS[id],ok=isRight(v,K),box=$("#"+id),fb=$("#fb-"+id);
  if(!ok&&LAT.test(raw)&&!restoring&&!K.a.some(x=>LAT.test(x))){fb.hidden=false;fb.className="fb key";fb.innerHTML=latWarn;return}
  const prev=EX.a[id]||{},tries=restoring?(prev.n||0):ok?(prev.n||0):(prev.n||0)+(v===""?0:1);
  box.classList.toggle("ok",ok);box.classList.toggle("bad",!ok&&v!=="");fb.hidden=false;
  if(v===""){fb.className="fb key";fb.innerHTML=`${icon("info")}<span>Wpisz odpowiedź albo stuknij „Pokaż odpowiedź”.</span>`;return}
  fb.className="fb "+(ok?"ok":"bad");if(ok&&!restoring&&prev.s!=="ok")plusOne();
  if(ok)fb.innerHTML=`${icon("check")}<span><b>Dobrze${prev.h?" – z podpowiedzią":"!"}</b>${K.pl?` <span class="tr">${esc(K.pl)}</span>`:""}</span>`;
  else if(KLIK()){const corr=K.m&&K.m.mode!=="tiles"&&!/[a-ząćęłńóśźż]/i.test(K.k)?K.k:klMain(K);fb.innerHTML=`${icon("close")}<span><b>Nie.</b> Poprawnie: <span class="ans" lang="ru">${klDiff(v,corr)}</span>${K.pl?`<span class="tr">${esc(K.pl)}</span>`:""}${klRule(K)}${aiWhyBtn(raw,corr)}</span>`}
  else if(tries<2){const fi=firstBad(v,K),rw=raw.replace(/[.,!?;:«»„“”"…–—\-()]/g," ").trim().split(/\s+/),fw=fi==null?null:(rw[fi]||v.split(" ")[fi]);fb.innerHTML=`${icon("close")}<span><b>Jeszcze nie. Spróbuj ponownie.</b>${fw?` Sprawdź słowo <span class="ans" lang="ru">${esc(fw)}</span>.`:""}</span>`}
  else fb.innerHTML=`${icon("close")}<span><b>Jeszcze nie.</b> Poprawnie: <span class="ans" lang="ru">${klDiff(v,K.k)}</span>${klRule(K)}${aiWhyBtn(raw,K.k)}</span>`;
  if(KLIK()){klLock(box,raw,ok);const ks=box.querySelector(".kshow");if(ks)ks.hidden=true}
  if(!restoring){EX.a[id]={v:raw,s:ok?"ok":"bad",n:KLIK()?Math.max(tries,2):tries,h:prev.h||(!ok&&(KLIK()||tries>=2)?1:0)};saveEx();exProgress();buzz(ok?12:20);try{feel(ok);act("c");if(!ok){box.classList.remove("shake");void box.offsetWidth;box.classList.add("shake")}exSetDone(id)}catch(e){}}}
/* koniec zestawu ćwiczeń → świętowanie (złote konfetti bez błędu) */
const CEL_SEEN=new Set;
const EXT={};
function exSetDone(id){if(!T||!EX)return;const m=id.match(/^(x\d+_|g|t)\d+$/);if(!m)return;const tk=T.id+"|"+m[1];EXT[tk]=(EXT[tk]||0)+aGap("ex"+tk);const pre=m[1],ids=Object.keys(KEYS).filter(k=>k.startsWith(pre)&&/^\d+$/.test(k.slice(pre.length)));
  const fin=k=>{const x=EX.a[k];return x&&(x.s==="ok"||x.s==="key"||(x.s==="bad"&&(KLIK()||(x.n||0)>=2)))};
  if(!ids.length||!ids.every(fin))return;const key=T.id+"|"+pre;if(CEL_SEEN.has(key))return;CEL_SEEN.add(key);
  const y=ids.filter(k=>EX.a[k].s==="ok"&&!EX.a[k].h).length,n=ids.length-y,si=pre[0]==="x"?+pre.slice(1,-1):-1;
  const title=si>=0?T.exsets[si].title:pre==="g"?(T.gaps.title||"Uzupełnij luki"):"Przetłumacz na rosyjski";
  const ord=exOrder(),nx=si>=0?ord[ord.indexOf(si)+1]:null;
  setTimeout(()=>celebrate({ms:EXT[tk],title:n?"Zestaw ukończony":"Bez żadnego błędu!",sub:title,y,n,yl:"dobrze",nl:"z błędem",perfect:!n,
    again:nx!=null?"Następny zestaw":null,onAgain:()=>{const t=$("#set"+nx);if(t)scrollTo({top:t.getBoundingClientRect().top+scrollY-110,behavior:reduceMotion()?"auto":"smooth"})}}),700)}
/* „Pokaż i oceń”: po odsłonięciu odpowiedzi sam oceniasz, czy umiałeś */
function selfJudge(id,yes){EX.a[id]={v:"",s:yes?"ok":"key",n:0,h:yes?0:1,self:yes?1:0};saveEx();exProgress();selfMark(id,yes);buzz(yes?12:20);try{feel(yes);act("c");exSetDone(id)}catch(e){}}
function selfMark(id,yes){const box=$("#"+id),fb=$("#fb-"+id),K=KEYS[id];if(!box)return;klLock(box,"",false);const ks=box.querySelector(".kshow");if(ks)ks.hidden=true;
  box.classList.toggle("ok",yes);fb.hidden=false;fb.className="fb "+(yes?"ok":"key");
  fb.innerHTML=`${icon(yes?"check":"info")}<span><b>${yes?"Umiałeś":"Do powtórki"}</b> · <span class="ans" lang="ru">${ruH(K.k)}</span>${K.pl?`<span class="tr">${esc(K.pl)}</span>`:""}${yes?"":klRule(K)}</span>`}
function reveal(id,restoring){const K=KEYS[id],fb=$("#fb-"+id);
  if(!restoring){const prev=EX.a[id];if(!prev||prev.s!=="ok"){EX.a[id]={v:$("#in-"+id).value,s:"key",n:(prev&&prev.n)||0,h:1};saveEx();exProgress();if(!(KLIK()&&S.exSelf))try{COMBO=0;exSetDone(id)}catch(e){}}}
  fb.hidden=false;fb.className="fb key";fb.innerHTML=`${icon("info")}<span>Odpowiedź: <span class="ans" lang="ru">${ruH(K.k)}</span>${K.pl?`<span class="tr">${esc(K.pl)}</span>`:""}${klRule(K)}</span>`;
  if(KLIK()){const box=$("#"+id);klLock(box,"",false);const ks=box.querySelector(".kshow");if(ks)ks.hidden=true;
    if(!restoring&&S.exSelf)fb.insertAdjacentHTML("beforeend",`<div class="acts kself"><button type="button" class="btn" data-self="${id}|1">${icon("check")}<span>Umiałem</span></button><button type="button" class="btn" data-self="${id}|0">${icon("close")}<span>Nie umiałem</span></button></div>`)}}
function newDrill(){let v,lab;
  if(T.drill&&(!T.conj||Math.random()<.6)){const d=T.drill[Math.floor(Math.random()*T.drill.length)];v=d.q;lab=esc(d.t);D={a:d.a,done:false}}
  else{const V=T.conj.verbs,vs=Object.keys(V);v=vs[Math.floor(Math.random()*vs.length)];const past=!!V[v].pa&&Math.random()<.4;
    const i=past?Math.floor(Math.random()*4):Math.floor(Math.random()*6);
    lab=past?["он – czas przeszły","она – czas przeszły","оно – czas przeszły","они – czas przeszły"][i]:PERS[i].split(" / ")[0];
    D={a:[past?V[v].pa[i]:V[v].pr[i]],done:false}}
  $("#drill").className="ex drill";
  if(KLIK()){D.m=klModel("dr"+Math.random(),{a:D.a,k:D.a[0]},"");D.q=v;D.lab=lab;D.rule=T.drillRule||"";
    $("#drill").innerHTML=`<p class="big"><b lang="ru">${ruH(v)}</b> → ${lab}</p>${klHTML("drill",D.m)}
    <div class="acts"><button type="button" class="btn" id="dnext">Następny</button></div>
    <div class="fb" id="dfb" hidden></div><p class="count" id="dstat">Wynik treningu: ${EX.dr.ok} z ${EX.dr.n} dobrze</p>`;
    const box=$("#drill");box.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;e.stopPropagation();
      if(b.id==="dnext"){newDrill();return}
      if(b.dataset.kv!=null){drillAns(b.dataset.kv);return}
      if(b.dataset.kt!=null){klTileClick(box,b);return}
      if(b.dataset.kchk){const v=klLine(box);if(v)drillAns(v);return}
      if(b.dataset.kclr)klClear(box)};
    return}
  $("#drill").innerHTML=`<p class="big"><b lang="ru">${ruH(v)}</b> → ${lab}</p>
    <input id="in-drill" class="rukin" autocomplete="off" autocorrect="off" spellcheck="false" lang="ru" enterkeyhint="done" placeholder="Wpisz formę" aria-label="Forma czasownika"${S.exKbd?' inputmode="none"':""}>
    <div class="acts"><button type="button" class="btn primary" id="dchk">Sprawdź</button><button type="button" class="btn" id="dnext">Następny</button></div>
    <div class="fb" id="dfb" hidden></div><p class="count" id="dstat">Wynik treningu: ${EX.dr.ok} z ${EX.dr.n} dobrze</p>`;
  $("#dchk").onclick=drillCheck;$("#dnext").onclick=newDrill}
function drillAns(val){const ok=D.a.some(x=>norm(val)===norm(x)),fb=$("#dfb");
  if(!D.done){D.done=true;EX.dr.n++;if(ok)EX.dr.ok++;saveEx();$("#dstat").textContent=`Wynik treningu: ${EX.dr.ok} z ${EX.dr.n} dobrze`;buzz(ok?12:20)}
  klLock($("#drill"),val,ok);fb.hidden=false;fb.className="fb "+(ok?"ok":"bad");
  fb.innerHTML=ok?`${icon("check")}<span><b>Dobrze:</b> <span class="ans" lang="ru">${ruH(D.a[0])}</span></span>`:`${icon("close")}<span><b>Nie.</b> Poprawnie: <span class="ans" lang="ru">${klDiff(val,D.a[0])}</span>${klRule({rule:drillRule(D.lab)})}</span>`;
  $("#drill").classList.toggle("ok",ok);$("#drill").classList.toggle("bad",!ok)}
function drillCheck(){const val=$("#in-drill").value,ok=D.a.some(x=>norm(val)===norm(x)),fb=$("#dfb");
  if(!val.trim()){fb.hidden=false;fb.className="fb key";fb.innerHTML=`${icon("info")}<span>Wpisz formę i stuknij „Sprawdź”.</span>`;return}
  if(!ok&&LAT.test(val)){fb.hidden=false;fb.className="fb key";fb.innerHTML=latWarn;return}
  if(!D.done){D.done=true;EX.dr.n++;if(ok)EX.dr.ok++;saveEx();$("#dstat").textContent=`Wynik treningu: ${EX.dr.ok} z ${EX.dr.n} dobrze`;buzz(ok?12:20)}
  fb.hidden=false;fb.className="fb "+(ok?"ok":"bad");
  fb.innerHTML=ok?`${icon("check")}<span><b>Dobrze:</b> <span class="ans" lang="ru">${ruH(D.a[0])}</span></span>`:`${icon("close")}<span>Poprawnie: <span class="ans" lang="ru">${ruH(D.a[0])}</span></span>`;
  $("#drill").classList.toggle("ok",ok);$("#drill").classList.toggle("bad",!ok)}

/* ======================================================================
   FISZKI – powtórki z odstępami, osobno dla PL→RU i RU→PL
   ====================================================================== */
const inSrc=c=>inS(c,F.src);
const deckCards=()=>uniqCards(DECK.filter(inSrc));
const DIR_L={pl:"PL → RU",ru:"RU → PL"},ORD_L={seq:"Po kolei",rnd:"Losowo"};
const mastered=c=>known.has(c.id)||due.has(c.id);
function counterHTML(){
  const tot=deckCards(),k=tot.filter(mastered).length,u=tot.filter(c=>unknown.has(c.id)&&!mastered(c)).length;
  let h="";
  h+=`<span class="pill warnp">${icon("close")}Nie umiem ${u}</span><span class="pill okp" title="Karty oznaczone „Umiem”">${icon("check")}Umiem ${k}</span>`;
  return h;
}
/* 7.19 – liczniki sesji dokładnie pod przyciskami: nie umiem | zostało | umiem */
let FSESS_RO=null;
function fsessAlign(sel){const w=$(typeof sel==="string"?sel:"#fsess");if(!w)return;const wr=w.getBoundingClientRect();if(!wr.width)return;
  w.querySelectorAll("[data-for]").forEach(sp=>{const b=document.getElementById(sp.dataset.for);if(!b)return;const r=b.getBoundingClientRect();if(!r.width)return;sp.style.left=(r.left+r.width/2-wr.left)+"px"});w.classList.add("aligned")}
function renderFiszki(){
  const srcs=sourcesOf();
  let src=store.get("fsrc:"+T.id,"all");if(src!=="all"){const ok=src.split("||").filter(x=>srcs.includes(x));src=ok.length?ok.join("||"):"all"}
  F={src,dir:store.get("fdir","pl")==="ru"?"ru":"pl",ord:store.get("ford","seq")==="rnd"?"rnd":"seq",queue:[],cur:null,flip:false,hist:[]};
  srsSets();
  $("#fiszki").innerHTML=`<div class="fprog2"><div class="fprow">${infoBtn("Stuknij kartę, żeby ją obrócić. • W prawo: umiem, w lewo: nie umiem. • ↶ cofa. • ⤢ na karcie otwiera pełny ekran.","Jak działają fiszki")}</div><div class="fpl"><span id="fpos"></span><button type="button" class="fsbtn" id="ffull2" aria-label="Pełny ekran">${icon("expand")}<span>Pełny ekran</span></button></div></div>
    <div class="card" id="card" tabindex="0" role="button"></div>
    <div class="fquiz" id="fqz" hidden><input id="fqin" class="rukin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Twoja odpowiedź"><div class="fb" id="fqfb" hidden></div></div>
    <div class="judge withundo" id="fjudge"><button type="button" class="btn warnb no" id="fno">${icon("close")}<span>Nie umiem</span></button>${undoBtn("fundo")}<button type="button" class="btn okb yes" id="fyes">${icon("check")}<span>Umiem</span></button></div>
    <div class="fsess" id="fsess" aria-live="polite"><span class="r" data-for="fno"><b id="fsn">0</b><small>nie umiem</small></span><span data-for="fundo"><b id="fsl">0</b><small>zostało</small></span><span class="g" data-for="fyes"><b id="fsy">0</b><small>umiem</small></span></div>
    <p class="kbdhint" aria-hidden="true"><kbd>Spacja</kbd> obróć · <kbd>←</kbd> nie umiem · <kbd>→</kbd> umiem · <kbd>Z</kbd> cofnij</p>
    <div class="ios-list fdeckrow"><button type="button" class="irow hasic" id="fdeckrow"><span class="sq" style="background:var(--c-dzis)">${icon("cards")}</span><span class="lb">Talia<small id="fdecksub"></small></span>${icon("chev","chv")}</button></div>
    <p class="note" id="fnote"></p>`;
  try{if(FSESS_RO)FSESS_RO.disconnect();if(window.ResizeObserver){FSESS_RO=new ResizeObserver(()=>fsessAlign());FSESS_RO.observe($("#fjudge"));FSESS_RO.observe($("#fiszki"))}}catch(e){}requestAnimationFrame(fsessAlign);
  $("#card").addEventListener("click",e=>{if(e.target.closest(".fcfs")){e.stopPropagation();if(F.cur){buzz(8);openOverlay("full")}}},true);
  const flip=()=>{if(!F.cur||(S.fquiz&&F.quizRes==null))return;F.flip=!F.flip;flipCard($("#card"),F.flip,F.cur);seenFlip();buzz(5)};
  $("#card").onclick=e=>{if(e.target.closest("button")||$("#card").dataset.swiped)return;flip()};
  $("#card").onkeydown=e=>{if(e.target!==e.currentTarget)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();flip()}};
  const remember=()=>{F.hist.push(Object.assign(snapMarks(F.cur),{queue:F.queue.slice()}));if(F.hist.length>50)F.hist.shift()};
  const tooFast=()=>{const n=Date.now();if(n-(F.lastJ||0)<220)return true;F.lastJ=n;return false};
  F.judgeYes=()=>{if(tooFast())return;if(F.cur){remember();judge(F.cur,true);buzz(12);pulse("#fyes")}next()};
  F.judgeNo=()=>{if(tooFast())return;if(F.cur){remember();judge(F.cur,false);requeue(F.queue,F.cur,0);buzz(18)}next()};
  $("#fundo").onclick=undoNormal;
  $("#ffull2").onclick=()=>{if(F.cur){buzz(8);openOverlay("full")}};
  $("#fdeckrow").onclick=()=>openOverlay("talia");
  /* fiszki z wpisywaniem odpowiedzi */
  const qcheck=give=>{const c=F.cur;if(!c)return;const v=$("#fqin").value,ok=!give&&quizOk(c,v),fb=$("#fqfb");
    if(!give&&!v.trim()){fb.hidden=false;fb.className="fb key";fb.innerHTML=`${icon("info")}<span>Wpisz odpowiedź albo stuknij „Nie wiem”.</span>`;return}
    if(!give&&!ok&&F.dir==="pl"&&LAT.test(v)){fb.hidden=false;fb.className="fb key";fb.innerHTML=latWarn;return}
    F.quizRes=ok;F.flip=true;flipCard($("#card"),true,c);fb.hidden=false;fb.className="fb "+(ok?"ok":"bad");
    fb.innerHTML=ok?`${icon("check")}<span><b>Dobrze!</b></span>`:`${icon("close")}<span><b>${give?"Odpowiedź:":"Jeszcze nie. Poprawnie:"}</b> <span class="ans" lang="${F.dir==="pl"?"ru":"pl"}">${F.dir==="pl"?ruH(c.ru):esc(c.pl)}</span></span>`;
    $("#fyes").querySelector("span").textContent="Dalej";$("#fno").style.visibility="hidden";$("#fqin").readOnly=true;$("#card").classList.remove("noflip");$("#fyes").focus({preventScroll:true})};
  F.quizMain=()=>{if(F.quizRes!=null){const r=F.quizRes;F.quizRes=null;r?F.judgeYes():F.judgeNo()}else qcheck(false)};
  const flyBtn=(yes,f)=>{const c=$("#card"),go=F.cur&&!c.classList.contains("done")&&Date.now()-(F.lastJ||0)>=220;if(go)flyGhost(c,yes?1:-1);f();if(go)popIn(c,true)};
  $("#fyes").onclick=()=>{if(S.fquiz&&F.cur)F.quizMain();else flyBtn(true,F.judgeYes)};
  $("#fno").onclick=()=>{if(S.fquiz&&F.cur){if(F.quizRes==null)qcheck(true)}else flyBtn(false,F.judgeNo)};
  $("#fqin").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();F.quizMain()}};
  bindSwipe($("#card"),()=>{F.judgeYes();pulse("#fyes")},()=>{F.judgeNo();pulse("#fno")},()=>!!F&&!!F.cur&&!S.fquiz&&!$("#card").classList.contains("done"));
  if(!fqRestore())buildQueue();
}
/* odpowiedź wpisana na fiszce: PL→RU porównanie jak w Ćwiczeniach; RU→PL – którekolwiek z polskich znaczeń */
function quizOk(c,v){
  if(F.dir==="pl"){const nv=norm(v);return alts(stripAcc(c.ru)).some(a=>[a,...a.split(/\s+\/\s+|,\s*/)].some(x=>{const n=norm(x.replace(/\([^)]*\)/g,""));return n&&(n===nv||dropPron(n)===nv)}))}
  const f=s=>fold(s.replace(/\([^)]*\)/g,"")).replace(/[.,!?;:–—\-"„”]/g," ").replace(/\s+/g," ").trim(),fv=f(v);
  return !!fv&&[c.pl,...c.pl.split(/[,;/]/)].some(x=>f(x)===fv)}
/* „Nie umiem” wraca przed nowe karty, dopóki trwają powtórki na dziś */
function requeue(list,c,from){const k=F.newOk?-1:list.findIndex((x,i)=>i>=from&&isNewCard(x));if(k>=0)list.splice(k,0,c);else list.push(c)}
const isNewCard=c=>!(F.today&&F.today.has(c.id))&&!unknown.has(c.id)&&!mastered(c);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function undoNormal(){const h=F.hist.pop();if(!h)return;restoreMarks(h);F.queue=h.queue;F.cur=h.c;F.flip=false;fqSave();drawCard();buzz(8);toast("Cofnięto: "+shortWord(h.c),"info")}
/* kolejka: najpierw powtórki na dziś, potem „nie umiem” z poprzednich dni, na końcu nowe karty (po komunikacie „powtórki zrobione”) */
function buildQueue(){F.hist=[];srsSets();
  const all=deckCards().filter(c=>!known.has(c.id));
  const mix=a=>F.ord==="rnd"?shuffle(a):a;
  F.today=new Set;F.newOk=true;F.day=DAY();
  F.queue=mix(all);sessReset();next()}
function next(){F.cur=F.queue.shift()||null;F.flip=false;F.quizRes=null;fqSave();drawCard()}
/* 8.49: przerwana sesja fiszek wraca po wyjściu z tematu i po ponownym uruchomieniu (kolejka, liczniki, talia) */
function fqSave(list){if(!F||!T)return;const q=list||[F.cur,...F.queue];store.set("fq:"+T.id,{src:F.src,dir:F.dir,ord:F.ord,q:q.filter(Boolean).map(c=>c.id),fy:[...SESS.fy],fn:[...SESS.fn],fm:[...SESS.fm]})}
function fqRestore(){const s=store.get("fq:"+T.id,null);if(!s||s.src!==F.src||s.dir!==F.dir||s.ord!==F.ord||!Array.isArray(s.q)||!s.q.length)return false;
  srsSets();const cards=deckCards(),by=new Map(cards.map(c=>[c.id,c])),q=s.q.map(id=>by.get(id)).filter(c=>c&&!known.has(c.id));if(!q.length)return false;
  const inq=new Set(q.map(c=>c.id));cards.forEach(c=>{if(!known.has(c.id)&&!inq.has(c.id))q.push(c)});/* nowe słowa dopisane w międzyczasie – na koniec */
  F.hist=[];F.today=new Set;F.newOk=true;F.day=DAY();F.queue=q;sessReset();const ar=a=>Array.isArray(a)?a:[];SESS.fy=new Set(ar(s.fy));SESS.fn=new Set(ar(s.fn));SESS.fm=new Set(ar(s.fm));fsCount();next();return true}
function drawCard(){
  const tot=deckCards();
  {const kk=tot.filter(mastered).length,b2=$("#fbar2");if(b2)b2.style.width=(tot.length?kk/tot.length*100:0)+"%";const f2=$("#ffull2");if(f2)f2.hidden=!F.cur||(!F.newOk&&isNewCard(F.cur));
   const q=x=>$(x);if(q("#fsy")){q("#fsy").textContent=SESS.y;q("#fsn").textContent=SESS.n;q("#fsl").textContent=fsLeft([F.cur,...F.queue])}
   const ds=$("#fdecksub");if(ds)ds.textContent=`${srcLabel(F.src)} · ${DIR_L[F.dir]} · ${ORD_L[F.ord]}`;}
  const card=$("#card");
  const gate=F.cur&&!F.newOk&&isNewCard(F.cur);
  $("#fqz").hidden=true;
  if(!F.cur||gate){
    card.className="card done";card.removeAttribute("role");card.tabIndex=-1;
    const left=gate?[F.cur,...F.queue].filter(isNewCard).length:0;
    if(gate)card.innerHTML=`${icon("check")}<div class="front">Powtórki na dziś zrobione</div><p>Następne są nowe karty (${left}). Możesz się ich uczyć teraz albo wrócić jutro.</p>
      <div class="row" style="flex-wrap:wrap;justify-content:center"><button type="button" class="btn" id="fdeck2">Zmień talię</button><button type="button" class="btn primary" id="fnew">Ucz się nowych</button></div>`;
    else{const all=tot.length&&tot.filter(mastered).length===tot.length;
      if(SESS.fy.size+SESS.fm.size>0&&!SESS.done){SESS.done=true;const y=SESS.fy.size,n=SESS.fm.size;setTimeout(()=>celebrate({title:all?"Umiesz całą talię":"Talia przerobiona",sub:(T.ru||"")+" · "+tot.length+" "+plural(tot.length,"karta","karty","kart"),y,n,perfect:!n,again:n?"Powtórz trudne":null,onAgain:()=>{F.newOk=true;buildQueue()}}),250)}
      card.innerHTML=`${icon("check")}<div class="front">${all?"Umiesz całą talię.":"Talia przerobiona."}</div><p>${tot.length} ${plural(tot.length,"karta","karty","kart")} w talii „${esc(srcLabel(F.src))}”. Możesz wybrać inną talię albo zacząć ją od nowa.</p>
      <div class="row" style="flex-wrap:wrap;justify-content:center"><button type="button" class="btn primary" id="fdeck2">Zmień talię</button><button type="button" class="btn text" id="fagain">Zacznij od nowa…</button></div>`}
    $("#fjudge").hidden=!F.hist.length;$("#fjudge").classList.add("onlyundo");$("#fno").hidden=$("#fyes").hidden=true;$("#fundo").disabled=!F.hist.length;
    $("#fdeck2").onclick=()=>openOverlay("talia");
    const fa=$("#fagain");if(fa)fa.onclick=()=>openOverlay("reset-fiszki");
    const fn=$("#fnew");if(fn)fn.onclick=()=>{F.newOk=true;drawCard()};
    return;
  }
  card.setAttribute("role","button");card.tabIndex=0;$("#fjudge").hidden=false;$("#fjudge").classList.remove("onlyundo");$("#fno").hidden=$("#fyes").hidden=false;$("#fundo").disabled=!F.hist.length;
  paintCard(card,F.cur,F.flip);
  if(S.fquiz){$("#fqz").hidden=false;const q=$("#fqin");q.value="";q.lang=F.dir==="pl"?"ru":"pl";q.placeholder=F.dir==="pl"?"Wpisz po rosyjsku":"Wpisz po polsku";
    q.classList.toggle("rukin",F.dir==="pl");if(F.dir==="pl"&&S.exKbd)q.setAttribute("inputmode","none");else q.removeAttribute("inputmode");
    $("#fqfb").hidden=true;q.readOnly=false;F.quizRes=null;card.classList.add("noflip");card.removeAttribute("role");card.tabIndex=-1}
  quizLook();
}
/* przyciski pod kartą: „Nie umiem / Umiem” albo – przy wpisywaniu – „Nie wiem / Sprawdź” */
function quizLook(){const q=!!S.fquiz,y=$("#fyes"),n=$("#fno");if(!y)return;
  y.className="btn "+(q?"primary yes":"okb yes");n.className="btn "+(q?"no q":"warnb no");n.style.visibility="";
  y.innerHTML=q?`${icon("check")}<span>Sprawdź</span>`:`${icon("check")}<span>Umiem</span>`;
  n.innerHTML=q?`<span>Nie wiem</span>`:`${icon("close")}<span>Nie umiem</span>`;
  const fn=$("#fnote");fn.textContent=q?"Dobra odpowiedź liczy się jak „Umiem”, a błędna lub „Nie wiem” jak „Nie umiem”.":"";fn.hidden=!q}
function bump(sel){const el=$(sel);if(el&&!reduceMotion()){el.classList.remove("bump");void el.offsetWidth;el.classList.add("bump")}}
const seenFlip=()=>{if(!store.get("hint:flip",false))store.set("hint:flip",true)};

/* Synonimy w kierunku PL→RU: inne karty tematu z tym samym polskim znaczeniem (np. film: картина, лента) */
let SYN=null,SYN_T=null;
const plTokens=p=>stripAcc(p).toLowerCase().replace(/\([^)]*\)/g,"").split(/[,;]/).map(x=>x.trim()).filter(x=>x.length>2);
function synonyms(c){
  /* tylko karty z wybranej talii – w „Leksyce” nie pojawią się słowa spoza kartki */
  const key=T.id+"|"+(F?F.src:"all")+"|"+DECK.length;
  if(SYN_T!==key){SYN=new Map;SYN_T=key;(F?DECK.filter(inSrc):DECK).forEach(d=>plTokens(d.pl).forEach(tk=>{if(!SYN.has(tk))SYN.set(tk,new Set);SYN.get(tk).add(stripAcc(d.ru))}))}
  const own=stripAcc(c.ru),out=new Set;plTokens(c.pl).forEach(tk=>(SYN.get(tk)||[]).forEach(r=>{if(r!==own)out.add(r)}));
  return [...out].slice(0,4);
}
const sizeCls=s=>{const n=stripAcc(s).length;return n>110?" xlong":n>60?" long":""};
/* Karta w obu trybach: „tłumaczenie pod słowem” albo „karta się obraca”.
   Podpowiedź „stuknij…” widać tylko, dopóki ktoś raz nie odwróci karty (nauka za pierwszym razem). */
/* długi tekst na karcie: zmniejsz czcionkę, aż się zmieści (duży tekst na wąskim telefonie) */
function fitCard(el){requestAnimationFrame(()=>{el.querySelectorAll(".front,.backside").forEach(t=>{t.style.fontSize="";const face=t.closest(".fc-face")||el;let i=0;
  while(i<14&&(face.scrollHeight>face.clientHeight+2||t.scrollWidth>t.clientWidth+2)){const fz=parseFloat(getComputedStyle(t).fontSize);if(fz<=13)break;t.style.fontSize=(fz*.92)+"px";i++}})})}
function paintCard(el,c,flipped,extra){
  extra=extra||"";
  const pl=F.dir==="pl",front=pl?esc(c.pl):ruH(c.ru),back=pl?ruH(c.ru):esc(c.pl),fl=pl?"pl":"ru",bl=pl?"ru":"pl";
  const fs=sizeCls(pl?c.pl:c.ru),bs=sizeCls(pl?c.ru:c.pl);
  const hint="";
  const syn=pl?synonyms(c):[];let synH=syn.length?`<div class="syn">też: <span lang="ru">${syn.map(ruH).join(", ")}</span></div>`:"";
  const sayF=pl?"":sayBtn(c.ru,"oncard"),sayB=pl?sayBtn(c.ru,"oncard"):"";
  const cx=S.ctxCard?ctxOf(c):null;if(cx)synH+=`<div class="ctx"><span lang="ru">${cx.h}</span>${sayBtn(cx.s,"ctxsay")}${cx.pl?`<small>${esc(cx.pl)}</small>`:""}</div>`;
  const fsB=el.id==="card"&&F&&!(F.newOk===false&&typeof isNewCard==="function"&&isNewCard(c))?`<button type="button" class="fcfs" aria-label="Pełny ekran" title="Pełny ekran">${icon("expand")}</button>`:"";
  if(S.flip==="flip"){
    el.className="card flipcard"+(flipped?" flipped":"");
    el.innerHTML=`<div class="fc-inner"><div class="fc-face"${flipped?' aria-hidden="true"':""}>${sayF}${fsB}<div class="front${fs}" lang="${fl}">${front}</div>${hint}${extra}</div>
      <div class="fc-face fc-back"${flipped?"":' aria-hidden="true"'}>${sayB}<div class="backside${bs}" lang="${bl}">${back}</div>${synH}${extra}</div></div>`;
  }else{
    el.className="card";
    el.innerHTML=`${pl?(flipped?sayB:""):sayF}${flipped?"":fsB}<div class="front${fs}" lang="${fl}">${front}</div>${flipped?`<div class="backside${bs}" lang="${bl}">${back}</div>${synH}`:hint}${extra}`;
  }
  fitCard(el);
}
/* ---------- Słówko w kontekście: najkrótsze zdanie z tekstów / przykładów / ćwiczeń, w którym występuje słowo ---------- */
let CTX_S=null;const CTX_C=new Map;
function ctxSentences(){if(CTX_S&&CTX_S.t===T.id)return CTX_S.list;const list=[],add=(s,pl,pri)=>{s=String(s).replace(/\*\*/g,"").replace(/\s+/g," ").trim();const n=(s.match(TW_RE)||[]).length;if(n>=3&&n<=24)list.push({s,pl,pri})};
  const split=t=>String(t).split(/(?<=[.!?…])\s+(?=[«„"А-ЯЁ])/);
  (T.ctxList||[]).forEach(s=>add(s,"",4));
  (T.texts||[]).forEach(x=>split(x.ru).forEach(s=>add(s,"",3)));
  (T.theory||[]).forEach(sec=>(sec.blocks||[]).forEach(b=>{if(b.ex)b.ex.forEach(([r,p])=>add(r,p,2))}));
  (T.exsets||[]).forEach(set=>{if(set.pl)return;set.items.forEach(g=>{if(!/___/.test(g.q))return;const a=firstAlt(g.a[0]);add(g.q.replace(/\([^)]*\)\s*___|___\s*\([^)]*\)|___/,a),g.pl||"",2)})});
  (T.gaps?T.gaps.items:[]).forEach(g=>{if(/___/.test(g.q))add(g.q.replace(/\([^)]*\)\s*___|___/,firstAlt(g.a[0])),g.pl||"",2)});
  TOPICS.forEach(t=>{if(t!==T)(t.texts||[]).forEach(x=>split(x.ru).forEach(s=>add(s,"",1)))});
  CTX_S={t:T.id,list};return list}
function ctxOf(c){const key=T.id+"|"+c.ru;if(CTX_C.has(key))return CTX_C.get(key);
  const words=(stripAcc(firstAlt(c.ru)).split(/\s+\/\s+|,\s*/)[0].replace(/\([^)]*\)/g,"").match(TW_RE)||[]).filter(w=>!PLACEHOLD.has(lowE(w))&&w.length>=2);let best=null;
  if(words.length&&words.length<=4){const st=words.map(stemOf);
    ctxSentences().forEach(x=>{const toks=stripAcc(x.s).match(TW_RE)||[],lt=toks.map(lowE),hit=[];
      const ok=st.every((s,j)=>{const w=lowE(words[j]);const k=lt.findIndex((t,i)=>!hit.includes(i)&&(t===w||(cpl(t,w)>=Math.max(s.length,Math.min(w.length,3))&&t.length-cpl(t,w)<=4)));if(k<0)return false;hit.push(k);return true});
      if(!ok)return;const sc=x.pri*100-lt.length;if(!best||sc>best.sc)best={sc,x,hit:hit.map(i=>toks[i])}})}
  let r=null;if(best){const set=new Set(best.hit.map(lowE));r={s:best.x.s,pl:best.x.pl,h:best.x.s.split(/([А-Яа-яЁё\u0301]+(?:-[А-Яа-яЁё\u0301]+)*)/).map(p=>set.has(lowE(p))?`<b>${ruH(p)}</b>`:/[А-Яа-яЁё]/.test(p)?ruH(p):esc(p)).join("")}}
  CTX_C.set(key,r);return r}
const pulse=sel=>{const b=$(sel);if(!b||reduceMotion())return;b.classList.remove("pulse");void b.offsetWidth;b.classList.add("pulse")};
function flipCard(el,flipped,c,extra){
  sfx("flip",flipped?1:0);
  if(S.flip==="flip"&&el.classList.contains("flipcard")){el.classList.toggle("flipped",flipped);
    /* 8.17: obrót 3D z uniesieniem – karta lekko rośnie, cień pod nią się pogłębia, potem łagodnie opada */
    if(!reduceMotion())try{if(el._lift)el._lift.cancel();el._lift=el.animate([{scale:1},{scale:1.035,offset:.5},{scale:1}],{duration:520,easing:"cubic-bezier(.4,0,.2,1)"})}catch(e){}const h=el.querySelector(".hint");if(h)h.remove();
    const fc=el.querySelectorAll(".fc-face");if(fc.length===2){fc[0].setAttribute("aria-hidden",flipped);fc[1].setAttribute("aria-hidden",!flipped)}}
  else paintCard(el,c,flipped,extra);
  fitCard(el);
}

/* ======================================================================
   NAKŁADKI: arkusz talii, potwierdzenia resetu, pełny ekran.
   Każda dostaje wpis w historii – systemowe „Wstecz” zamyka ją jak w innych aplikacjach.
   ====================================================================== */
let OV=null;
function openOverlay(name){if(T)location.hash=T.id+"/"+name}
function closeOverlays(silent){closeFull(silent);closeSheet();if(TY&&TY.isRunning())TY.closeRun();OV=null}
function syncOverlay(sub){
  if(OV===sub)return;
  closeOverlays(false);
  if(!sub)return;
  OV=sub;
  if(sub==="full"){if(curTab!=="fiszki")showTab("fiszki");openFull()}
  else if(sub==="talia"&&$("#fiszki"))sheetDeck();
  else if(sub==="reset-fiszki"&&$("#fiszki"))sheetResetF();
  else if(sub==="reset-cw"&&$("#cwiczenia"))sheetResetCw();
  else OV=null;
}
/* tło pod oknem niedostępne dla czytnika ekranu i fokusu */
function setInert(on){const a=$("#app");if(!a)return;if(on)a.setAttribute("inert","");else if(!$(".ovl:not(.closing)")&&!$("#full"))a.removeAttribute("inert")}
/* arkusze „lokalne” (słowo z tekstu, brak głosu, potwierdzenia w Ustawieniach) dostają własny wpis w historii – Wstecz zamyka tylko arkusz */
function closeLocal(){const o=$(".ovl[data-hist]");if(o&&history.state&&history.state.sheet)history.back();else closeSheet()}
addEventListener("popstate",()=>{const o=$(".ovl[data-hist]");if(o)closeSheet()});
function sheet(html,label,local){
  const had=!!$(".ovl[data-hist]");
  closeSheet(true);
  const o=document.createElement("div");o.className="ovl";
  o.innerHTML=`<div class="scrim" data-close></div><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="grab" aria-hidden="true"></div>${html}</div>`;
  if(local){o.dataset.hist="1";if(!had||!(history.state&&history.state.sheet))history.pushState({sheet:1},"")}
  document.body.appendChild(o);document.body.classList.add("locked");setInert(true);
  o.addEventListener("click",e=>{if(e.target.closest("[data-close]")){if(local)closeLocal();else goBack()}});
  requestAnimationFrame(()=>o.classList.add("open"));try{tipize(o)}catch(e){}
  const f=o.querySelector(".sheet button");if(f)setTimeout(()=>f.focus({preventScroll:true}),60);
  return o;
}
function closeSheet(now){
  const o=$(".ovl:not(.closing)");if(!o)return;
  o.classList.remove("open");
  o.removeAttribute("data-hist");o.classList.add("closing");
  const done=()=>{o.remove();setInert(false)};
  if(now||reduceMotion())done();else setTimeout(done,290);
  if(!FS)document.body.classList.remove("locked");
}
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&OV)goBack()});
/* 7.8: klawiatura na komputerze – fiszki: spacja obraca, → umiem, ← nie umiem, Z cofa */
document.addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  const full=$("#full"),inF=!!full,act=sel=>{const b=$(sel);if(b&&!b.disabled&&b.offsetParent!==null){e.preventDefault();b.click();return true}return false};
  if(!inF&&!(VIEW==="topic"&&curTab==="fiszki"))return;
  if(e.key===" "||e.key==="Enter"){if(t&&t.tagName==="BUTTON"&&e.key==="Enter")return;const c=inF?$("#fscard"):$("#card");if(c){e.preventDefault();c.click()}return}
  if(e.key==="ArrowRight")return void act(inF?"#fsyes":"#fyes");
  if(e.key==="ArrowLeft")return void act(inF?"#fsno":"#fno");
  if(e.key==="z"||e.key==="Z"||e.key==="Backspace")act(inF?"#fsundo":"#fundo")});

/* Arkusz „Talia” – kilka wyborów naraz, więc zamyka się dopiero na „Gotowe” albo stuknięcie obok */
function sheetDeck(){
  const srcs=sourcesOf(),cnt=s=>uniqCards(DECK.filter(c=>inS(c,s))).length;
  const o=sheet(`<h2>Talia fiszek</h2>
    <div class="block"><span class="label">Co powtarzasz${srcs.length>1?" <small>– możesz zaznaczyć kilka</small>":""}</span>${chipsHTML("dsrc",[["all","Wszystko",cnt("all")],...srcs.map(s=>[s,s,cnt(s)])],F.src)}</div>
    <div class="block"><span class="label">Kierunek</span>${segHTML("ddir",[["pl","Polski → rosyjski"],["ru","Rosyjski → polski"]],F.dir,"full")}</div>
    <div class="block"><span class="label">Kolejność</span>${segHTML("dord",[["seq","Po kolei"],["rnd","Losowo"]],F.ord,"full")}</div>
    <div class="block"><span class="label">Odpowiedź</span>${segHTML("dquiz",[["0","Oceniam sam"],["1","Wpisuję"]],S.fquiz?"1":"0","full")}<p class="note tip">„Wpisuję”: piszesz słowo, a aplikacja sprawdza (jak na kolokwium). Działa w zwykłym widoku fiszek.</p></div>
    <p class="note tip">Liczby kart są bez powtórzeń: to samo słowo z kilku działów to jedna karta.</p>
    <button type="button" class="btn primary block" data-close>Gotowe</button>
    <button type="button" class="btn text block" id="dreset">${icon("reset")}<span>Zacznij od nowa…</span></button>`,"Talia fiszek");
  if(F.src.includes("||"))o.querySelectorAll("#dsrc .chip").forEach(c=>c.setAttribute("aria-pressed",F.src.split("||").includes(c.dataset.v)));
  o.querySelector("#dreset").onclick=()=>{history.replaceState(null,"","#"+T.id+"/reset-fiszki");OV="reset-fiszki";sheetResetF()};
  /* kilka działów naraz: stuknięcie zaznacza/odznacza, „Wszystko” czyści wybór */
  o.querySelector("#dsrc").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;const v=b.dataset.v;let set=F.src==="all"?[]:F.src.split("||");
    if(v==="all")set=[];else set=set.includes(v)?set.filter(x=>x!==v):[...set,v];F.src=set.length?set.join("||"):"all";store.set("fsrc:"+T.id,F.src);
    o.querySelectorAll("#dsrc .chip").forEach(c=>c.setAttribute("aria-pressed",F.src==="all"?c.dataset.v==="all":set.includes(c.dataset.v)));buildQueue()};
  o.querySelector("#ddir").onclick=e=>{const v=e.target.dataset.v;if(!v)return;F.dir=v;store.set("fdir",v);segPress("ddir",v);srsSets();buildQueue()};
  o.querySelector("#dord").onclick=e=>{const v=e.target.dataset.v;if(!v)return;F.ord=v;store.set("ford",v);segPress("dord",v);buildQueue()};
  o.querySelector("#dquiz").onclick=e=>{const v=e.target.dataset.v;if(!v)return;S.fquiz=v==="1";saveSettings();segPress("dquiz",v);drawCard()};
}
/* Potwierdzenie przed nieodwracalnym – z wyjaśnieniem skutków */
function confirmSheet(title,body,actionLabel,onYes,local){
  const o=sheet(`<div class="alert-ic">${icon("alert")}</div><h2>${title}</h2><p>${body}</p>
    <div class="acts"><button type="button" class="btn" data-close>Anuluj</button><button type="button" class="btn danger solid" id="cyes">${actionLabel}</button></div>`,title,local);
  let done=false;o.querySelector("#cyes").onclick=()=>{if(done)return;done=true;onYes();local?closeLocal():goBack()};
}
function sheetResetF(){
  const cards=deckCards(),ids=new Set(cards.flatMap(idsOf)),all=uniqCards(DECK),allIds=new Set(DECK.map(c=>c.id));
  const marked=c=>idsOf(c).some(id=>SRS.pl[id]||SRS.ru[id]||UNK.pl.includes(id)||UNK.ru.includes(id));
  const cnt=set=>(set===allIds?all:cards).filter(marked).length;
  const shared=whole0=>!whole0&&cards.some(c=>idsOf(c).some(id=>!cards.some(x=>x.id===id)));
  const nameL=srcLabel(F.src),whole=F.src==="all";
  const o=sheet(`<div class="alert-ic">${icon("alert")}</div><h2>Zacząć od nowa?</h2>
    <p>Karty wrócą do nauki w obu kierunkach (PL → RU i RU → PL), a oznaczenia „Umiem” i „Nie umiem” znikną. Tego nie da się cofnąć.${shared(whole)?" Słowa, które są też w innych taliach tematu, zaczną się od nowa również tam.":""}</p>
    <div class="acts col">${whole?"":`<button type="button" class="btn danger solid twol" id="rdeck"><span>Tylko talia „${esc(nameL)}”</span><small>${cards.length} ${plural(cards.length,"karta","karty","kart")}, w tym oznaczonych: ${cnt(ids)}</small></button>`}
      <button type="button" class="btn danger twol${whole?" solid":""}" id="rall"><span>${whole?"Zacznij od nowa":"Cały temat"}</span><small>${all.length} ${plural(all.length,"karta","karty","kart")}, w tym oznaczonych: ${cnt(allIds)}</small></button>
      <button type="button" class="btn text" data-close>Anuluj</button></div>`,"Zacząć od nowa?");
  const wipe=set=>{["pl","ru"].forEach(d=>{set.forEach(id=>delete SRS[d][id]);UNK[d]=UNK[d].filter(id=>!set.has(id))});saveSrs();srsSets();buildQueue();goBack();toast("Fiszki zaczynają się od nowa")};
  const rd=o.querySelector("#rdeck");if(rd)rd.onclick=()=>wipe(ids);
  o.querySelector("#rall").onclick=()=>wipe(allIds);
}
function sheetResetCw(){
  const n=Object.values(EX.a).filter(x=>x&&(x.v||x.s)).length;
  confirmSheet("Zresetować ćwiczenia?",`Usuniesz <b>${n} ${plural(n,"odpowiedź","odpowiedzi","odpowiedzi")}</b> w tym temacie i wynik treningu odmiany (<b>${EX.dr.ok} z ${EX.dr.n}</b>). Tego nie da się cofnąć.`,"Resetuj ćwiczenia",
    ()=>{store.set(exKey(T),{a:{},dr:{ok:0,n:0}});KEYS={};renderCw();toast("Wyczyszczono ćwiczenia")});
}

/* ---------- Pełny ekran ----------
   W prawo = umiem, w lewo = nie umiem.
   Przyciski robią to samo co gesty (gest to skrót, nie jedyna droga). Stuknięcie obraca kartę od razu (touchend). */
let FS=null;
const SPRING="cubic-bezier(.34,1.56,.64,1)";
const deckIdx=c=>DECK.indexOf(c);
function orderRest(list,from){const rest=list.slice(from);if(F.ord==="rnd")shuffle(rest);else rest.sort((a,b)=>deckIdx(a)-deckIdx(b));return list.slice(0,from).concat(rest)}
function openFull(){
  if(FS||!F||!F.cur)return;
  FS={list:[F.cur,...F.queue],i:0,flip:false,hist:[]};FS.gate=!F.newOk;
  const o=document.createElement("div");o.id="full";o.className="judge-mode";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-label","Fiszki na pełnym ekranie");
  o.innerHTML=`<div class="bar fstop"><div class="fsl"><button type="button" class="fsx" id="fsclose" aria-label="Zamknij">${icon("close")}</button></div><div class="fsr"><button type="button" class="fsx" data-info="Stuknij kartę, żeby ją obrócić. • W prawo: umiem, w lewo: nie umiem. • ↶ cofa. • 🔀 miesza kolejne karty." aria-label="Jak to działa">${icon("info")}</button><button type="button" class="fsx" id="fsord" aria-pressed="${F.ord==="rnd"}" aria-label="Losowa kolejność">${icon("shuffle")}</button></div></div>
    <div class="bar c"><div class="counter" id="fscount" aria-live="polite"></div></div>
    <div class="bar fsbar"><div class="fsprog"><div class="pbar" aria-hidden="true"><i id="fspbar"></i></div><span class="pos" id="fspos"></span></div></div>
    <div class="stage" id="fsstage"><span class="lean lean-no" id="leanNo">${icon("close")}Nie umiem</span><span class="lean lean-yes" id="leanYes">${icon("check")}Umiem</span><div class="card" id="fscard" tabindex="0" role="button"></div></div>
    <div class="judge withundo" id="fsjudge"><button type="button" class="btn warnb no" id="fsno">${icon("close")}<span>Nie umiem</span></button>${undoBtn("fsundo")}<button type="button" class="btn okb yes" id="fsyes">${icon("check")}<span>Umiem</span></button></div>
      <div class="fsess" id="fsess2" aria-live="polite"><span class="r" data-for="fsno"><b id="fs2n">0</b><small>nie umiem</small></span><span data-for="fsundo"><b id="fs2l">0</b><small>zostało</small></span><span class="g" data-for="fsyes"><b id="fs2y">0</b><small>umiem</small></span></div>`;
  document.body.appendChild(o);document.body.classList.add("locked","fs");setInert(true);
  $("#fsclose").onclick=goBack;
  $("#fsord").onclick=e=>{const v=F.ord==="rnd"?"seq":"rnd";F.ord=v;store.set("ford",v);e.currentTarget.setAttribute("aria-pressed",v==="rnd");buzz(6);
    FS.list=orderRest(FS.list,FS.i+1);drawFull();toast(v==="rnd"?"Kolejne karty w losowej kolejności":"Kolejne karty po kolei")};
  $("#fsyes").onclick=()=>fsJudge(true);$("#fsno").onclick=()=>fsJudge(false);$("#fsundo").onclick=fsUndo;
  const card=$("#fscard"),stage=$("#fsstage");
  const flipNow=()=>{const c=FS.list[FS.i];if(!c||fsGate())return;FS.flip=!FS.flip;flipCard(card,FS.flip,c);seenFlip();buzz(5)};
  card.onclick=flipNow;
  card.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();flipNow()}};
  o.onkeydown=e=>{if(e.key==="ArrowRight")fsJudge(true);if(e.key==="ArrowLeft")fsJudge(false);if(e.key==="Backspace"||((e.ctrlKey||e.metaKey)&&e.key==="z"))fsUndo()};
  let sx=0,sy=0,dx=0,dy=0,moving=false,touching=false,vx=0,lx=0,lt=0,armed=false;
  const lean=v=>{const y=$("#leanYes"),n=$("#leanNo");y.style.opacity=v>0?Math.min(1,v/90):0;n.style.opacity=v<0?Math.min(1,-v/90):0;
    card.dataset.lean=Math.abs(v)<40?"":(v>0?"yes":"no")};
  stage.addEventListener("touchstart",e=>{if(e.target.closest("button")){touching=false;return}hideCoach();const t=e.touches[0];sx=lx=t.clientX;sy=t.clientY;lt=e.timeStamp;dx=dy=vx=0;moving=false;armed=false;touching=true;card.style.transition="none"},{passive:true});
  stage.addEventListener("touchmove",e=>{if(!touching||!FS||!FS.list.length||fsGate())return;const t=e.touches[0];dx=t.clientX-sx;dy=t.clientY-sy;
    const dt=e.timeStamp-lt;if(dt>0){vx=.7*((t.clientX-lx)/dt)+.3*vx;lx=t.clientX;lt=e.timeStamp}
    if(!moving&&Math.hypot(dx,dy)>8)moving=true;
    if(!moving)return;
    const x=dx;
    card.style.transform=`translate(${x}px,${dy*.15}px) rotate(${x/22}deg) scale(1.02)`;lean(dx);
    const over=Math.abs(dx)>90;if(over&&!armed){armed=true;buzz(8)}else if(!over)armed=false},{passive:true});
  stage.addEventListener("touchend",e=>{if(!touching)return;touching=false;
    if(e.cancelable)e.preventDefault();   /* bez opóźnionego „click” */
    if(!moving){if(e.target.closest("#fscard"))flipNow();return}
    const far=Math.abs(dx)>90||(Math.abs(dx)>30&&Math.abs(vx)>.45&&Math.sign(vx)===Math.sign(dx));
    if(far){fsJudge(dx>0);return}
    lean(0);card.style.transition=reduceMotion()?"none":`transform .49s ${SPRING}`;card.style.transform=""},{passive:false});
  stage.addEventListener("touchcancel",()=>{touching=false;lean(0);card.style.transition=`transform .39s ${SPRING}`;card.style.transform=""});
  drawFull();
  /* podpowiedź gestu – raz, przy pierwszym otwarciu */
  if(!store.get("hint:swipe",false)){
    const c=document.createElement("div");c.className="coach";c.id="coach";
    c.innerHTML=`<span class="cn">${icon("left")}<small>nie umiem</small></span><span class="cy">${icon("right")}<small>umiem</small></span>`;
    stage.appendChild(c);store.set("hint:swipe",true);setTimeout(hideCoach,4200);
  }
  card.focus({preventScroll:true});
}
function hideCoach(){const c=$("#coach");if(c)c.remove()}
const fsGate=()=>FS&&FS.gate&&FS.list[FS.i]&&isNewCard(FS.list[FS.i]);
function drawFull(){
  const c=FS.list[FS.i],gate=fsGate();
  $("#fscount").innerHTML=counterHTML();$("#full").classList.toggle("ended",!c||gate);
  {const tot=deckCards(),kk=tot.filter(mastered).length,pb=$("#fspbar");if(pb)pb.style.width=(tot.length?kk/tot.length*100:0)+"%"}
  {
    $("#fspos").textContent=FS.list.length?`Zostało: ${FS.list.length}`:"";
    {const q=x=>$(x);if(q("#fs2l")){q("#fs2l").textContent=fsLeft(FS.list);q("#fs2y").textContent=SESS.y;q("#fs2n").textContent=SESS.n;requestAnimationFrame(()=>fsessAlign("#fsess2"))}}
    $("#fsyes").disabled=$("#fsno").disabled=!c;$("#fsundo").disabled=!FS.hist.length;
  }
  const card=$("#fscard");card.dataset.lean="";
  if(gate){const left=FS.list.slice(FS.i).filter(isNewCard).length;card.className="card done";
    card.innerHTML=`${icon("check")}<div class="front">Powtórki na dziś zrobione</div><p>Następne są nowe karty (${left}).</p><div class="row" style="flex-wrap:wrap;justify-content:center"><button type="button" class="btn" id="fsend">Zamknij</button><button type="button" class="btn primary" id="fsnew">Ucz się nowych</button></div>`;
    $("#fsend").onclick=goBack;$("#fsnew").onclick=()=>{F.newOk=true;FS.gate=false;drawFull()};return}
  if(!c&&SESS.fy.size+SESS.fm.size>0&&!SESS.done){SESS.done=true;const y=SESS.fy.size,n=SESS.fm.size;setTimeout(()=>celebrate({title:"Talia przerobiona",sub:T?T.ru:"",y,n,perfect:!n}),300)}
  if(!c){card.className="card done";card.innerHTML=`${icon("check")}<div class="front">Talia przerobiona.</div><button type="button" class="btn primary" id="fsend">Zamknij pełny ekran</button>`;$("#fsend").onclick=goBack;return}
  paintCard(card,c,FS.flip);
}
/* Odlot: animuje się kopia karty (widać, dokąd poszła), a prawdziwa karta od razu pokazuje następną */
function flyGhost(card,dirX){
  if(reduceMotion())return;
  const g=card.cloneNode(true);g.removeAttribute("id");g.removeAttribute("tabindex");g.classList.add("ghost",dirX>0?"gyes":"gno");
  Object.assign(g.style,{position:"absolute",left:card.offsetLeft+"px",top:card.offsetTop+"px",width:card.offsetWidth+"px",height:card.offsetHeight+"px",
    margin:"0",pointerEvents:"none",zIndex:"3",transition:"none",transform:card.style.transform||"",opacity:"1"});
  card.parentNode.appendChild(g);void g.offsetWidth;
  g.style.transition="transform .46s cubic-bezier(.3,.6,.35,1), opacity .46s cubic-bezier(.6,0,.9,.5)";
  g.style.transform=`translate(${dirX*135}%,-6%) rotate(${dirX*24}deg)`;g.style.opacity="0";
  setTimeout(()=>g.remove(),500);
}
function popIn(card,under){
  card.style.transition="none";card.dataset.lean="";
  if(reduceMotion()){card.style.transform="";card.style.opacity="1";return}
  /* under: następna karta „spod spodu” – z głębi, lekko przygaszona */
  card.style.transform=under?"scale(.88)":"translateY(18px) scale(.92)";card.style.opacity=under?".35":"0";void card.offsetWidth;
  card.style.transition=`transform ${under?.5:.44}s ${SPRING}, opacity ${under?.3:.18}s ease-out`;card.style.transform="";card.style.opacity="1";
}
function fsJudge(yes){
  if(!FS||!FS.list.length||fsGate())return;const now=Date.now();if(now-(FS.lastJ||0)<220)return;FS.lastJ=now;
  const card=$("#fscard"),c=FS.list[FS.i];
  hideCoach();card.dataset.lean=yes?"yes":"no";flyGhost(card,yes?1:-1);buzz(yes?14:22);
  FS.hist.push(Object.assign(snapMarks(c),{list:FS.list.slice(),i:FS.i}));if(FS.hist.length>50)FS.hist.shift();
  FS.list.splice(FS.i,1);
  judge(c,yes);
  if(!yes){
    if(!F.newOk&&FS.list.slice(FS.i).some(isNewCard))requeue(FS.list,c,FS.i);
    else if(F.ord==="rnd"&&FS.list.length>2){const min=Math.min(3,FS.list.length),pos=FS.i+min+Math.floor(Math.random()*(FS.list.length-FS.i-min+1));FS.list.splice(pos,0,c)}
    else FS.list.push(c)}
  if(FS.i>=FS.list.length)FS.i=0;
  fqSave(FS.list.slice(FS.i).concat(FS.list.slice(0,FS.i)));
  FS.flip=false;drawFull();popIn(card,true);bump(yes?"#fscount .okp":"#fscount .warnp");
  ["leanYes","leanNo"].forEach(id=>$("#"+id).style.opacity=0);
}
function fsUndo(){
  if(!FS)return;const h=FS.hist.pop();if(!h)return;
  restoreMarks(h);FS.list=h.list;FS.i=h.i;FS.flip=false;drawFull();
  const card=$("#fscard");
  if(!reduceMotion()){card.style.transition="none";card.style.transform="translateX(-30%) rotate(-6deg)";card.style.opacity="0";void card.offsetWidth;
    card.style.transition=`transform .44s ${SPRING}, opacity .2s ease-out`;card.style.transform="";card.style.opacity="1"}
  buzz(8);toast("Cofnięto: "+shortWord(h.c),"info");
}
function closeFull(silent){
  if(!FS)return;
  const before=FS.list.slice(0,FS.i),rest=FS.list.slice(FS.i);
  FS=null;const o=$("#full");if(o)o.remove();document.body.classList.remove("fs");setInert(false);
  if(!$(".ovl:not(.closing)"))document.body.classList.remove("locked");
  if(silent||!F||!$("#fiszki"))return;
  F.hist=[];F.queue=rest.concat(before).filter(c=>!known.has(c.id));next();
}

/* ======================================================================
   PISANIE CYRYLICĄ (logika w typing.js)
   ====================================================================== */
let TY=null;
function typing(){return TY||(TY=window.RosyjskiTyping({$,$$,esc,store,icon,toast,buzz,goBack,segHTML,segPress,chipsHTML,reduceMotion,plural,TOPICS,speak,ttsTap,ttsAvailable,accentsOn:()=>!!S.accents,act:k=>act(k)}))}
let PIS=null;
window.__pis=()=>pismo();function pismo(){return PIS||(PIS=window.RosyjskiPismo({$,esc,store,icon,toast,buzz,sfx,TOPICS,speak:ttsAvailable()?(t=>ttsTap(t,t,document.activeElement&&document.activeElement.closest?document.activeElement.closest("button"):null)):null,sayLong:ttsAvailable()?((ss,f,on,d)=>sayLong(ss,f,on,d)):null,stopSay:()=>stopSpeak(),S:()=>S,act:k=>act(k),go:sub=>{location.hash="pismo"+(sub?"/"+sub:"")},back:goBack,slInk:(id,pages)=>slInkSet(id,pages),
  news:{load:cb=>loadSlownik(cb),lookup:w=>dictLookup(w),known:w=>{const r=dictLookup(w);return !!r&&(r.from==="app"||r.from==="news")},pop:(w,s,a)=>newsWordPop(w,s,a),
    distract:n=>{const v=[...new Set([...appVocab().values()].map(x=>String(x.pl).split(/[;,(]/)[0].trim()).filter(x=>x&&x.length<40&&!/[←→]/.test(x)))];return shuffle(v).slice(0,n)},
    add:list=>{const l=newsDeck();list.forEach(x=>{if(!l.some(y=>lowE(y.ru)===lowE(x.ru)))l.unshift({ru:x.ru,pl:String(x.pl).slice(0,120),s:String(x.s||"").slice(0,300),t:x.t||"",d:DAY()})});store.set("newsdeck",l)},
    extra:()=>{const o=[];const t=ndToday();(t?t.list:[]).forEach(a=>a.paras.forEach(p=>p.split(/(?<=[.!?…])\s+(?=[«„"А-ЯЁ])/).forEach(x=>o.push(x))));return o},
    sources:()=>{const out=[],t=ndToday();(t?t.list:[]).forEach(a=>out.push({title:a.title,src:a.src+" · Newsy dnia",text:a.paras.join(" ")}));
      const sl=slToday();(sl?sl.list:[]).forEach(a=>out.push({title:a.title,src:a.src+" · Słuchanie dnia",text:a.text}));
      ndArchive().filter(a=>!out.some(o=>o.title===a.title)).slice(0,6).forEach(a=>out.push({title:a.title,src:a.src+" · wcześniejsze",text:a.paras.join(" ")}));
      const own=window.ROSYJSKI_DYKT||[];for(let i=0;i<own.length;i+=6)out.push({title:own[i][0].split(" ").slice(0,6).join(" ")+"…",src:"Moje newsy",text:own.slice(i,i+6).map(x=>x[0]).join(" ")});
      return out}}}))}
const twSwitch=cur=>`<div class="wrap twsw">${segHTML("twsw",[["kb","Klawiatura"],["pen","Rysik – pismo ręczne"]],cur,"full")}</div>`;
function bindTwSwitch(){const el=$("#twsw");if(el)el.onclick=e=>{const b=e.target.closest("button");if(!b)return;const h=b.dataset.v==="pen"?"#pismo":"#pisanie";if(location.hash!==h){history.replaceState(null,"",h);route()}}}
function pismoView(){
  closeOverlays(true);VIEW="pismo";T=null;saveLast();
  const anim=enterClass(1);
  document.title="Pismo ręczne · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-pismo ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>Nauka</span></button>
      <div class="appbar-title"><b>Pisanie cyrylicą</b><span id="pissub">Pismo ręczne</span></div>
      <button type="button" class="morebtn" data-info="Pisz rysikiem jak w rosyjskim zeszycie do kaligrafii. Wybierz ćwiczenie i prowadź rysik po wzorze. Wzór pisma (szkolne albo dorosłe) zmienisz w Ustawieniach → Pisanie → Pismo ręczne." aria-label="Wyjaśnienie">${icon("info")}</button></div></header>
    ${twSwitch("pen")}<main class="wrap section" id="pismo"></main>
  </div>`;
  $("#back").onclick=goBack;bindTwSwitch();
}
function typingView(){
  closeOverlays(true);VIEW="typing";T=null;saveLast();
  const anim=enterClass(1);
  document.title="Gra: Cyrylica · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-typing ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz – Gry">${icon("back")}<span>Gry</span></button>
      <div class="appbar-title"><b>Gra: Cyrylica</b></div></div></header>
    ${twSwitch("kb")}<main class="wrap section" id="typing"></main>
    <div class="startbar"><div class="wrap"><button type="button" class="btn primary block" id="tstart"><span class="st1">Start</span><span class="st2" id="tstartsub"></span></button></div></div>
  </div>`;
  $("#back").onclick=goBack;bindTwSwitch();
  typing().render($("#typing"));
  scrollTo(0,0);
}
/* ======================================================================
   NA DZIŚ (5.17): Fiszki dnia (25 słówek dziennie, losowo, bez powtórzeń między dniami),
   Newsy dnia (3 najnowsze artykuły ze Swobody i Meduzy, pobierane na tym urządzeniu)
   i talia „Z newsów” (słowa dodane podczas czytania).
   ====================================================================== */
/* --- słownik: słówka aplikacji → słownik offline (Wikisłownik) → internet --- */
function lemmaCands(form){
  const f=form.toLowerCase().replace(/ё/g,"е").replace(/́/g,""),out=[],add=x=>{if(x&&x.length>=2&&!out.includes(x))out.push(x)};
  add(f);
  let refl="",b=f;if(/(ся|сь)$/.test(f)&&f.length>4){refl="ся";b=f.slice(0,-2)}
  const V=(stem,ends)=>ends.forEach(e=>{add(stem+e+refl);if(refl)add(stem+e)});
  const IRR={людей:"люди",людям:"люди",людьми:"люди",людях:"люди",детей:"дети",детям:"дети",детьми:"дети",детях:"дети",этих:"этот",этим:"этот",этими:"этот",этого:"этот",этому:"этот",эту:"этот",эта:"этот",это:"этот",эти:"этот",тех:"тот",тем:"тот",теми:"тот",того:"тот",той:"тот",ту:"тот",всех:"весь",всем:"весь",всеми:"весь",всего:"весь",всей:"весь",всю:"весь",вся:"весь",все:"весь",нам:"мы",нас:"мы",нами:"мы",вам:"вы",вас:"вы",ему:"он",его:"он",ней:"она",нее:"она",ее:"она",ей:"она",них:"они",ними:"они",им:"они",их:"они",меня:"я",мне:"я",мной:"я",тебя:"ты",тебе:"ты",тобой:"ты",себя:"себя",шел:"идти",шла:"идти",шли:"идти",пошел:"пойти",пошла:"пойти",пошли:"пойти"};if(IRR[f])add(IRR[f]);
  for(const e of ["ыми","ими","ого","его","ому","ему","ая","яя","ое","ее","ую","юю","ые","ие","ых","их","ым","им","ой","ей","ий","ый","ом","ем"]){if(!refl&&f.endsWith(e)&&f.length-e.length>=2){const s=f.slice(0,-e.length);add(s+"ый");add(s+"ий");add(s+"ой")}}
  let m;
  if((m=b.match(/^(.+?)(вш|ш)(ий|ая|ее|ие|его|ему|им|ем|ей|ую|их|ими|ого|ому|ым|ой|ое|ые|ых|ыми)$/)))V(m[1],["ть","ти"]);
  if((m=b.match(/^(.+?)(ющ|ущ|ящ|ащ)(ий|ая|ее|ие|его|ему|им|ем|ей|ую|их|ими)$/))){V(m[1],["ть","ать","ять","ить","еть"]);if(/у$/.test(m[1]))V(m[1].slice(0,-1),["овать","евать"])}
  if((m=f.match(/^(.+?)(енн|ённ|анн|янн|т)(ый|ая|ое|ые|ого|ому|ым|ой|ую|ых|ыми|ом)$/))){add(m[1]+"ить");add(m[1]+"ать");add(m[1]+"ять");add(m[1]+"еть");add(m[1]+"ть")}
  if((m=f.match(/^(.+?)(ен|ён|ан|ян)(а|о|ы)?$/))&&f.length>5){add(m[1]+"ить");add(m[1]+"ать")}
  if((m=b.match(/^(.+?)(ем|им)(ый|ая|ое|ые|ого|ому|ым|ой|ую|ых|ыми)$/)))V(m[1],["ать","ять","ить","еть"]);
  if((m=b.match(/^(.+)(л|ла|ло|ли)$/))){V(m[1],["ть"]);if(/[бгдзкпстх]$/.test(m[1]))V(m[1],["нуть","ти","ть"])}
  if((m=b.match(/^(.+[бгзкпсх])$/)))V(m[1],["нуть","ти"]);
  if((m=b.match(/^(.+?)(я|а|вши)$/)))V(m[1],["ть","ать","ять","ить","еть"]);
  if((m=f.match(/^(.+?)(ейш|айш)(ий|ая|ее|ие|его|ему|им|ем|ей|ую|их|ими|ого|ому|ым|ой|ое|ые|ых|ыми)$/))){add(m[1]+"ый");add(m[1]+"кий");add(m[1]+"ий")}
  if((m=b.match(/^(.+)(вшись|в)$/)))V(m[1],["ть"]);
  if((m=b.match(/^(.+?)(ую|уешь|ует|уем|уете|уют)$/)))V(m[1],["овать","евать"]);
  if((m=b.match(/^(.+?)(ю|у|ешь|ет|ем|ете|ют|ут|ёшь|ёт|ём|ёте)$/))){V(m[1],["ть","ать","ять","еть","ить","нуть"]);if(/[аяеи]$/.test(m[1]))V(m[1],["ть"])}
  if((m=b.match(/^(.+?)(ю|у|ишь|ит|им|ите|ят|ат|я|а)$/))){const s=m[1];V(s,["ить","еть","ать"]);
    const alt={"ж":["д","з"],"ч":["т"],"ш":["с"],"щ":["ст","т"]};const l=s.slice(-1);(alt[l]||[]).forEach(r=>V(s.slice(0,-1)+r,["ить","еть"]));if(/[бпвмф]л$/.test(s))V(s.slice(0,-1),["ить","еть"])}
  for(const e of ["ами","ями","иями","ах","ях","ам","ям","ов","ев","ей","ом","ем","ой","ью","ии","ию","ия","ие","а","я","у","ю","е","ы","и","о",""]){
    if(f.endsWith(e)&&f.length-e.length>=2){const s=f.slice(0,f.length-e.length);
      ["","а","я","о","е","ь","ия","ие","й"].forEach(x=>add(s+x));if(/ь$/.test(s)){add(s.slice(0,-1)+"я");add(s.slice(0,-1)+"а")}
      if(/[бвгдзклмнпрстфхцчшщж]$/.test(s)&&s.length>=3){add(s.slice(0,-1)+"е"+s.slice(-1));add(s.slice(0,-1)+"о"+s.slice(-1));add(s.slice(0,-2)+s.slice(-1)+"а")}
      if(/[ео][бвгдзклмнпрстфхцчшщж]$/.test(s)){add(s.slice(0,-2)+s.slice(-1)+"а");add(s.slice(0,-2)+s.slice(-1)+"я");add(s.slice(0,-2)+s.slice(-1)+"о")}}}
  return out}
let APPVOC=null;
function appVocab(){if(APPVOC)return APPVOC;APPVOC=new Map;
  TOPICS.forEach(t=>{let d=[];try{d=deckOf(t)}catch(e){}d.forEach(c=>{if(c.src==="Zdania")return;
    firstAlt(c.ru).split(/\s*\/\s*/).forEach(r=>{const k=lowE(r).replace(/[^а-я-]/g,"");if(k&&!/\s/.test(lowE(r).trim())&&!APPVOC.has(k))APPVOC.set(k,{ru:r.trim(),pl:c.pl,where:t.pl||t.ru||""})})})});
  return APPVOC}
let SLOWNIK_ST=0;/* 0 nie wczytany, 1 wczytuje, 2 gotowy, 3 błąd */
function loadSlownik(cb){if(window.ROSYJSKI_SLOWNIK){SLOWNIK_ST=2;cb();return}
  if(SLOWNIK_ST===3){cb();return}
  const q=(loadSlownik.q=loadSlownik.q||[]);q.push(cb);if(SLOWNIK_ST===1)return;SLOWNIK_ST=1;
  const s=document.createElement("script");s.src=dataBase()+"slownik.js";
  const fin=ok=>{SLOWNIK_ST=ok&&window.ROSYJSKI_SLOWNIK?2:3;const l=q.splice(0);l.forEach(f=>{try{f()}catch(e){}})};
  s.onload=()=>fin(true);s.onerror=()=>fin(false);document.head.appendChild(s)}
/* słowo z tekstu → {ru, pl, from:"app"|"news"|"dict", where} albo null */
function dictLookup(word){const cands=lemmaCands(word),av=appVocab(),nd=newsDeck(),D=window.ROSYJSKI_SLOWNIK||{};
  for(const k of cands){const n=nd.find(x=>lowE(x.ru)===k);if(n)return {ru:n.ru,pl:n.pl,from:"news"};
    const a=av.get(k);if(a)return {ru:a.ru,pl:a.pl,from:"app",where:a.where};
    const d=D[k];if(d)return {ru:d[0],pl:d[1],pos:d[2],from:"dict"}}
  return null}
const MT_URL="https://api.mymemory.translated.net/get?langpair=ru|pl&q=",GT_URL="https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=pl&dt=t&dt=bd&q=";
/* tłumaczenie z internetu; raz przetłumaczone zdania i słowa zostają w telefonie (działają potem offline). W pamięci: tekst albo {t, ai:1} */
const trKey=t=>String(t).trim().toLowerCase().slice(0,480);
const trGet=t=>{const v=store.get("tr:cache",{})[trKey(t)];return v==null?null:typeof v==="string"?{t:v,ai:0}:v};
const trCached=t=>{const v=trGet(t);return v?v.t:null};
function trSave(text,r,ai){const c=store.get("tr:cache",{});c[trKey(text)]=ai?{t:r,ai:1}:r;const ks=Object.keys(c);ks.slice(0,Math.max(0,ks.length-400)).forEach(k=>delete c[k]);store.set("tr:cache",c)}
/* szybkie tłumaczenie: Google (bez klucza), a gdy nie odpowie – MyMemory */
function quickTr(text,cb){const one=!/\s/.test(String(text).trim()),same=r=>r.trim().toLowerCase()===String(text).trim().toLowerCase();
  const mm=()=>xhrRaw(MT_URL+encodeURIComponent(text),t=>{let r=null;try{const j=JSON.parse(t);r=j&&j.responseData&&j.responseData.translatedText}catch(e){}
    if(r&&(/MYMEMORY|INVALID|QUERY LENGTH/i.test(r)||same(r)))r=null;cb(r?htmlText(r):null)},8000);
  xhrRaw(GT_URL+encodeURIComponent(text),t=>{let r=null;try{const j=JSON.parse(t);r=(j[0]||[]).map(x=>x&&x[0]||"").join("").trim();
      if(one&&Array.isArray(j[1])){const alt=[];j[1].forEach(p=>(p&&p[1]||[]).forEach(w=>{if(alt.length<3&&!alt.includes(w))alt.push(w)}));if(alt.length)r=[r.toLowerCase(),...alt.filter(w=>w!==r.toLowerCase())].slice(0,3).join(", ")}}catch(e){}
    if(r&&!same(r))cb(r);else mm()},7000)}
/* 8.67: od razu szybkie tłumaczenie, a z kluczem AI – po chwili lepsze z AI (cb(tekst, "quick"|"ai"|"none", czy AI jeszcze pracuje));
   o.best: jedno wywołanie z najlepszym wynikiem; o.quick: bez AI */
function netTranslate(text,cb,o){o=o||{};const c=trGet(text),ai=!o.quick&&aiOn()&&S.aiTr!==false&&isOnline();
  if(c&&(c.ai||!ai)){cb(c.t,c.ai?"ai":"quick",false);return}
  if(!isOnline()){cb(null,"none",false);return}
  let q=c?c.t:null,qDone=!!c,aiDone=!ai,aiR=null,sent="";
  const step=()=>{if(sent==="end")return;
    if(aiR){sent="end";cb(aiR,"ai",false);return}
    if(o.best){if(aiDone&&qDone){sent="end";cb(q,q?"quick":"none",false)}return}
    if(q&&!sent){sent=aiDone?"end":"q";cb(q,"quick",!aiDone);return}
    if(aiDone&&qDone){sent="end";cb(q,q?"quick":"none",false)}};
  if(!c)quickTr(text,r=>{qDone=true;if(r){q=r;if(!aiR)trSave(text,r,false)}step()});
  if(ai)aiTranslate(text).then(r=>{aiDone=true;if(r){aiR=r;trSave(text,r,true)}step()});
  step()}
/* całe teksty: zdania po kolei szybkim tłumaczem (widać od razu), potem całość z AI */
const isNetR=r=>r.from==="net"||r.from==="ai";
function slTranslate(text,p){const full="full:"+text,hit=trGet(full);if(hit&&hit.ai){p.textContent=hit.t;return}
  p.textContent="Tłumaczę…";const ss=String(text).split(/(?<=[.!?…])\s+/).filter(Boolean),out=[];let i=0,aiR=null;
  const note=()=>aiOn()&&S.aiTr!==false&&!aiR?"\n\nAI poprawia tłumaczenie…":"";
  const go=()=>{if(aiR)return;if(i>=ss.length){p.textContent=out.join(" ")+note();return}
    netTranslate(ss[i++].slice(0,480),r=>{if(aiR)return;if(r==null&&!out.length){p.textContent=isOnline()?"Nie udało się przetłumaczyć. Spróbuj za chwilę.":"Brak internetu.";i=ss.length+1;return}out.push(r||"…");p.textContent=out.join(" ")+(i<ss.length?" …":note());go()},{quick:true})};go();
  if(aiOn()&&S.aiTr!==false&&isOnline())aiTranslate(text).then(r=>{if(!r){if(i>=ss.length&&out.length)p.textContent=out.join(" ");return}aiR=r;trSave(full,r,true);p.textContent=r;p.classList.add("aidone")})}
function openExt(url){try{if(window.AndroidApp&&AndroidApp.openUrl){AndroidApp.openUrl(url);return}}catch(e){}try{window.open(url,"_blank","noopener")}catch(e){}}

/* --- talia „Z newsów” --- */
/* 8.46: kategorie słów z newsów – aplikacja przydziela temat sama (słowo, tłumaczenie, zdanie, tytuł artykułu); można przenieść słowo i tworzyć własne */
const NCAT=[["Polityka",["полит","президент","правительств","министр","парламент","госдум","=дума","думы","выбор","голосов","парти","кремл","власт","оппозиц","депутат","губернатор","санкци","переговор","дипломат","посол","саммит","мэр","премьер","режим","протест","митинг","государств","=страна","=страны","нато","оон","лидер","путин"],["polity","prezydent","rząd","minist","parlament","wybor","głosow","parti","władz","opozyc","posł","sankcj","negocj","dyplom","ambasad","szczyt","premier","protest","państw","kraj"]],
  ["Gospodarka",["эконом","рубл","доллар","=евро","=цена","=цены","цен","инфляц","банк","бюджет","налог","нефт","=газ","газа","экспорт","импорт","рынок","рынк","компани","бизнес","производств","зарплат","деньг","денег","кредит","ставк","торгов","инвест","прибыл","доход","расход","финанс","промышлен","завод","акци","бирж","безработ","пошлин","ввп"],["gospodar","rubel","rubl","dolar","cen","inflac","bank","budżet","podat","ropa","ropy","gaz","eksport","import","rynek","rynk","firm","biznes","produkc","pensj","wynagrodz","pieniąd","kredyt","stop","handl","inwest","zysk","dochód","finans","przemysł","fabryk","akcj","giełd","bezroboc","cło","cła"]],
  ["Wojsko i bezpieczeństwo",["войн","арми","военн","солдат","атак","=удар","удары","ракет","дрон","беспилот","обстрел","фронт","оборон","наступлен","мобилиз","оруж","бомб","взрыв","погиб","ранен","теракт","террор","безопасност","пленн","снаряд","танк","самолёт","самолет","штурм","границ","всу"],["wojn","armi","wojsk","żołnierz","atak","uderz","rakiet","dron","ostrzał","front","obron","ofensyw","mobiliz","broń","broni","bomb","wybuch","zgin","rann","teror","bezpiecz","jeńc","jeniec","pocisk","czołg","samolot","szturm","granic"]],
  ["Prawo i sądy",["суд","закон","приговор","арест","задерж","обвин","=дело","=дела","прокур","адвокат","следств","следовател","полици","преступ","штраф","=срок","колони","тюрьм","осужд","иноагент","экстремист","конституц","запрет","розыск","обыск"],["sąd","prawo","prawa","prawn","wyrok","areszt","zatrzym","oskarż","sprawa","prokur","adwokat","śledz","polic","przestęp","grzywn","kara","kary","więzien","skaza","ustaw","konstytuc","zakaz","poszukiw","rewizj"]],
  ["Społeczeństwo",["обществ","люд","жител","семь","дет","школ","университет","студент","здоров","больниц","врач","медиц","пенси","социальн","миграц","мигрант","населен","деревн","жиль","квартир","образован","религи","церк","молодёж","молодеж"],["społecz","ludz","mieszkań","mieszkan","rodzin","dzieci","dziec","szkoł","uniwersyt","student","zdrow","szpital","lekarz","medyc","emeryt","socjal","migrac","migrant","ludność","wieś","wsi","edukac","religi","cerkiew","kości","młodzież"]],
  ["Kultura",["культур","театр","кино","фильм","музык","концерт","книг","писател","литератур","художник","выставк","музе","песн","артист","актёр","актер","актрис","режисс","поэт","фестивал","искусств","роман"],["kultur","teatr","kino","film","muzyk","koncert","książk","pisarz","literatur","artyst","wystaw","muze","piosen","aktor","reżyser","poet","festiwal","sztuk","powieś"]],
  ["Nauka i technika",["наук","учён","учен","исслед","технолог","интернет","сайт","приложен","телефон","компьют","искусствен","космос","космич","спутник","цифров","=сеть","блокир","данн","программ","энерги","климат","эколог","vpn"],["nauk","bada","technolog","internet","stron","aplikac","telefon","komput","sztuczn","kosmos","kosmicz","satelit","cyfrow","sieć","sieci","blokad","dane","danych","program","energi","klimat","ekolog"]],
  ["Sport",["спорт","футбол","хоккей","матч","чемпион","олимпи","турнир","игрок","тренер","=гол","сборн","теннис","спортсмен"],["sport","piłk","hokej","mecz","mistrz","olimpi","turniej","zawodni","trener","bramk","reprezent","tenis"]],
  /* 8.47: kolejne tematy – pojawiają się same, gdy są pasujące słowa */
  ["Zdrowie i medycyna",["болезн","болен","бол","лечен","лекарств","вирус","вич","эпидеми","вакцин","здравоохран","пациент","диагноз","операци","инфекц","заболе","смертност","роспотребнадзор","минздрав"],["chorob","chor","lecz","lek","wirus","hiv","epidemi","szczepi","pacjent","diagnoz","operac","infekc","zakaż","śmiertel","zdrow"]],
  ["Klimat i przyroda",["климат","погод","природ","лес","=река","=реки","мор","озер","животн","пожар","наводнен","засух","снег","дожд","мороз","жар","температур","экологи","загрязн"],["klimat","pogod","przyrod","las","rzek","morz","jezior","zwierz","pożar","powódź","powodz","susz","śnieg","deszcz","mróz","upał","temperatur","ekolog","zanieczysz"]],
  ["Media i internet",["сми","журналист","газет","телеканал","телевиден","радио","издани","новост","интервью","соцсет","телеграм","ютуб","блог","цензур","реклам","публикац","репортаж","ссылк"],["media","dziennikar","gazet","telewiz","radio","wydaw","wiadomoś","wywiad","społecznoś","blog","cenzur","reklam","publikac","reportaż","odsyłacz"]],
  ["Transport i podróże",["транспорт","поезд","вокзал","аэропорт","рейс","автобус","метро","машин","дорог","путешеств","турист","виз","билет","пассажир","самолёт","самолет","перелёт","граница"],["transport","pociąg","dworz","lotnisk","lot","autobus","metro","samochód","drog","podróż","turyst","wiz","bilet","pasażer"]],
  ["Edukacja",["образован","школ","учител","учен","студент","университет","экзамен","урок","лекци","преподава","диплом","обучен"],["eduk","szkoł","nauczyc","uczeń","uczni","student","uniwersyt","egzamin","lekcj","wykład","wykładow","dyplom","nauczan"]],
  ["Religia",["церк","религи","бог","вер","священ","патриарх","православ","храм","мечет","ислам","христиан","молитв","монастыр"],["cerk","kości","religi","bóg","boga","wiar","duchown","patriarch","prawosław","świątyni","meczet","islam","chrześcija","modlit","klasztor"]],
  ["Ludzie i rodzina",["семь","мать","отец","сын","доч","брат","сестр","муж","жена","ребён","ребен","дет","родител","друг","человек","люди","бабушк","дедушк","свадьб"],["rodzin","matk","ojc","syn","córk","brat","siostr","mąż","męża","żon","dzieck","dzieci","rodzic","przyjaci","człowiek","ludzi","babci","dziadk","ślub"]],
  ["Czas i liczby",["=год","=года","=лет","месяц","недел","=день","=дня","=дней","=час","=часа","минут","=время","утр","вечер","=ночь","сегодня","вчера","завтра","количеств","процент","тысяч","миллион","миллиард","половин","раз","вдвое","втрое"],["rok","lat","miesiąc","tydzień","tygodni","dzień","dni","godzin","minut","czas","rano","wieczór","noc","dziś","wczoraj","jutro","ilość","liczb","procent","tysiąc","milion","miliard","połow","dwukrotnie","razy"]],
  ["Praca",["работ","сотрудник","начальник","зарплат","професси","должност","увольнен","уволи","карьер","офис","коллег","предприят"],["prac","pracown","szef","zawód","zawod","stanowisk","zwolni","karier","biur","koleg","przedsięb"]],
  ["Miasto i dom",["город","улиц","площад","=дом","=дома","квартир","здани","район","мост","парк","магазин","жиль","строительств","ремонт"],["miast","ulic","plac","dom","mieszkani","budyn","dzielnic","most","park","sklep","budow","remont"]]];
const NCAT_DEF="Inne",NCAT_POS=["Czasowniki","Opisowe","Rzeczowniki","Zaimki","Słowa łączące","Liczebniki","Wyrażenia"];
const NP_PRZ=new Set("вместе сейчас теперь всегда никогда иногда часто редко здесь там тут туда сюда отсюда оттуда где куда откуда когда почему зачем как очень совсем почти снова опять сразу вдруг быстро медленно хорошо плохо далеко близко рядом вместо внутри снаружи наверху внизу впереди сзади вообще особенно действительно именно примерно около вслух вдвоем втроем постоянно обычно".split(" "));
/* zamknięte listy: zaimki, słowa łączące (spójniki, przyimki, partykuły), liczebniki */
const NP_ZAIM=new Set(("я ты он она оно мы вы они себя свой своя своё свои мой моя моё мои твой наш ваш их его её этот эта это эти тот та то те такой такая такое такие какой какая какое какие который которая которое которые кто что чей чья чьё никто ничто ничего некто нечто кто-то что-то кто-нибудь что-нибудь какой-то весь вся всё все сам сама само сами самый каждый любой другой иной некоторый никакой столько сколько").replace(/ё/g,"е").split(" "));
const NP_LACZ=new Set(("и а но или да однако хотя если чтобы потому поэтому поскольку так также тоже ли не ни же бы вот вон уже ещё еще даже только лишь ведь разве неужели причём притом зато либо то-есть например впрочем итак значит кстати конечно наверное возможно видимо в на с со к ко по о об обо от до из у за под над перед при про через без для около после между среди вокруг кроме вместо благодаря согласно несмотря против вдоль").replace(/ё/g,"е").split(" "));
const NP_LICZ=new Set(("ноль один одна одно два две три четыре пять шесть семь восемь девять десять одиннадцать двенадцать двадцать тридцать сорок пятьдесят сто двести триста тысяча миллион первый второй третий четвёртый пятый десятый сотый оба обе двое трое несколько много мало").replace(/ё/g,"е").split(" "));
/* część mowy dla słów bez tematu: z Wikisłownika (pos) albo z końcówki */
function ncatPos(x){const p=String(x.pos||"").toLowerCase(),w=stripAcc(String(x.ru||"")).toLowerCase().replace(/ё/g,"е").trim(),pl=String(x.pl||"").toLowerCase().split(/[;,(|]/)[0].trim();
  if(/\s/.test(w))return "Wyrażenia";
  if(NP_ZAIM.has(w))return "Zaimki";if(NP_LACZ.has(w))return "Słowa łączące";if(NP_LICZ.has(w))return "Liczebniki";if(NP_PRZ.has(w))return "Opisowe";
  if(/zaim/.test(p))return "Zaimki";if(/spój|przyim|part|wykrz/.test(p))return "Słowa łączące";if(/licz/.test(p))return "Liczebniki";
  if(/czas/.test(p))return "Czasowniki";if(/przym|przysł/.test(p))return "Opisowe";if(/rzecz/.test(p))return "Rzeczowniki";
  if(!w.includes(" ")){if(/(ть|ться|ти|чь|чься|тись|ется|ются|ится|ятся|ался|алась|ались|ился|илась|ились|ется)$/.test(w))return "Czasowniki";if(/(ый|ий|ой|ая|яя|ое|ее)$/.test(w))return "Opisowe";if(/^по-|ски$/.test(w))return "Opisowe";}
  if(/ć$|ć się$/.test(pl)&&!/(ость|ние|ение|ство)$/.test(w))return "Czasowniki";
  if(/(ny|ty|wy|ki|ły|i|ny|owy|ski)$/.test(pl)&&/(ый|ий|ой|н|к)$/.test(w))return "Opisowe";
  if(/(o|ie|ej)$/.test(pl)&&/[оеи]$/.test(w)&&!/(ие|ье|ство|ние)$/.test(w))return "Opisowe";
  /* reszta z końcówką rzeczownika albo polskim rzeczownikiem */
  if(/(ость|ние|ение|ство|ция|сия|тель|ник|ка|ок|ец|ина|ия|ье|изм|ист|а|я|ь|й|[бвгджзклмнпрстфхцчшщ])$/.test(w))return "Rzeczowniki";
  return null}
const ncatToks=t=>String(t||"").toLowerCase().replace(/ё/g,"е").replace(/́/g,"").match(/[a-zа-яąćęłńóśźż]+/g)||[];
function ncatAuto(x){const w=stripAcc(String(x.ru||"")).toLowerCase().replace(/ё/g,"е").trim();
  /* zaimki, słowa łączące i liczebniki – zawsze w swojej kategorii, temat zdania ich nie dotyczy */
  if(NP_ZAIM.has(w))return "Zaimki";if(NP_LACZ.has(w))return "Słowa łączące";if(NP_LICZ.has(w))return "Liczebniki";
  const own=NCAT.map(()=>0),ctx=NCAT.map(()=>0),hit=(sc,toks,wt,lists)=>toks.forEach(tk=>lists.forEach((L,ci)=>{if(L.some(st=>st[0]==="="?tk===st.slice(1):tk.startsWith(st.replace(/ё/g,"е"))))sc[ci]+=wt}));
  hit(own,ncatToks(x.ru),3,NCAT.map(c=>c[1]));hit(own,ncatToks(x.pl),3,NCAT.map(c=>c[2]));hit(ctx,ncatToks(x.s),1,NCAT.map(c=>c[1]));hit(ctx,ncatToks(x.at),1,NCAT.map(c=>c[1]));
  /* temat: gdy pasuje samo słowo albo tłumaczenie; samo zdanie i tytuł – tylko przy wyraźnej przewadze (min. 2 trafienia) */
  const sc=own.map((v,i)=>v+ctx[i]),m=Math.max(...sc),i=sc.indexOf(m);
  const pos=ncatPos(x);if(m>0&&own[i]>0)return NCAT[i][0];if(m>=2&&(!pos||pos==="Rzeczowniki"))return NCAT[i][0];
  return pos||NCAT_DEF}
/* wszystkie kategorie: wbudowane, „Codzienne”, potem własne */
function ncatAll(){const own=store.get("ncats",[]),base=[...NCAT.map(c=>c[0]),...NCAT_POS,NCAT_DEF];return [...base,...(Array.isArray(own)?own:[]).filter(n=>n&&!base.includes(n))]}
const NCAT_V=4;/* zmiana zasad = ponowny przydział (bez słów przeniesionych ręcznie) */
function newsDeck(){const a=store.get("newsdeck",[]);if(!Array.isArray(a))return [];const l=a.filter(x=>x&&x.ru),re=store.get("ncat:v",1)<NCAT_V;
  if(re||l.some(x=>!x.k)){l.forEach(x=>{if(!x.k||(re&&!x.km))x.k=ncatAuto(x)});store.set("newsdeck",l);if(re)store.set("ncat:v",NCAT_V)}return l}
/* kategorie w kolejności wyświetlania, tylko niepuste */
const ncatUsed=l=>{const all=ncatAll(),used=[...new Set(l.map(x=>x.k||NCAT_DEF))];return [...all.filter(c=>used.includes(c)),...used.filter(c=>!all.includes(c))]};
/* zmiana kategorii słowa (z możliwością nowej, własnej) */
function ncatMove(i,done){const l=newsDeck(),x=l[i];if(!x)return;const cur=x.k||NCAT_DEF,all=ncatAll();
  const o=sheet(`<h2>Kategoria słowa</h2><p class="pw" lang="ru" style="margin:0 0 10px">${ruH(x.ru)} <small>– ${esc(x.pl||"")}</small></p>
    <div class="ios-list">${all.map(c=>`<button type="button" class="irow" data-k="${esc(c)}"><span class="lb">${esc(c)}</span>${c===cur?icon("check","chk"):""}</button>`).join("")}</div>
    <div class="ncnew"><input id="ncin" class="wpl" type="text" maxlength="30" placeholder="Nowa kategoria, np. Na egzamin" autocomplete="off" aria-label="Nowa kategoria"><button type="button" class="btn primary" id="ncadd">${icon("plus")}<span>Dodaj</span></button></div>
    <p class="note tip">Słowo zostanie w tej kategorii na stałe.</p>`,"Kategoria słowa",true);
  const set=k=>{const L=newsDeck(),y=L[i];if(!y)return;y.k=k;y.km=1;store.set("newsdeck",L);closeLocal();toast(`Przeniesiono do „${k}”`);done&&done()};
  o.addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(b){set(b.dataset.k);return}
    if(e.target.closest("#ncadd")){const v=(o.querySelector("#ncin").value||"").trim().replace(/[\/#]/g," ").replace(/\s+/g," ").trim();if(!v){toast("Wpisz nazwę kategorii","info");return}
      const own=store.get("ncats",[]),L=Array.isArray(own)?own:[];if(!ncatAll().includes(v)){L.push(v);store.set("ncats",L)}set(v)}});
  o.querySelector("#ncin").addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();o.querySelector("#ncadd").click()}})}
const ndCard=x=>({src:"Z newsów",tag:"Z newsów"+(x.t?": "+x.t:""),ru:x.ru,pl:x.pl||"",ex:x.s||"",id:"Z newsów|"+stripAcc(x.ru)});

/* --- Fiszki dnia --- */
function dailyPool(){const all=[];
  TOPICS.forEach(t=>{if(gOf(t)==="Gramatyka")return;let d=[];try{d=deckOf(t)}catch(e){}d.forEach(c=>{if(c.src!=="Zdania"&&c.pl){c.tag=(t.pl||t.ru||"")+(c.tag?" · "+c.tag:"");all.push(c)}})});
  newsDeck().forEach(x=>all.push(ndCard(x)));
  return uniqCards(all)}
function dailySet(){const day=DAY(),pool=dailyPool(),byK=new Map(pool.map(c=>[ckey(c),c]));
  let set=store.get("daily:set",null);
  if(!set||set.day!==day||!Array.isArray(set.keys)){
    let ord=store.get("daily:ord",[]);if(!Array.isArray(ord))ord=[];let pos=+store.get("daily:pos",0)||0;
    /* 8.38: kolejność losowana z ziarnem (dzień) z posortowanej puli – na każdym urządzeniu ta sama */
    const rng=klRng("daily"+day),inOrd=new Set(ord),fresh=klShuf(pool.map(ckey).filter(k=>!inOrd.has(k)).sort(),rng);ord=ord.concat(fresh);
    const keys=[];let guard=0;
    while(keys.length<Math.max(5,+S.dailyN||25)&&guard<2){if(pos>=ord.length){guard++;ord=klShuf(pool.map(ckey).sort(),rng);pos=0;if(!ord.length)break}
      const k=ord[pos++];if(byK.has(k)&&!keys.includes(k))keys.push(k)}
    store.set("daily:ord",ord);store.set("daily:pos",pos);
    set={day,keys,done:[],q:keys.slice(),rounds:0};store.set("daily:set",set)}
  set.cards=set.keys.map(k=>byK.get(k)).filter(Boolean);return set}
/* sesja kart: Umiem → karta zaliczona, Nie umiem → wraca na koniec */
/* --- Newsy dnia: pobieranie --- */
const ND_FEEDS={Meduza:["https://meduza.io/rss/all"],Swoboda:["https://www.svoboda.org/api/z-pqpiev-qpp","https://www.svoboda.org/rss/"]};
const splitParas=html=>{let d;try{d=new DOMParser().parseFromString("<div>"+String(html||"")+"</div>","text/html")}catch(e){return []}
  const ps=[...d.querySelectorAll("p,h2,h3,li,blockquote")].filter(p=>!p.querySelector("p,li")).map(p=>(p.textContent||"").replace(/\s+/g," ").trim());
  return ps.filter(p=>(p.match(TW_RE)||[]).length>=3&&!/^(Читайте|Смотрите|Подписывайтесь|Фото:|Видео:)/.test(p))}
function ndParseFeed(xml,src){let doc;try{doc=new DOMParser().parseFromString(xml,"text/xml")}catch(e){return []}
  return [...doc.querySelectorAll("item")].slice(0,40).map(it=>{const g=t=>{const e=it.getElementsByTagName(t)[0];return e?e.textContent:""};
    const link=(g("link")||g("guid")).trim(),content=g("content:encoded");
    return {id:link,src,link,title:htmlText(g("title")),pd:Date.parse(g("pubDate"))||0,paras:src==="Meduza"?splitParas(content):null,lead:htmlText(g("description"))}})
    .filter(a=>a.link&&a.title&&/^https:\/\//.test(a.link)&&(a.src!=="Swoboda"||/\/a\//.test(a.link))&&(!a.paras||a.paras.join(" ").length>500))}
function ndFetchFeed(src,cb){const urls=ND_FEEDS[src];const tryU=i=>{if(i>=urls.length){cb(null);return}
  xhrGet(urls[i]+(urls[i].includes("?")?"&":"?")+"_="+Date.now(),t=>{const a=t?ndParseFeed(t,src):[];a.length?cb(a):tryU(i+1)})};tryU(0)}
function ndFetchBody(a,cb){if(a.paras&&a.paras.length){cb(a);return}
  xhrGet(a.link,t=>{let ps=[];if(t){try{const d=new DOMParser().parseFromString(t,"text/html"),w=d.querySelector(".wsw");
      if(w)ps=[...w.querySelectorAll("p")].map(p=>(p.textContent||"").replace(/\s+/g," ").trim()).filter(p=>(p.match(TW_RE)||[]).length>=3)}catch(e){}}
    if(ps.join(" ").length>300){a.paras=ps;cb(a)}else cb(null)})}
/* 8.38: newsy i słuchanie z poprzedniego dnia – każde urządzenie dostaje te same artykuły, niezależnie od godziny pobrania.
   Najpierw wczorajsze (od najnowszego), potem starsze; dzisiejsze tylko, gdy nic innego nie ma */
function ndStable(list){const t0=new Date().setHours(0,0,0,0),y0=t0-864e5,by=(a,b)=>b.pd-a.pd||(a.id<b.id?-1:1);
  const yest=list.filter(a=>a.pd>=y0&&a.pd<t0).sort(by),older=list.filter(a=>a.pd<y0).sort(by),today=list.filter(a=>a.pd>=t0).sort(by);
  return [...yest,...older,...today]}
function ndToday(){const t=store.get("nd:today",null);return t&&t.day===DAY()&&Array.isArray(t.list)?t:null}
function ndArchive(){const a=store.get("nd:arch",[]);return Array.isArray(a)?a:[]}
const ndSrcs=()=>{const l=Object.keys(ND_FEEDS).filter(k=>S["src"+k]!==false);return l.length?l:Object.keys(ND_FEEDS)};
const ndN=()=>Math.max(1,Math.min(6,+S.newsN||3));
function ndFetchNet(force,done,tok,keep){keep=keep||[];
  const seen=new Set(ndArchive().map(a=>a.id)),cur=ndToday();if(force&&cur)cur.list.forEach(a=>seen.delete(a.id));keep.forEach(a=>seen.add(a.id));
  const srcs=ndSrcs(),got={};let left=srcs.length,okAny=false;const N=Math.max(1,ndN()-keep.length);
  srcs.forEach(src=>ndFetchFeed(src,list=>{if(list)okAny=true;got[src]=ndStable((list||[]).filter(a=>!seen.has(a.id)));if(!--left)pick()}));
  function pick(){const ord=srcs.slice();if(DAY()%2)ord.reverse();const queue=[];
    for(let i=0;i<N*3;i++)ord.forEach(s=>{const a=(got[s]||[])[i];if(a)queue.push(a)});
    if(!queue.length){done&&done(okAny?"none":null);return}
    const out=[];let i=0;
    const next=()=>{if(out.length>=N||i>=queue.length){fin();return}ndFetchBody(queue[i++],a=>{if(a&&!out.includes(a))out.push(a);next()})};
    const fin=()=>{if(tok&&tok.dead)return;if(!out.length){done&&done(null);return}
      out.sort((x,y)=>y.pd-x.pd);const list=[...keep,...out.map(a=>({id:a.id,src:a.src,link:a.link,title:a.title,pd:a.pd,paras:a.paras.slice(0,80)}))];
      store.set("nd:today",{day:DAY(),list,t:Date.now()});
      const arch=ndArchive().filter(x=>!list.some(y=>y.id===x.id));arch.unshift(...list);store.set("nd:arch",arch.slice(0,12));done&&done("new")};
    next()}}


/* --- 7.6: zapas na offline. Telefon sam pobiera artykuły, gdy ma internet, i trzyma je w IndexedDB
   (osobno od postępu). Teksty newsów nie są częścią aplikacji – są tylko w pamięci tego urządzenia. --- */
const isOnline=()=>navigator.onLine!==false;
let POOL_IDB=null;
function poolOpen(cb){if(POOL_IDB){cb(POOL_IDB);return}
  try{const r=indexedDB.open("slovo",2);r.onupgradeneeded=()=>{const db=r.result;if(!db.objectStoreNames.contains("pool"))db.createObjectStore("pool",{keyPath:"id"});if(!db.objectStoreNames.contains("hist"))db.createObjectStore("hist",{keyPath:"day"})};
    r.onsuccess=()=>{POOL_IDB=r.result;cb(POOL_IDB)};r.onerror=()=>cb(null);r.onblocked=()=>cb(null)}catch(e){cb(null)}}
function poolAll(cb){poolOpen(db=>{if(!db){cb(store.get("pool:ls",[]));return}
  try{const q=db.transaction("pool").objectStore("pool").getAll();q.onsuccess=()=>cb(q.result||[]);q.onerror=()=>cb([])}catch(e){cb([])}})}
function poolTx(fn,cb){poolOpen(db=>{if(!db){fn(null);cb&&cb();return}
  try{const tx=db.transaction("pool","readwrite");fn(tx.objectStore("pool"));tx.oncomplete=()=>cb&&cb();tx.onerror=tx.onabort=()=>cb&&cb()}catch(e){cb&&cb()}})}
function poolPut(items,cb){poolTx(os=>{if(os)items.forEach(x=>os.put(x));else{const a=store.get("pool:ls",[]).filter(x=>!items.some(y=>y.id===x.id));store.set("pool:ls",a.concat(items).slice(-40))}},cb)}
function poolDel(ids,cb){if(!ids.length){cb&&cb();return}poolTx(os=>{if(os)ids.forEach(id=>os.delete(id));else store.set("pool:ls",store.get("pool:ls",[]).filter(x=>!ids.includes(x.id)))},cb)}
const poolDays=()=>[7,14,30].includes(+S.offDays)?+S.offDays:7;
const poolPerDay=()=>ndN()*2;/* newsy + słuchanie */
function poolInfo(cb){poolAll(a=>{const days=Math.floor(a.length/poolPerDay());
  cb({n:a.length,days,until:days?new Date(Date.now()+days*864e5).toLocaleDateString("pl-PL",{day:"numeric",month:"long"}):"",kb:Math.round(JSON.stringify(a).length*2/1024)})})}
function poolText(i){return i.n?`Zapas offline: ${i.n} ${plural(i.n,"artykuł","artykuły","artykułów")}${i.days?` · wystarczy do ${i.until}`:" · na mniej niż dzień"}`:"Zapas offline jest pusty. Uzupełni się, gdy telefon połączy się z internetem."}
let POOL_BUSY=false;
/* rotK > 0: dobierz dodatkowo tyle świeżych i usuń tyle samo najstarszych (wymiana zapasu przy starcie) */
function poolFill(force,rotK,cb){rotK=rotK||0;const end=ok=>{cb&&cb(ok)};if(POOL_BUSY||!isOnline()){end(false);return}const last=+store.get("pool:t",0)||0;if(!force&&Date.now()-last<30*60e3){end(false);return}
  POOL_BUSY=true;store.set("pool:t",Date.now());const stop=setTimeout(()=>{POOL_BUSY=false},120e3);
  poolAll(have=>{const old=have.filter(x=>Date.now()-(x.got||0)>45*864e5),keep=have.filter(x=>!old.includes(x));poolDel(old.map(x=>x.id));
    const target=poolDays()*poolPerDay(),rot=Math.min(rotK,keep.length),need=target-keep.length+rot;if(need<=0){POOL_BUSY=false;clearTimeout(stop);end(true);return}
    const used=new Set([...keep.map(x=>x.id),...ndArchive().map(a=>a.id),...(store.get("sl:seen",[])||[]),...(store.get("pool:used",[])||[])]);
    const t=ndToday();if(t)t.list.forEach(a=>used.add(a.id));
    const srcs=ndSrcs(),got=[];let left=srcs.length;
    srcs.forEach(src=>ndFetchFeed(src,list=>{(list||[]).forEach(a=>{if(!used.has(a.id)){used.add(a.id);got.push(a)}});if(!--left)fin()}));
    function fin(){const ready=got.filter(a=>a.paras&&a.paras.length),rest=got.filter(a=>!(a.paras&&a.paras.length)).slice(0,4+rot);let k=0;
      const save=()=>{const now=Date.now(),items=ready.sort((x,y)=>y.pd-x.pd).slice(0,need).map(a=>({id:a.id,src:a.src,link:a.link,title:a.title,pd:a.pd,paras:a.paras.slice(0,80),got:now}));
        /* wymiana: usuń najstarsze dopiero, gdy są świeże na ich miejsce */
        const over=Math.max(0,keep.length+items.length-target),drop=keep.slice().sort((x,y)=>(x.got-y.got)||(x.pd-y.pd)).slice(0,Math.min(rot,over)).map(x=>x.id);
        poolDel(drop,()=>poolPut(items,()=>{POOL_BUSY=false;clearTimeout(stop);end(items.length>0)}))};
      const next=()=>{if(k>=rest.length){save();return}ndFetchBody(Object.assign({},rest[k++]),r=>{if(r)ready.push(r);next()})};next()}})}
/* najstarsze pobrane artykuły z zapasu (zużyte znikają z zapasu, zostają w „Wcześniejsze”) */
function poolTake(n,cb){poolAll(a=>{const pick=a.sort((x,y)=>(x.got-y.got)||(x.pd-y.pd)).slice(0,n);
  poolDel(pick.map(x=>x.id),()=>{store.set("pool:used",[...pick.map(x=>x.id),...(store.get("pool:used",[])||[])].slice(0,400));cb(pick)})})}
function ndFromPool(cb){poolTake(ndN(),pick=>{if(!pick.length){cb(false);return}
  const list=pick.map(a=>({id:a.id,src:a.src,link:a.link,title:a.title,pd:a.pd,paras:a.paras,mem:a.got}));
  store.set("nd:today",{day:DAY(),list,t:Date.now(),mem:true});
  const arch=ndArchive().filter(x=>!list.some(y=>y.id===x.id));arch.unshift(...list);store.set("nd:arch",arch.slice(0,12));cb(true)})}
function slFromPool(cb){poolTake(ndN()*2,pick=>{const out=[];
  pick.forEach(a=>{if(out.length>=ndN())return;const t=slText(a.paras||[]);if(t)out.push({id:a.id,src:a.src,link:a.link,title:a.title,pd:a.pd,text:t,mem:a.got,full:1})});
  if(!out.length){cb(false);return}
  store.set("sl:today",{day:DAY(),list:out,t:Date.now(),mem:true});
  store.set("sl:seen",[...out.map(a=>a.id),...(store.get("sl:seen",[])||[])].slice(0,150));cb(true)})}
/* pobieranie dnia: najpierw internet (maks. ~9 s), potem zapas */
function ndRefresh(force,done,allowPool){if(allowPool===undefined)allowPool=offOk();
  if(!force&&ndToday()){done&&done("cached");return}
  const tok={};let over=false;
  const fin=r=>{if(over)return;over=true;tok.dead=r!=="new";clearTimeout(tm);
    if(r==="new"){setTimeout(()=>poolFill(true),1500);done&&done(r);return}
    if(ndToday()){done&&done(r);return}
    if(!allowPool){done&&done(null);return}
    ndFromPool(ok=>done&&done(ok?"mem":r))};
  const tm=setTimeout(()=>fin(null),isOnline()?9000:0);
  if(isOnline())ndFetchNet(force,fin,tok)}
function slRefresh(done0,allowPool){if(allowPool===undefined)allowPool=offOk();const done=r=>{if(r)setTimeout(()=>slPreload(),300);done0&&done0(r)};
  if(slToday()){done&&done("cached");return}
  const tok={};let over=false;
  const fin=r=>{if(over)return;over=true;tok.dead=r!=="new";clearTimeout(tm);
    if(r==="new"){done&&done(r);return}
    if(slToday()){done&&done(r);return}
    if(!allowPool){done&&done(null);return}
    slFromPool(ok=>done&&done(ok?"mem":r))};
  const tm=setTimeout(()=>fin(null),isOnline()?15000:0);
  if(isOnline())slFetchNet(fin,tok)}
const memChip=a=>a&&a.mem?`<span class="memchip">Z pamięci · ${new Date(a.mem).toLocaleDateString("pl-PL",{day:"numeric",month:"short"})}</span>`:"";
const offBanner=what=>`<div class="offban">${icon("cloudoff")}<span><b>${isOnline()?"Brak połączenia z serwerem.":"Jesteś offline."}</b> ${what} pochodzą z zapasu w pamięci telefonu.</span></div>`;
addEventListener("online",()=>poolFill(true));
setTimeout(()=>poolFill(false),5000);
/* naturalny głos: silnik ładuje się w tle, żeby pierwsze 🔊 nie czekało */
try{if(lkOn()&&LK().init)LK().init()}catch(e){}
setTimeout(()=>{if(lkOn())LK().warm(S.pvoice).then(ok=>{if(ok){slPreload();lkPrepStart()}})},1500);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(()=>poolFill(false),3000)});

/* --- Słuchanie dnia (5.18): 3 krótkie newsy dziennie, lektor czyta całość, Ty zapisujesz notatkę --- */
function stopSpeak(){SYS_TOK++;if(LK_AU){LK_AU.pause();LK_AU=null}try{if(LK())LK().stop()}catch(e){}try{if(window.AndroidApp)AndroidApp.stop();else if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}}
const SL_SKIP=/^(Читайте|Смотрите|Подписывайтесь|Фото:|Видео:|Обновлено|Материал дополн)/;
/* 8.58: cały news (najwyżej ~8000 znaków); krótszy tylko po włączeniu „Krótsze newsy” */
const slText=paras=>S.slCut?slShort(paras,260,650):slShort(paras,8000,8000);
function slShort(paras,min,max){const out=[];let len=0;
  for(const p of paras){if(SL_SKIP.test(p))continue;for(const s of p.split(/(?<=[.!?…])\s+(?=[«„"А-ЯЁ0-9—–-])/)){if(len>=min)break;if(len+s.length>max&&len)break;out.push(s);len+=s.length+1}if(len>=min)break}
  const t=out.join(" ").trim();return t.length>=120&&(t.match(TW_RE)||[]).length>=15?t:""}
/* 8.60: news zapisany wcześniej w skrócie – dociągnij całą treść (Meduza z kanału RSS, Swoboda ze strony artykułu) */
function slUpgrade(a,cb){if(a.full||S.slCut||!isOnline()){cb(false);return}
  const fin=paras=>{const t=slToday();if(!t){cb(false);return}const x=t.list.find(y=>y.id===a.id);if(!x){cb(false);return}x.full=1;
    const tx=paras?slText(paras):"",grow=tx.length>(x.text||"").length+40;if(grow)x.text=tx;store.set("sl:today",t);cb(grow)};
  if(a.src==="Meduza")ndFetchFeed("Meduza",list=>{const f=(list||[]).find(y=>y.id===a.id);fin(f&&f.paras)});
  else ndFetchBody({link:a.link,src:a.src},r=>fin(r&&r.paras))}
/* 8.62: przy starcie aplikacji – wszystkie skrócone newsy dnia uzupełnione od razu (nie dopiero po stuknięciu) */
function slUpgradeAll(cb){const t=slToday(),L=t&&!S.slCut&&isOnline()?t.list.filter(a=>!a.full):[];let i=0,over=false;
  const end=()=>{if(over)return;over=true;clearTimeout(tm);if(L.length)slPreload();cb&&cb()},tm=setTimeout(end,15000);
  const next=()=>{if(over)return;if(i>=L.length){end();return}const a=L[i++];SL_UP.add(a.id);slUpgrade(a,next)};next()}
function slToday(){const t=store.get("sl:today",null);return t&&t.day===DAY()&&Array.isArray(t.list)?t:null}
function slNotes(){const n=store.get("sl:notes",{});return n&&typeof n==="object"?n:{}}
function slSaveNote(id,patch){const n=slNotes();n[id]=Object.assign({},n[id]||{},patch,{t:Date.now()});
  const ks=Object.keys(n).sort((a,b)=>(n[b].t||0)-(n[a].t||0));ks.slice(60).forEach(k=>delete n[k]);store.set("sl:notes",n)}
function slFetchNet(done,tok,keep){keep=keep||[];
  const used=new Set([...(store.get("sl:seen",[])||[]),...ndArchive().map(a=>a.id),...keep.map(a=>a.id)]),got={},srcs=ndSrcs();let left=srcs.length,okAny=false;const NS=Math.max(1,ndN()-keep.length);
  srcs.forEach(src=>ndFetchFeed(src,list=>{if(list)okAny=true;
    got[src]=ndStable((list||[]).filter(a=>!used.has(a.id)&&(a.src!=="Meduza"||/\/news\//.test(a.link))));if(!--left)pick()}));
  function pick(){const ord=srcs.slice();if(DAY()%2)ord.reverse();const order=[];
    for(let i=0;i<40;i++)ord.forEach(s=>{const a=(got[s]||[])[i];if(a)order.push(a)});
    const out=[];let i=0;
    const next=()=>{if(out.length>=NS||i>=order.length||i>=14+NS*3){fin();return}const a=order[i++];
      const use=paras=>{const t=slText(paras);if(t&&!out.some(o=>o.text.slice(0,80)===t.slice(0,80)))out.push({id:a.id,src:a.src,link:a.link,title:a.title,pd:a.pd,text:t,full:1});next()};
      if(a.paras&&a.paras.length)use(a.paras);
      else ndFetchBody(Object.assign({},a),r=>r?use(r.paras):a.lead&&a.lead.length>=200?use([a.lead]):next())};
    const fin=()=>{if(tok&&tok.dead)return;if(!out.length){done&&done(okAny?"none":null);return}
      store.set("sl:today",{day:DAY(),list:[...keep,...out],t:Date.now()});
      store.set("sl:seen",[...out.map(a=>a.id),...(store.get("sl:seen",[])||[])].slice(0,150));done&&done("new")};
    next()}}
function dySluch(el){const t=slToday(),notes=slNotes();el.onclick=null;
  const list=t?t.list:[];
  el.innerHTML=`<p class="note">• Lektor czyta cały news, możesz go słuchać wiele razy. • Zapisz po rosyjsku, co zrozumiałeś, i porównaj z oryginałem. • 💾 na górze zapisuje w Moich plikach.</p>
    ${t&&t.mem?offBanner("Wiadomości do słuchania"):""}
    <div class="dkstat"><span id="slst">${t?`${list.filter(a=>notes[a.id]&&notes[a.id].r).length} z ${list.length} zrobionych`:"Pobieram…"}</span></div>
    <div class="dyarts">${list.map((a,k)=>{const n=notes[a.id];return `<button type="button" class="dyart" data-s="${k}"><span class="s">News ${k+1} · ${esc(a.src)} · ok. ${Math.max(20,Math.round(String(a.text||"").length/13/10)*10)} s${memChip(a)}</span><b>${n&&n.r?`<span lang="ru">${esc(a.title)}</span>`:n&&n.note?"Dokończ notatkę":"Posłuchaj i zapisz"}</b><span class="slst ${n&&n.r?"done":n&&n.note?"half":""}">${n&&n.r?icon("check"):icon("play")}</span></button>`}).join("")}</div>`;
  if(t){el.insertAdjacentHTML("beforeend",`<div id="sfbox">${nfRow(DAY(),"sfd")}</div>`);nfdTranslate(DAY(),()=>{const b=$("#sfbox");if(b&&DY.sub==="sluch")b.innerHTML=nfRow(DAY(),"sfd")},"sfd")}
  el.onclick=e=>{const sf=e.target.closest("[data-sf]");if(sf){PENDING_TAB="fiszki";location.hash="sf-"+sf.dataset.sf;return}const b=e.target.closest("[data-s]");if(b)location.hash="nadzis/s"+b.dataset.s};
  if(!t)slRefresh(r=>{if(VIEW!=="daily"||DY.sub!=="sluch")return;
    if(r===null){const s=$("#slst");if(s)s.textContent=isOnline()?"Nie udało się pobrać":"Brak internetu";
      if(offOk()){toast("Zapas w pamięci jest pusty. Wiadomości pojawią się, gdy telefon połączy się z siecią.","alert");return}
      offlineAsk("sl",()=>slRefresh(rr=>{if(VIEW==="daily"&&DY.sub==="sluch"){if(rr==="mem")dySluch(el);else toast("Zapas w pamięci jest pusty. Wiadomości pojawią się, gdy telefon połączy się z siecią.","alert")}},true),()=>dySluch(el));return}
    if(r==="none"){const s=$("#slst");if(s)s.textContent="Brak nowych wiadomości. Spróbuj później";return}
    dySluch(el)});
  else if(t.mem&&isOnline())freshen(ch=>{if(ch&&VIEW==="daily"&&DY.sub==="sluch")dySluch(el)})}
let SLPCUR=null;const SL_UP=new Set();
/* jedno zdanie lektorem i wywołanie done po zakończeniu (Android: sprawdzanie isSpeaking, przeglądarka: onend) */
function sayRaw(text,done){stopAudio();text=stripAcc(String(text));if(lkOn()){lkSay(text,done,()=>sayRawSys(text,done));return}sayRawSys(text,done)}
/* 8.61: cały tekst jednym ciągiem od zdania „from”; onIdx(i) – które zdanie teraz czyta.
   Naturalny głos: nagrania przygotowane przy starcie (slPreload), fragmenty jeden za drugim bez przerw.
   Głos telefonu: duże bloki zdań (Android do 3000 znaków), bieżące zdanie liczone z czasu */
let SYS_TOK=0;
function sayLong(sents,from,onIdx,done){stopAudio();const ps=sents.slice(from).map(x=>stripAcc(String(x)));
  if(lkOn()){LK().say("",{voice:S.pvoice,ls:lkLs(),fast:S.lkLong!=="whole",parts:ps,onPart:k=>onIdx(from+k)},done,e=>{if(e&&e.message==="stop")return;LK_FAIL=true;toast("Naturalny głos nie działa na tym urządzeniu. Czyta syntezator telefonu","alert");sysLong(sents,from,onIdx,done)});return}
  sysLong(sents,from,onIdx,done)}
function sysLong(sents,from,onIdx,done){const tok=++SYS_TOK,max=window.AndroidApp?3000:900,cps=14*(TTS_RATE[S.ttsRate]||.9)/.9;let i=from;
  const step=()=>{if(tok!==SYS_TOK)return;if(i>=sents.length){done();return}const b0=i,ends=[];let txt="";
    while(i<sents.length&&(!txt||txt.length+sents[i].length<max)){txt+=(txt?" ":"")+stripAcc(String(sents[i]));ends.push(txt.length);i++}
    onIdx(b0);const t0=Date.now(),iv=setInterval(()=>{if(tok!==SYS_TOK){clearInterval(iv);return}const c=(Date.now()-t0)/1000*cps;let j=0;while(j<ends.length-1&&ends[j]<c)j++;onIdx(b0+j)},400);
    sayRawSys(txt,()=>{clearInterval(iv);step()})};step()}
/* nagrania newsów dnia przygotowane zawczasu (najpierw otwarty, potem niezrobione) */
const slSents=t=>String(t||"").split(/(?<=[.!?…])\s+/).filter(Boolean);
function slPreload(first){try{if(!lkOn())return;const t=slToday();if(!t)return;const n=slNotes();let L=t.list.filter(a=>!(n[a.id]&&n[a.id].r));
  const a=first!=null&&t.list[first];if(a)L=[a,...L.filter(x=>x!==a)];if(!L.length)return;
  LK().preload(L.map(x=>slSents(x.text).map(stripAcc)),{voice:S.pvoice,ls:lkLs()})}catch(e){}}
function sayRawSys(text,done){const rate=TTS_RATE[S.ttsRate]||.9;
  try{const A=window.AndroidApp;
    if(A){if(A.ttsStatus()!==1){speak(text);return}A.speak(text,rate);const t0=Date.now(),est=Math.max(1200,text.length*75/rate);
      const poll=()=>{let sp=true;try{sp=A.isSpeaking?A.isSpeaking():Date.now()-t0<est}catch(e){sp=Date.now()-t0<est}
        if(sp||Date.now()-t0<350)setTimeout(poll,90);else done()};setTimeout(poll,250);return}
    if(window.speechSynthesis){const ss=speechSynthesis,v=ruVoice(ss);ss.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="ru-RU";if(v)u.voice=v;u.rate=rate;
      let fired=false;u.onend=u.onerror=()=>{if(!fired){fired=true;done()}};ss.speak(u);return}}catch(e){}
  speak(text)}
/* 8.55: notatka rysikiem – tusz dzisiejszych newsów (sl:ink, bez synchronizacji) trafia do historii dnia; rozpoznawanie pisma */
const slInks=()=>{const o=store.get("sl:ink",{});return o&&typeof o==="object"?o:{}};
function slInkSet(id,pages){const o=slInks(),ids=new Set(((slToday()||{}).list||[]).map(x=>x.id));Object.keys(o).forEach(k=>{if(!ids.has(k)&&k!==id)delete o[k]});
  if(pages.some(p=>p.st&&p.st.length))o[id]=pages;else delete o[id];try{store.set("sl:ink",o)}catch(e){toast("Brak miejsca na zapis kartki","alert")}try{histSave()}catch(e){}}
const slAiHTML=t=>`<div class="aibox"><b class="aih">${icon("spark")} Ocena AI</b><span>${aiHTML(t)}</span></div>`;
function slPenHTML(a,n){const ink=slInks()[a.id],th=ink?pismo().inkImages(ink.slice(0,1),700)[0]:"",rd=!!(n.note&&(n.by==="ai"||n.by==="g"));
  return `${th?`<button type="button" class="slthumb" id="slkart" aria-label="Wróć do kartki"><img src="${th}" alt="Twoja kartka"></button>`:`<button type="button" class="slpaper" id="slkart"><span class="slpt">Notatka z odsłuchu</span><span class="slpg">${icon("pen")}<span>Pisz na kartce</span></span></button>`}
    ${ink||n.note?`<div class="acts slpacts"><button type="button" class="btn" id="slclr" aria-label="Wyczyść kartkę i tekst">${icon("trash")}<span>Wyczyść</span></button>${ink?`<button type="button" class="btn primary" id="slocr">${icon(rd?"reset":"text")}<span>${rd?"Odczytaj ponownie":"Rozpoznaj pismo"}</span></button>`:""}</div>`:""}
    <p class="note slocrst" id="slocrst"${n.note?"":" hidden"}>${n.note?(n.by==="ai"?"Odczytała AI":n.by==="g"?"Odczytane z ruchów rysika":"Twoja notatka")+" – popraw, jeśli coś się nie zgadza.":""}</p>
    <textarea id="slnote" class="slnote" rows="6" lang="ru" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Tu pojawi się odczytany tekst…"${n.note?"":" hidden"}>${esc(n.note||"")}</textarea>`}
/* pismo: najpierw AI (obraz kartki), potem rozpoznawanie pisma Google (ruchy rysika, linia po linii) */
const HW_URL="https://inputtools.google.com/request?ime=handwriting&app=mobilesearch&cs=1&oe=UTF-8";
function hwGoogle(lines){return new Promise(res=>{if(!lines.length||!isOnline()){res(null);return}
  try{const x=new XMLHttpRequest();x.open("POST",HW_URL,true);x.setRequestHeader("Content-Type","application/json");x.timeout=30000;
    x.onload=()=>{try{const j=JSON.parse(x.responseText);if(j[0]!=="SUCCESS"||!Array.isArray(j[1])){res(null);return}const t=j[1].map(r=>r&&r[1]&&r[1][0]||"").filter(Boolean).join("\n").trim();res(t||null)}catch(e){res(null)}};
    x.onerror=x.ontimeout=()=>res(null);
    x.send(JSON.stringify({options:"enable_pre_space",requests:lines.map(l=>({writing_guide:{writing_area_width:l.w,writing_area_height:l.h},ink:l.ink,language:"ru"}))}))}catch(e){res(null)}})}
async function hwAI(pages){const imgs=pismo().inkImages(pages);if(!imgs.length)return null;
  const t=await aiAsk([{role:"system",content:"Odczytujesz odręczne pismo po rosyjsku (cyrylica, także pisana kursywą)."},{role:"user",content:[{type:"text",text:"Przepisz dokładnie tekst z obrazka – słowo w słowo, razem z błędami, bez poprawiania i bez komentarzy. Zachowaj podział na linijki. Słowo, którego nie da się odczytać, zapisz jako [?]."},...imgs.map(u=>({type:"image_url",image_url:{url:u}}))]}],{temp:0,max:1500,timeout:90000});
  return t.replace(/^```[a-z]*\n?|\n?```$/g,"").trim()||null}
async function slRecognize(pages){if(aiOn()){try{const t=await hwAI(pages);if(t)return {t,by:"ai"}}catch(e){}}
  const t=await hwGoogle(pismo().inkLines(pages));return t?{t,by:"g"}:null}
const SL_R=[["4","Wszystko"],["3","Większość"],["2","Połowę"],["1","Mało"]];
function dySluchOne(el,k){const t=slToday(),a=t&&t.list[k];el.onclick=null;
  if(!a){el.innerHTML=`<p class="note msg">Nie ma tej wiadomości. Wróć do listy.</p>`;return}
  if(!a.full&&!S.slCut&&isOnline()&&!SL_UP.has(a.id)){SL_UP.add(a.id);el.innerHTML=`<p class="note msg">Pobieram cały news…</p>`;let over=false;
    const go=()=>{if(over)return;over=true;if(location.hash==="#nadzis/s"+k&&VIEW==="daily")dySluchOne(el,k)};slUpgrade(a,go);setTimeout(go,10000);return}
  const slLbl=`Słuchanie · News ${k+1} · ${a.src}`;
  const n=slNotes()[a.id]||{},pen=S.slMode==="pen",kbd=!pen&&S.slMode!=="paper",cmp=kbd||pen;let shown=!!n.r,open=shown;setTimeout(()=>saveBtn(a,"sl"),0);
  const sn=slNotes();
  el.innerHTML=`<div class="slwrap"><div class="slhead"><p class="s">News ${k+1} z ${t.list.length} · ${esc(a.src)}</p>${t.list.length>1?`<div class="slpips" role="group" aria-label="Newsy">${t.list.map((x,i)=>`<button type="button" class="slpip${i===k?" on":(sn[x.id]||{}).r?" done":""}" data-sli="${i}" aria-label="News ${i+1}"${i===k?' aria-current="true"':""}><i></i></button>`).join("")}</div>`:""}</div>
    <div class="slcard"><div class="slplay2"><button type="button" class="slside" id="sls"><i>${icon("reset")}</i><span>Od początku</span></button>
      <button type="button" class="slbig" id="slp" aria-label="Odsłuchaj" style="--p:0"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" class="bg"/><circle cx="50" cy="50" r="46" class="fg" pathLength="100"/></svg><span class="ico">${icon("play")}</span></button>
      <button type="button" class="slside" id="slk"><i>${icon("sheet")}</i><span>Kartka</span></button></div></div>
    ${kbd?`<textarea id="slnote" class="slnote" rows="8" lang="ru" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Twoja notatka po rosyjsku…">${esc(n.note||"")}</textarea>
      <p class="note slhint">Rysikiem: w klawiaturze włącz pismo ręczne i język rosyjski (Gboard: ikona pióra, klawiatura Samsunga: ikona pisma odręcznego).</p>`
      :pen?`<div class="slpen" id="slpen">${slPenHTML(a,n)}</div>`
      :`<p class="note tip">Zapisz notatkę rysikiem w swoich notatkach albo na kartce. Gdy skończysz, stuknij „Pokaż tekst newsa” i porównaj.</p>`}
    <div class="acts slacts"><button type="button" class="btn" id="slshow" aria-pressed="${open}">${icon("text")}<span>${open?"Ukryj tekst newsa":"Pokaż tekst newsa"}</span></button></div>
    <div id="slorig"${open?"":" hidden"}></div></div>`;
  const box=$("#slorig");
  const showOrig=()=>{shown=true;const nn=slNotes()[a.id]||{},note=cmp?(($("#slnote")||{}).value||nn.note||""):"";
    const nt=(note.match(TW_RE)||[]).map(lowE),hitW=w=>{const x=lowE(w);if(x.length<4)return false;const p=x.slice(0,Math.max(4,Math.min(6,x.length-2)));return nt.some(y=>y.startsWith(p))};
    let all=0,hit=0;const mark=s=>esc(s).replace(TW_RE,w=>{const imp=w.length>=5;if(imp)all++;const h=cmp&&imp&&hitW(w);if(h)hit++;return `<span class="tw${h?" hit":""}">${esc(w)}</span>`});
    const sents=a.text.split(/(?<=[.!?…])\s+(?=[«„"А-ЯЁ0-9—–-])/);
    const body=sents.map(s=>`<span class="sn">${mark(s)}</span>`).join(" ");
    box.innerHTML=`<div class="slorig"><h3 lang="ru" class="dyt">${tokHTML(a.title)}</h3><p class="ru dybody" lang="ru">${body}</p>
      ${cmp&&note.trim()?`<p class="slhit">${icon("check")}<span>W notatce masz ${hit} z ${all} dłuższych słów z oryginału (podkreślone na zielono).</span></p>`:""}
      ${cmp&&note.trim()&&aiOn()?`<div class="acts"><button type="button" class="btn small" id="slai">${icon("spark")}<span>${nn.ai?"Oceń jeszcze raz (AI)":"Ocena AI"}</span></button></div>`:""}<div id="slaibox">${cmp&&nn.ai?slAiHTML(nn.ai):""}</div>
      <div class="nwlinks"><button type="button" class="btn small" id="sltr" aria-pressed="false"${isOnline()||trCached(a.text.split(/(?<=[.!?…])\s+/)[0].slice(0,480))?"":" disabled"}>Tłumaczenie (maszynowe)</button><button type="button" class="btn small" data-ext="${esc(a.link)}"${isOnline()?"":" disabled"}>Cały artykuł</button></div>
      <div id="sltrpl" class="nwsent" hidden></div>
      <h3 class="dyh">Ile zrozumiałeś?</h3><div class="seg full" id="slr">${SL_R.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${n.r===v}">${l}</button>`).join("")}</div>
      <p class="note tip">Stuknij słowo: tłumaczenie, „Do fiszek” (talia „Z newsów”) i ☆ – Fiszki ze słuchania dnia.</p></div>`;applyMarks(box,a.id);tipize(box)};
  const setOpen=v=>{open=v;box.hidden=!v;const b=$("#slshow");b.setAttribute("aria-pressed",v);b.querySelector("span").textContent=v?"Ukryj tekst newsa":"Pokaż tekst newsa"};
  /* odtwarzacz (8.61: czyta jednym ciągiem): 1× – start, 2× – pauza (wznawia od bieżącego zdania), 3× szybko – stop i od początku */
  const SLP={i:0,on:false,taps:[],tok:0,sents:a.text.split(/(?<=[.!?…])\s+/).filter(Boolean)};SLPCUR=SLP;
  /* postęp liczony ze znaków: początek bieżącego zdania + czas od jego początku × tempo (tempo dopasowuje się do lektora) */
  const cum=[0];SLP.sents.forEach(s=>cum.push(cum[cum.length-1]+s.length+1));const tot=cum[cum.length-1]||1;let cps=14*(TTS_RATE[S.ttsRate]||.9)/.9,si=-1,st0=0,piv=0;
  const setP=v=>{const bt=$("#slp");if(bt)bt.style.setProperty("--p",Math.max(0,Math.min(100,v)).toFixed(1))};
  const tick=()=>{if(!SLP.on||si<0)return;const c=Math.min(cum[si]+(Date.now()-st0)/1000*cps,cum[si+1]-1);setP(c/tot*100)};
  const onSent=i=>{const now=Date.now();if(si>=0&&i>si&&now-st0>400){const m=(cum[i]-cum[si])/((now-st0)/1000);if(m>3&&m<60)cps=cps*.6+m*.4}si=i;st0=now;tick()};
  const runP=on=>{clearInterval(piv);if(on)piv=setInterval(()=>{if(!$("#slp")){clearInterval(piv);return}tick()},200)};
  slPreload(k);
  const lbl=()=>{const bt=$("#slp");if(!bt)return;bt.querySelector(".ico").innerHTML=icon(SLP.on?"pause":"play");bt.setAttribute("aria-label",SLP.on?"Pauza":SLP.started?"Wznów":"Odsłuchaj");bt.classList.toggle("on",SLP.on);bt.classList.toggle("started",!!SLP.started);
    if(!SLP.started)setP(0)};
  const fin=()=>{runP(false);setP(100);SLP.on=false;SLP.i=0;si=-1;lbl();setTimeout(()=>{if(!SLP.on){SLP.started=false;lbl()}},900)};
  const slpPlay=()=>{SLP.on=true;SLP.started=true;const tok=++SLP.tok;si=-1;lbl();runP(true);
    sayLong(SLP.sents,SLP.i,i=>{if(tok!==SLP.tok)return;if(!$("#slp")){SLP.on=false;SLP.tok++;runP(false);stopSpeak();return}SLP.i=i;onSent(i);lbl()},()=>{if(tok===SLP.tok&&SLP.on)fin()})},slpPause=()=>{SLP.on=false;SLP.tok++;runP(false);stopSpeak();lbl();if(si>=0)setP(cum[si]/tot*100)},slpReset=()=>{SLP.on=false;SLP.started=false;SLP.tok++;SLP.i=0;si=-1;runP(false);stopSpeak();lbl()};
  if(shown)showOrig();
  const bindNote=()=>{const ta=$("#slnote");if(cmp&&ta)ta.addEventListener("input",e=>slSaveNote(a.id,{note:e.target.value,ed:1}))};bindNote();
  const rePen=()=>{const p=$("#slpen");if(p){p.innerHTML=slPenHTML(a,slNotes()[a.id]||{});bindNote()}if(shown)showOrig()};
  const slOcr=b=>{const ink=slInks()[a.id];if(!ink)return;const st=$("#slocrst"),ta=$("#slnote");st.hidden=false;st.textContent=aiOn()?"AI czyta Twoje pismo…":"Rozpoznaję pismo…";b.disabled=true;buzz(6);
      slRecognize(ink).then(r=>{b.disabled=false;ta.hidden=false;
        if(!r){st.textContent=isOnline()?"Nie udało się odczytać pisma. Napisz wyraźniej albo wpisz notatkę poniżej.":"Do rozpoznawania pisma potrzebny jest internet. Możesz wpisać notatkę poniżej.";return}
        slSaveNote(a.id,{note:r.t,by:r.by,ed:0});rePen()})};
  const slKart=()=>{pismo().startKartka(null,null,{t:slLbl,say:a.text,src:a.src,sl:a.id,ink:slInks()[a.id]});location.hash="pismo/kartka"};
  el.onclick=e=>{const b=e.target.closest("button");
    if(b&&b.id==="slp"){const now=Date.now();SLP.taps=SLP.taps.filter(t=>now-t<800);SLP.taps.push(now);
      if(SLP.taps.length>=3){SLP.taps=[];slpReset();buzz([8,40,8]);toast("Od początku","info");return}
      if(SLP.on){slpPause();return}
      if(!SLP.started)actOnce("s"+a.id,"r","listen");
      slpPlay();return}
    if(b&&b.id==="sls"){slpReset();return}
    if(b&&b.dataset.sli){if(+b.dataset.sli!==k){buzz(6);location.replace("#nadzis/s"+b.dataset.sli)}return}
    if(b&&b.id==="slk"){if(pen)slKart();else{pismo().startKartka(null,null,{t:slLbl,say:a.text,src:a.src});location.hash="pismo/kartka"}return}
    if(b&&b.id==="slkart"){slKart();return}
    if(b&&b.id==="slocr"){const nn=slNotes()[a.id]||{};if(nn.ed&&nn.note&&nn.note.trim()){confirmSheet("Odczytać kartkę od nowa?","Twoje poprawki w tekście zastąpi nowy odczyt całej kartki.","Odczytaj",()=>slOcr(b),true);return}slOcr(b);return}
    if(b&&b.id==="slclr"){confirmSheet("Wyczyścić notatkę?","Usunę pismo z kartki i odczytany tekst. Przez chwilę możesz to cofnąć.","Wyczyść",()=>{
        const ink0=slInks()[a.id],n0=slNotes()[a.id]||{},bk={note:n0.note||"",by:n0.by||"",ed:n0.ed||0};slInkSet(a.id,[]);slSaveNote(a.id,{note:"",by:"",ed:0});rePen();buzz([8,30,8]);
        toastUndo("Notatka wyczyszczona",()=>{if(ink0)slInkSet(a.id,ink0);slSaveNote(a.id,bk);rePen()})},true);return}
    if(b&&b.id==="slai"){const note=(($("#slnote")||{}).value||"").trim();const bx=$("#slaibox");if(!note)return;b.disabled=true;bx.innerHTML=`<div class="aibox"><span class="aiload">AI porównuje notatkę z oryginałem…</span></div>`;buzz(6);
      aiAsk([{role:"system",content:AI_SYS},{role:"user",content:`Słuchałem rosyjskiej wiadomości i zapisałem po rosyjsku notatkę.\n\nOryginał:\n${a.text}\n\nMoja notatka:\n${note}\n\nOceń po polsku, krótko, w punktach: 1) co zrozumiałem dobrze, 2) co pominąłem albo zrozumiałem źle, 3) błędy ortograficzne i gramatyczne w notatce – z poprawną formą. Na końcu jedno zdanie: jaką część treści zrozumiałem.`}],{max:900,timeout:90000})
        .then(t=>{slSaveNote(a.id,{ai:t.slice(0,4000)});bx.innerHTML=slAiHTML(t);b.disabled=false},e=>{bx.innerHTML=`<div class="aibox"><span class="aierr">${esc(aiErr(e))}</span></div>`;b.disabled=false});return}
    if(b&&b.id==="slshow"){if(open){setOpen(false);return}if(!shown)showOrig();setOpen(true);setTimeout(()=>box.scrollIntoView({behavior:reduceMotion()?"auto":"smooth",block:"start"}),50);return}
    if(b&&b.dataset.ext){openExt(b.dataset.ext);return}
    if(b&&b.id==="sltr"){const p=$("#sltrpl"),on=p.hidden;p.hidden=!on;b.setAttribute("aria-pressed",on);b.textContent=on?"Ukryj tłumaczenie":"Tłumaczenie (maszynowe)";if(on&&!p.dataset.done){p.dataset.done=1;slTranslate(a.text,p)}return}
    if(b&&b.dataset.v&&b.closest("#slr")){const r=b.dataset.v;slSaveNote(a.id,{r});try{checkDay()}catch(e){}$$("#slr button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.v===r));buzz(8);
      toast(k+1<t.list.length?"Zapisano. Czas na następny news":"Wszystkie newsy na dziś zrobione","info");return}
    const w=e.target.closest(".slorig .tw");if(!w)return;const sn=w.closest(".sn,.dyt");
    document.querySelectorAll(".tw.on").forEach(x=>x.classList.remove("on"));w.classList.add("on");
    newsWordPop(stripAcc(w.textContent),sn?stripAcc(sn.textContent).trim():"",a,w)}}


/* ---------- Moje pliki (5.30): fiszki z newsów i kartki z pisania odręcznego – wszystko w jednym miejscu ---------- */
/* talia z newsów jako zwykły temat (te same Fiszki i Słówka co w tematach): adres #zn */
let ZN=null;
function newsTopic(){const l=newsDeck(),sig=l.map(x=>x.ru+"="+x.pl+"="+(x.k||"")).join("|");if(ZN&&ZN.sig===sig)return ZN;
  /* 8.46: każda kategoria to osobny dział – w Fiszkach wybierasz jedną albo kilka naraz */
  ZN={id:"zn",group:"Moje pliki",ru:"Z newsów",pl:"Fiszki z newsów",only:"fiszki",sig,words:ncatUsed(l).map(k=>({h:k,groups:[{t:k,items:l.filter(x=>(x.k||NCAT_DEF)===k).map(x=>[x.ru,x.pl||"…"])}]})),ctxList:l.map(x=>x.s).filter(Boolean)};
  CTX_S=null;if(typeof CTX_C!=="undefined"&&CTX_C.clear)CTX_C.clear();return ZN}
/* własne zestawy fiszek (5.32): nazwa + kopie słów z talii „Z newsów”; każdy zestaw działa jak temat (#zs-<id>) */
function zSets(){const a=store.get("zestawy",[]);return Array.isArray(a)?a.filter(x=>x&&x.id&&Array.isArray(x.w)):[]}
const ZST={};
function setTopic(id){const z=zSets().find(x=>"zs-"+x.id===id);if(!z||!z.w.length)return null;const sig=z.n+"#"+z.w.map(x=>x.ru+"="+x.pl).join("|");
  if(ZST[id]&&ZST[id].sig===sig)return ZST[id];
  ZST[id]={id,group:"Moje pliki",ru:z.n,pl:"Mój zestaw fiszek",sig,words:[{h:z.n,groups:[{t:z.n,items:z.w.map(x=>[x.ru,x.pl||"…"])}]}],ctxList:z.w.map(x=>x.s).filter(Boolean)};
  CTX_S=null;CTX_C.clear();return ZST[id]}
function setEditor(id){const sets=zSets(),z=id?sets.find(x=>x.id===id):null,nd=newsDeck();
  const pool=[...nd];if(z)z.w.forEach(x=>{if(!pool.some(y=>lowE(y.ru)===lowE(x.ru)))pool.push(x)});
  const inSet=new Set(z?z.w.map(x=>lowE(x.ru)):[]);
  if(!pool.length){toast("Najpierw dodaj słowa z newsów („Do fiszek”)","info");return}
  const o=sheet(`<h2>${z?"Edytuj zestaw":"Nowy zestaw fiszek"}</h2>
    <div class="block"><span class="label">Nazwa</span><input id="zsn" class="wpl" type="text" value="${esc(z?z.n:"Zestaw "+(sets.length+1))}" autocomplete="off" aria-label="Nazwa zestawu"></div>
    <div class="block"><span class="label">Słowa <small id="zscnt"></small></span>
      <input id="zsq" class="wpl zsq" type="search" placeholder="Szukaj słowa (ru albo pl)" autocomplete="off" aria-label="Szukaj słowa">
      ${chipsHTML("zscat",[["all","Wszystkie",pool.length],...ncatUsed(pool).map(k=>[k,k,pool.filter(x=>(x.k||NCAT_DEF)===k).length])],"all")}
      <div class="acts zsall"><button type="button" class="btn small" id="zsa">Zaznacz widoczne</button><button type="button" class="btn small" id="zsz">Odznacz widoczne</button></div>
      <div class="zslist">${pool.map((x,i)=>`<label class="zsrow" data-k="${esc(x.k||NCAT_DEF)}" data-q="${esc((stripAcc(x.ru)+" "+(x.pl||"")).toLowerCase())}"><input type="checkbox" data-i="${i}"${inSet.has(lowE(x.ru))?" checked":""}><span><b lang="ru">${ruH(x.ru)}</b> – ${esc(x.pl||"…")}</span></label>`).join("")}<p class="note zsnone" hidden>Nic nie pasuje.</p></div></div>
    <div class="acts">${z?`<button type="button" class="btn danger" id="zsdel">${icon("trash")}<span>Usuń zestaw</span></button>`:`<button type="button" class="btn" data-close>Anuluj</button>`}<button type="button" class="btn primary" id="zsok">${icon("check")}<span>${z?"Zapisz":"Utwórz"}</span></button></div>`,"Zestaw fiszek",true);
  const cnt=()=>{const n=o.querySelectorAll(".zslist input:checked").length;o.querySelector("#zscnt").textContent=`· zaznaczone: ${n}`};cnt();
  o.querySelector(".zslist").onchange=cnt;
  /* 8.47: filtr – kategoria (chipy) i wyszukiwanie; „Zaznacz/Odznacz” działają na widocznych */
  let cat="all";const filt=()=>{const q=lowE(stripAcc(o.querySelector("#zsq").value||"")).trim();let vis=0;
    o.querySelectorAll(".zsrow").forEach(r=>{const show=(cat==="all"||r.dataset.k===cat)&&(!q||lowE(r.dataset.q).includes(q));r.hidden=!show;if(show)vis++});o.querySelector(".zsnone").hidden=vis>0};
  o.querySelector("#zsq").oninput=filt;
  o.querySelector("#zscat").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;cat=b.dataset.v;segPressChips("zscat",cat);filt()};
  const visIn=()=>[...o.querySelectorAll(".zsrow:not([hidden]) input")];
  o.querySelector("#zsa").onclick=()=>{visIn().forEach(c=>c.checked=true);cnt()};
  o.querySelector("#zsz").onclick=()=>{visIn().forEach(c=>c.checked=false);cnt()};
  o.querySelector("#zsok").onclick=()=>{const w=[...o.querySelectorAll(".zslist input:checked")].map(c=>{const x=pool[+c.dataset.i];return {ru:x.ru,pl:x.pl||"",s:x.s||""}});
    if(!w.length){toast("Zaznacz przynajmniej jedno słowo","alert");return}
    const n=(o.querySelector("#zsn").value||"").trim().slice(0,40)||("Zestaw "+(sets.length+1));
    const l=zSets();if(z){const k=l.findIndex(x=>x.id===z.id);l[k]=Object.assign({},l[k],{n,w})}else l.push({id:Date.now().toString(36),n,w,d:Date.now()});
    store.set("zestawy",l);closeLocal();plikiRender();toast(z?"Zapisano zestaw":"Utworzono zestaw „"+n+"”")};
  const del=o.querySelector("#zsdel");if(del)del.onclick=()=>{closeLocal();setTimeout(()=>zsDel(z.id),120)}}
/* usuwanie zestawu – z potwierdzeniem; słowa zostają w talii „Z newsów” */
function zsDel(id){const z=zSets().find(x=>x.id===id);if(!z)return;
  confirmSheet(`Usunąć zestaw „${z.n}”?`,"Zestaw zniknie z Moich plików razem z postępem jego fiszek. • Słowa zostają w „Słowach z newsów”.","Usuń",()=>{store.set("zestawy",zSets().filter(x=>x.id!==id));plikiRender();toast("Usunięto zestaw „"+z.n+"”")},true)}
function plikiView(sub){
  closeOverlays(true);VIEW="pliki";T=null;saveLast();
  const anim=enterClass(1);
  document.title="Moje pliki · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-pliki ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>Menu</span></button>
      <div class="appbar-title"><b>Moje pliki</b></div></div></header>
    <main class="content"><section class="wrap section" id="pliki"></section></main>
  </div>`;
  $("#back").onclick=goBack;plikiRender(sub);scrollTo(0,0)}
/* pusty stan z działaniem */
const emptyBox=(ic,t,txt,btn,attr)=>`<div class="emptybox">${icon(ic)}<b>${t}${txt?" "+infoBtn(txt):""}</b>${btn?`<button type="button" class="btn primary small" ${attr}>${btn}</button>`:""}</div>`;
function plikiRender(sub){const el=$("#pliki");if(!el)return;const nd=newsDeck(),nl=pismo().notes(),zs=zSets();
  const sl=$("#back span");if(sl)sl.textContent=sub?"Moje pliki":"Menu";{const sv=$("#appsave");if(sv)sv.remove()}
  /* 7.34: zapisane newsy i słuchanie */
  if(sub==="nw"||sub==="sw"){const kind=sub==="sw"?"sl":"news";
    el.innerHTML=`<div class="sechead"><h2>${kind==="sl"?"Zapisane ze słuchania":"Zapisane newsy"}</h2></div>${savedListHTML(kind)}`;
    el.onclick=e=>{const g=e.target.closest("[data-goto]");if(g){location.hash=g.dataset.goto;return}const d=e.target.closest("[data-svd]");if(d){e.stopPropagation();savedDel(+d.dataset.svd,()=>plikiRender(sub));return}
      const v=e.target.closest("[data-sv]");if(v)location.hash="pliki/v"+v.dataset.sv};
    el.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[role=button]")){e.preventDefault();e.target.click()}};return}
  if(/^v\d+$/.test(sub||"")){const x=savedList()[+sub.slice(1)];if(!x){el.innerHTML=`<p class="note msg">Nie ma tego zapisu.</p>`;return}
    el.innerHTML=readerHTML(x,x.kind,`<div class="acts"><button type="button" class="btn" id="svdel">${icon("trash")}<span>Usuń z Moich plików</span></button></div>`);
    readerBind(el,x,e=>{if(e.target.closest("#svdel")){savedDel(+sub.slice(1),()=>history.back());return true}return false});return}
  const n=x=>`${x} ${plural(x,"słowo","słowa","słów")}`,COL=["#A2845E","#007AFF","#34C759","#FF9500","#FF2D55","#00A6A0","#30B0C7"];
  /* lista słów: wszystkie (pogrupowane) albo jednej kategorii (8.48: pliki/k:<nazwa>) */
  if(sub==="slowa"||/^k:/.test(sub||"")){const one=sub!=="slowa"?sub.slice(2):null,cats=one?[one]:ncatUsed(nd);
    const row=(x,i)=>`<div class="irow static wrd"><span class="lb"><b lang="ru">${ruH(x.ru)}</b><small>${esc(x.pl||"…")}</small>${x.s?`<small class="ex" lang="ru">${ruH(x.s)}</small>`:""}</span>${sayBtn(x.ru)}<button type="button" class="say" data-cat="${i}" aria-label="Zmień kategorię ${esc(stripAcc(x.ru))}" title="Zmień kategorię">${icon("folder")}</button><button type="button" class="say del" data-del="${i}" aria-label="Usuń ${esc(stripAcc(x.ru))}">${icon("trash")}</button></div>`;
    const inK=k=>nd.map((x,i)=>[x,i]).filter(([x])=>(x.k||NCAT_DEF)===k),cnt1=one?inK(one).length:0;
    el.innerHTML=one?`<div class="sechead"><h2>${esc(one)}</h2></div><p class="lsub">${n(cnt1)} · ikona folderu przenosi słowo do innej kategorii</p>
        ${cnt1?`<div class="acts" style="justify-content:flex-start;margin:4px 0 14px"><button type="button" class="btn primary" data-ncat="${esc(one)}">${icon("cards")}<span>Ćwicz fiszki z tej kategorii</span></button></div><div class="ios-list">${inK(one).map(([x,i])=>row(x,i)).join("")}</div>`
          :emptyBox("words","W tej kategorii nie ma już słów","Słowa przeniesione albo usunięte.","Wszystkie słowa",'data-go="slowa"')}`
      :`${sechead("Słowa z newsów",nd.length?`<button type="button" class="btn small znf" data-znf aria-label="Ćwicz fiszki z newsów">${icon("cards")}<span>Fiszki</span></button>`:"")}<p class="lsub">${n(nd.length)}${nd.length?` w ${cats.length} ${plural(cats.length,"kategorii","kategoriach","kategoriach")} · stuknij nazwę kategorii, żeby zobaczyć tylko ją`:""}</p>
      ${nd.length?cats.map(k=>{const ix=inK(k);return `<h3 class="ios-h"><button type="button" class="hlink" data-kl="${esc(k)}">${esc(k)} <span class="cnt">${ix.length}</span>${icon("chev","chv")}</button></h3><div class="ios-list">${ix.map(([x,i])=>row(x,i)).join("")}</div>`}).join("")
        :emptyBox("words","Jeszcze nie ma słów","W newsie stuknij słowo i „Do fiszek”. • Trafi tutaj i do Fiszek dnia.","Przeczytaj news",'data-goto="nadzis/newsy"')}`;
    el.onclick=e=>{const g=e.target.closest("[data-goto]");if(g){location.hash=g.dataset.goto;return}
      const kl=e.target.closest("[data-kl]");if(kl){location.hash="pliki/k:"+kl.dataset.kl;return}
      if(e.target.closest("[data-znf]")){PENDING_TAB="fiszki";location.hash="zn";return}
      if(e.target.closest("[data-go=slowa]")){location.hash="pliki/slowa";return}
      const nc=e.target.closest("[data-ncat]");if(nc){store.set("fsrc:zn",nc.dataset.ncat);PENDING_TAB="fiszki";location.hash="zn";return}
      const ct=e.target.closest("[data-cat]");if(ct){const y=scrollY;ncatMove(+ct.dataset.cat,()=>{plikiRender(sub);scrollTo(0,y)});return}
      const d=e.target.closest("[data-del]");if(!d)return;const l=newsDeck(),x=l[+d.dataset.del];if(!x)return;l.splice(+d.dataset.del,1);store.set("newsdeck",l);toast("Usunięto: "+stripAcc(x.ru));const y=scrollY;plikiRender(sub);scrollTo(0,y)};
    return}
  el.innerHTML=`<div class="sechead"><h2>Moje pliki</h2></div>
    <div class="plcard" style="--oc:var(--c-pliki)">${icon("cards")}<b>Słowa z newsów</b><small>${nd.length?n(nd.length)+" – uczysz się ich też w Fiszkach dnia":"Czytając news, stuknij słowo i „Do fiszek”"}</small>
      <div class="placts">${nd.length?`<button type="button" class="btn small solidw" id="znfull">${icon("cards","inl")}<span>Ćwicz fiszki</span></button><button type="button" class="btn small ghostw" data-go="slowa">${icon("words","inl")}<span>Lista</span></button>`:`<button type="button" class="btn small solidw" data-goto="nadzis/newsy">${icon("text","inl")}<span>Przeczytaj news</span></button>`}</div></div>
    ${nd.length?`<h3 class="ios-h">Kategorie słów ${infoBtn("Aplikacja sama przydziela temat każdemu słowu, a nowe kategorie pojawiają się same, gdy są pasujące słowa. • Słowa bez tematu: Czasowniki, Opisowe (przymiotniki, przysłówki), Rzeczowniki, Zaimki, Słowa łączące (spójniki, przyimki, partykuły), Liczebniki, Wyrażenia (kilka słów) albo Inne. • Stuknij kategorię, żeby zobaczyć jej słowa; ikona kart obok – fiszki tylko z niej. • Kilka naraz wybierzesz w Fiszkach: menu ⋯ → Talia. • Kategorię słowa zmienisz w „Lista”.")}</h3>
    <div class="ios-list">${ncatUsed(nd).map((k,i)=>`<div class="irow hasic" role="button" tabindex="0" data-kl="${esc(k)}">${sq("words",COL[i%COL.length])}<span class="lb">${esc(k)}</span><span class="val">${nd.filter(x=>(x.k||NCAT_DEF)===k).length}</span><button type="button" class="infob" data-ncat="${esc(k)}" aria-label="Fiszki: ${esc(k)}" title="Ćwicz fiszki">${icon("cards")}</button>${icon("chev","chv")}</div>`).join("")}</div>`:""}
    <h3 class="ios-h">Zapisane teksty</h3>
    <div class="ios-list"><button type="button" class="irow hasic" data-go2="nw">${sq("text","#FF3B30")}<span class="lb">Zapisane newsy</span><span class="val">${savedList().filter(x=>x.kind==="news").length}</span>${icon("chev","chv")}</button>
      <button type="button" class="irow hasic" data-go2="sw">${sq("headphones","#00A6A0")}<span class="lb">Zapisane ze słuchania</span><span class="val">${savedList().filter(x=>x.kind==="sl").length}</span>${icon("chev","chv")}</button></div>
    <h3 class="ios-h">Moje zestawy ${infoBtn("Twoje foldery ze słowami z newsów. • Każdy działa jak temat: lista, fiszki, ćwiczenia.")}</h3>
    <div class="ios-list">${zs.map((z,i)=>`<div class="irow hasic" role="button" tabindex="0" data-zs="${esc(z.id)}">${sq("folder",COL[i%COL.length])}<span class="lb">${esc(z.n)}</span><span class="val">${z.w.length}</span><button type="button" class="infob" data-zse="${esc(z.id)}" aria-label="Edytuj zestaw ${esc(z.n)}">${icon("pen")}</button><button type="button" class="infob" data-zsd="${esc(z.id)}" aria-label="Usuń zestaw ${esc(z.n)}" style="color:var(--bad)">${icon("trash")}</button>${icon("chev","chv")}</div>`).join("")}
      <button type="button" class="irow hasic" id="zsnew">${sq("plus","#34C759")}<span class="lb" style="color:var(--accent)">Nowy zestaw</span></button></div>
    <h3 class="ios-h">Kartki z pisania</h3>
    <div class="ios-list">${nl.length?nl.map(k=>`<div class="irow hasic" role="button" tabindex="0" data-kn="${esc(k.id)}">${sq("text","#00A6A0")}<span class="lb">${esc(k.t)}<small>${new Date(k.d).toLocaleDateString("pl-PL",{day:"numeric",month:"short",year:"numeric"})} · ${k.pages.length} ${plural(k.pages.length,"strona","strony","stron")}</small></span><button type="button" class="infob" data-kd="${esc(k.id)}" aria-label="Usuń kartkę" style="color:var(--bad)">${icon("trash")}</button>${icon("chev","chv")}</div>`).join("")
      :`</div>${emptyBox("pen","Brak kartek","Kartki A4 pisane rysikiem w ćwiczeniach pisma.")}<div>`}</div>`;
  el.onclick=e=>{const g=e.target.closest("[data-goto]");if(g){location.hash=g.dataset.goto;return}
    {const g2=e.target.closest("[data-go2]");if(g2){location.hash="pliki/"+g2.dataset.go2;return}}
    if(e.target.closest("#zsnew")){if(!newsDeck().length){toast("Najpierw dodaj słowa z newsów („Do fiszek”)","info");return}setEditor(null);return}
    const ze=e.target.closest("[data-zse]");if(ze){e.stopPropagation();setEditor(ze.dataset.zse);return}
    const zd=e.target.closest("[data-zsd]");if(zd){e.stopPropagation();zsDel(zd.dataset.zsd);return}
    const kd=e.target.closest("[data-kd]");if(kd){const id=kd.dataset.kd;confirmSheet("Usunąć tę kartkę?","Kartka zniknie z „Moich plików”. Tego nie da się cofnąć.","Usuń",()=>{pismo().delNote(id);plikiRender();toast("Usunięto kartkę")},true);return}
    const kn=e.target.closest("[data-kn]");if(kn){if(pismo().openNote(kn.dataset.kn))location.hash="pismo/kartka";return}
    const zo=e.target.closest("[data-zs]");if(zo){PENDING_TAB="fiszki";location.hash="zs-"+zo.dataset.zs;return}
    if(e.target.closest("[data-go=slowa]")){location.hash="pliki/slowa";return}
    {const nc=e.target.closest("[data-ncat]");if(nc){e.stopPropagation();store.set("fsrc:zn",nc.dataset.ncat);PENDING_TAB="fiszki";location.hash="zn";return}}
    {const kl=e.target.closest("[data-kl]");if(kl){location.hash="pliki/k:"+kl.dataset.kl;return}}
    if(e.target.closest("#znfull")){if(!newsDeck().length)return;PENDING_TAB="fiszki";location.hash="zn"}};
  el.onkeydown=e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[role=button]")){e.preventDefault();e.target.click()}}}

/* --- widok --- */
let DY=null;
function dailyView(){
  closeOverlays(true);VIEW="daily";T=null;saveLast();
  const anim=enterClass(1);
  document.title="Na dziś · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-daily ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>${history.state&&history.state.up===""?"Menu":"Nauka"}</span></button>
      <div class="appbar-title"><b id="dysub">Na dziś</b></div></div></header>
    <main class="content"><section class="wrap section" id="nadzis"></section></main>
  </div>`;
  $("#back").onclick=goBack;DY={sub:null};
}
function dailySub(sub){if(!$("#nadzis"))return;closeSheet(true);{const sv=$("#appsave");if(sv)sv.remove()}if(SLPCUR){SLPCUR.on=false;SLPCUR.tok++;SLPCUR=null}DY.sub=sub||"";const el=$("#nadzis"),st=$("#dysub");
  const tt={"":"Na dziś",odm:"Odmiana dnia",fiszki:"Fiszki dnia",newsy:"Newsy dnia",talia:"Z newsów",sluch:"Słuchanie dnia"};stopSpeak();
  if(st)st.textContent=sub&&/^a\d+$/.test(sub)?"Newsy dnia":sub&&/^s\d$/.test(sub)?"Słuchanie dnia":tt[sub||""]||"Na dziś";
  if(/^h\d+$/.test(sub||"")){try{dyHist(el,+sub.slice(1))}catch(e){el.innerHTML=`<p class="note msg">Coś poszło nie tak.</p>`}infoize($("#app"));scrollTo(0,0);return}
  {const m=/^h(\d+)([as])(\d+)$/.exec(sub||"");if(m){try{dyHistArt(el,+m[1],m[2]==="s"?"sl":"news",+m[3])}catch(e){}scrollTo(0,0);return}}
  try{if(!sub)dyHome(el);else if(sub==="fiszki")dyCards(el);else if(sub==="newsy")dyNews(el);else if(/^a\d+$/.test(sub))dyArticle(el,+sub.slice(1));else if(sub==="talia"){history.replaceState(null,"","#pliki");route();return}else if(sub==="sluch")dySluch(el);else if(sub==="odm")dyOdm(el);else if(/^s\d+$/.test(sub))dySluchOne(el,+sub.slice(1));else dyHome(el)}
  catch(e){el.innerHTML=`<p class="note msg">Coś poszło nie tak. Wróć i spróbuj jeszcze raz.</p>`}
  infoize($("#app"));scrollTo(0,0)}
function actOnce(key,k,st){const d=DAY();let o=store.get("act1",null);if(!o||o.day!==d)o={day:d,k:[]};if(o.k.includes(key))return;o.k.push(key);store.set("act1",o);if(st)stat6(st);act(k)}
/* 8.29: nagłówek „Na dziś” – po rosyjsku albo po polsku (S.dateLang), dzień cyframi i słownie (S.dateNum) */
const DT={ru:{h:"Сего́дня",wd:["воскресе́нье","понеде́льник","вто́рник","среда́","четве́рг","пя́тница","суббо́та"],
    mo:["января́","февраля́","ма́рта","апре́ля","ма́я","ию́ня","ию́ля","а́вгуста","сентября́","октября́","ноября́","декабря́"],
    o:["пе́рвое","второ́е","тре́тье","четвёртое","пя́тое","шесто́е","седьмо́е","восьмо́е","девя́тое","деся́тое","оди́ннадцатое","двена́дцатое","трина́дцатое","четы́рнадцатое","пятна́дцатое","шестна́дцатое","семна́дцатое","восемна́дцатое","девятна́дцатое","двадца́тое"],
    t:["два́дцать","три́дцать"],t0:["двадца́тое","тридца́тое"]},
  pl:{h:"Dziś",wd:["niedziela","poniedziałek","wtorek","środa","czwartek","piątek","sobota"],
    mo:["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"],
    o:["pierwszy","drugi","trzeci","czwarty","piąty","szósty","siódmy","ósmy","dziewiąty","dziesiąty","jedenasty","dwunasty","trzynasty","czternasty","piętnasty","szesnasty","siedemnasty","osiemnasty","dziewiętnasty","dwudziesty"],
    t:["dwudziesty","trzydziesty"],t0:["dwudziesty","trzydziesty"]}};
function dayWord(d,L){return d<=20?L.o[d-1]:d%10?L.t[(d/10|0)-2]+" "+L.o[d%10-1]:L.t0[(d/10|0)-2]}
function todayHead(){const ru=S.dateLang!=="pl",L=DT[ru?"ru":"pl"],n=new Date(),d=n.getDate(),mo=L.mo[n.getMonth()],a=x=>ru&&!S.accents?noAcc(x):x,lang=ru?' lang="ru"':"";
  return `<div class="sechead"><h2${lang}>${esc(a(L.h))}</h2></div><p class="lsub"${lang}>${esc(a(L.wd[n.getDay()]+", "+d+" "+mo))}</p>${S.dateNum==="digits"?"":`<p class="lsub2"${lang}>${esc(a(dayWord(d,L)+" "+mo))}</p>`}`}
function dyHome(el){try{checkDay()}catch(e){}const set=dailySet(),n=set.done.length,tot=set.cards.length,nt=ndToday(),sl=slToday(),sn=slNotes(),sd=sl?sl.list.filter(a=>sn[a.id]&&sn[a.id].r).length:0;
  const sk=streak6(),a=actDay(),nd=newsDeck().length,dt=dayTasks(),dn=k=>dt.items.some(x=>x.k===k&&x.done)?`<span class="dwok">${icon("check")}</span>`:"",wd=tot?wordPick(set.cards,DAY()):null;
  const t=DAY(),mon=t-((t+3)%7),L=["P","W","Ś","C","P","S","N"];
  el.innerHTML=`${todayHead()}
    ${wd?`<div class="wotd"><small>Słowo dnia</small><div class="wrow1"><b lang="ru">${ruHs(wd.ru)}</b>${sayBtn(wd.ru)}</div><span class="pl">${esc(wd.pl)}</span>${wd.ex?`<p class="ex" lang="ru">${ruH(wd.ex)}</p>`:""}</div>`:""}
    <div class="dygrid">
      <button type="button" class="dwid wide" data-go="fiszki" style="--oc:var(--c-dzis)">${dn("fiszki")}${icon("cards")}<b>Fiszki dnia</b><small>${tot?`${n} z ${tot} umiesz`:"Brak słówek"}</small><span class="dwbar"><i style="width:${tot?Math.round(n/tot*100):0}%"></i></span></button>
      <button type="button" class="dwid" data-go="newsy" style="--oc:var(--c-news)">${dn("newsy")}${icon("text")}<b>Newsy dnia</b><small>${nt?`${nt.list.length} ${plural(nt.list.length,"artykuł","artykuły","artykułów")}`:"Do przeczytania"}</small></button>
      <button type="button" class="dwid" data-go="sluch" style="--oc:var(--c-sluch)">${dn("sluch")}${icon("headphones")}<b>Słuchanie</b><small>${sl?`${sd} z ${sl.list.length} zrobione`:"Do wysłuchania"}</small></button>
      <button type="button" class="dwid" data-go="odm" style="--oc:var(--c-gram)">${dn("odm")}${icon("verb")}<b>Odmiana dnia</b><small>${(()=>{const o=store.get("odm",null),t=o&&o.day===DAY(),k=t?Object.keys(o.a).length:0,n=t&&o.items?o.items.length:10;return k?`${k} z ${n} zdań`:odTrain()?"Trening przypadków":"10 zdań do odmiany"})()}</small></button>
      <button type="button" class="dwid" data-go="pismo" style="--oc:var(--c-pis)">${icon("pen")}<b>Pisanie</b><small>Klawiatura i rysik</small></button>
      <button type="button" class="dwid wide" data-go="slowa" style="--oc:var(--c-pliki)">${icon("words")}<b>Moje słowa</b><small>${nd} ${plural(nd,"słowo","słowa","słów")} z newsów</small></button>
    </div>
    <div class="daycard">
      ${S.showStreak===false?"":`<div class="dch"><span class="fire${sk.n?"":" cold"}">${icon("flame")}</span><span class="dcn"><b>${sk.n}</b> ${plural(sk.n,"dzień","dni","dni")} z rzędu</span>${infoBtn("• Dzień się liczy, gdy zrobisz wszystkie zadania dnia (wybierasz je w Ustawienia → Na dziś → Seria i motywacja). • 1 opuszczony dzień w tygodniu nie przerywa serii (niebieska kropka). • 📅 w rogu – poprzednie dni (do "+calDays()+").","Jak działa seria")}</div>
      <p class="dcs">${sk.today?"Dziś zaliczone. Wróć jutro":`Zadania dnia: ${dt.n} z ${dt.items.length} – zrób wszystkie, żeby zaliczyć dzień`}</p>
      <div class="dweek" aria-label="Ten tydzień">${L.map((l,i)=>{const d=mon+i,on=sk.on(d),fr=sk.frozen.has(d);return `<span class="${on?"on":fr?"fr":""}${d===t?" td":""}${d>t?" fut":""}" aria-label="${l}${on?" – zaliczony":fr?" – zamrożony":""}"><i>${on?icon("check"):fr?"❄":""}</i><em>${l}</em></span>`}).join("")}</div>`}
      <div class="dcstats"><span><b>${a.c}</b> ${plural(a.c,"odpowiedź","odpowiedzi","odpowiedzi")}</span><span><b>${a.r}</b> czytanie i słuchanie</span><span><b>${a.w}</b> pisanie</span><button type="button" class="dcal" id="dcal" aria-label="Kalendarz – poprzednie dni" title="Poprzednie dni">${icon("calendar")}</button></div>
    </div>`;
  el.onclick=e=>{if(e.target.closest("#dcal")){buzz(6);calOpen();return}
    const b=e.target.closest("[data-go]");if(!b)return;const g=b.dataset.go;
    if(g==="fiszki"){if(!tot){toast("Brak słówek na dziś","info");return}location.hash="dz";return}
    if(g==="pismo"){location.hash=S.showTyping===false?"pismo":"pisanie";return}
    if(g==="slowa"){location.hash="pliki/slowa";return}
    location.hash="nadzis/"+g}}
function dyCards(el){location.replace("#dz")}
function dyNews(el){const nt=ndToday();el.onclick=null;
  const list=nt?nt.list:[];
  const row=(a,k)=>`<button type="button" class="dyart" data-a="${k}"><span class="s">${esc(a.src)} · ${a.pd?new Date(a.pd).toLocaleDateString("pl-PL",{day:"numeric",month:"short"}):""}${memChip(a)}</span><b lang="ru">${esc(a.title)}</b></button>`;
  DY.arts=list.slice();
  try{nfdSync()}catch(e){}
  el.innerHTML=`<p class="note">• Codziennie nowe artykuły ze Swobody i Meduzy. • Stuknij słowo, żeby zobaczyć tłumaczenie, dodać je do fiszek albo oznaczyć ☆. • Ze słów z ☆ powstają Fiszki z newsów dnia na dole. Zrobienie ich zalicza Newsy dnia. • 💾 w artykule zapisuje go w Moich plikach. • Poprzednie dni są w kalendarzu.</p>
    ${nt&&nt.mem?offBanner("Newsy na dziś"):""}
    <div class="dkstat"><span id="ndst">${nt?(nt.mem?"Z pamięci telefonu":`Pobrano ${new Date(nt.t).toLocaleTimeString("pl-PL",{hour:"2-digit",minute:"2-digit"})}`):"Pobieram…"}</span><button type="button" class="btn text small" id="ndref">${icon("reset")}<span>Pobierz nowe</span></button></div>
    <div class="dyarts">${list.map((a,i)=>row(a,i)).join("")||""}</div>
    <div id="nfbox">${nfRow(DAY())}</div>`;
  nfdTranslate(DAY(),()=>{const b=$("#nfbox");if(b&&DY.sub==="newsy")b.innerHTML=nfRow(DAY())});
  el.onclick=e=>{const b=e.target.closest("[data-a]");if(b){location.hash="nadzis/a"+b.dataset.a;return}
    const nf=e.target.closest("[data-nf]");if(nf){PENDING_TAB="fiszki";location.hash="nf-"+nf.dataset.nf;return}if(e.target.closest("#ndref")){if(!isOnline()){toast("Jesteś offline. Nowe newsy pobiorą się, gdy wróci internet.","info");return}go(true)}};
  const go=force=>{const s=$("#ndst");if(s)s.textContent="Pobieram newsy…";
    ndRefresh(force,r=>{if(VIEW!=="daily"||DY.sub!=="newsy")return;
      if(r===null){const s=$("#ndst");if(s)s.textContent=isOnline()?"Nie udało się pobrać":"Brak internetu";
        if(ndToday()){toast("Nie udało się pobrać nowszych newsów. Zostają obecne.","alert");return}
        if(offOk()){toast("Zapas w pamięci jest pusty. Newsy pojawią się, gdy telefon połączy się z siecią.","alert");return}
        offlineAsk("news",()=>{const s2=$("#ndst");if(s2)s2.textContent="Biorę z pamięci…";ndRefresh(false,rr=>{if(VIEW==="daily"&&DY.sub==="newsy"){if(rr==="mem")dyNews(el);else{const s3=$("#ndst");if(s3)s3.textContent="Zapas pusty";toast("Zapas w pamięci jest pusty. Newsy pojawią się, gdy telefon połączy się z siecią.","alert")}}},true)},()=>go(false));return}
      if(r==="none"){const s=$("#ndst");if(s)s.textContent="Brak nowszych artykułów";if(force)toast("Brak nowszych artykułów. Spróbuj później","info");return}
      if(r!=="cached"||force)dyNews(el)})};
  if(!nt)go(false);
  /* są newsy z pamięci, a internet wrócił → podmień na świeże */
  else if(nt.mem&&isOnline()){const s=$("#ndst");if(s)s.textContent="Pobieram świeże…";freshen(ch=>{if(VIEW==="daily"&&DY.sub==="newsy"){if(ch)dyNews(el);else{const s2=$("#ndst");if(s2)s2.textContent="Z pamięci telefonu"}}})}}
function dyArticle(el,i){const a=(DY.arts||(ndToday()||{list:[]}).list)[i];el.onclick=null;
  if(!a){el.innerHTML=`<p class="note msg">Nie ma tego artykułu.</p>`;return}
  setTimeout(()=>{const d=DAY();let rd=store.get("nd:read",null);if(!rd||rd.day!==d)rd={day:d,ids:[]};if(!rd.ids.includes(a.id)){rd.ids.push(a.id);store.set("nd:read",rd)}actOnce("a"+a.id,"r","news");try{checkDay()}catch(e){}},8000);
  const sent=p=>p.split(/(?<=[.!?…»])\s+(?=[«„"А-ЯЁA-Z0-9—–-])/).map(s=>`<span class="sn">${tokHTML(s)}</span>`).join(" ");
  el.innerHTML=`<article class="dyread"><p class="s">${esc(a.src)}${a.pd?" · "+new Date(a.pd).toLocaleDateString("pl-PL",{day:"numeric",month:"long"}):""}${memChip(a)}</p>
    <h2 lang="ru" class="dyt">${tokHTML(a.title)}</h2>
    <div class="ru dybody" lang="ru">${a.paras.map(p=>`<p>${sent(p)}</p>`).join("")}</div>
    <p class="dysrc"><button type="button" class="btn text small" data-ext="${esc(a.link)}"${isOnline()?"":" disabled"}>Źródło: ${esc(a.src)} – ${isOnline()?"otwórz oryginał":"oryginał wymaga internetu"}</button></p></article>`;
  applyMarks(el,a.id);saveBtn(a,"news");
  el.onclick=e=>{const x=e.target.closest("[data-ext]");if(x){if(!x.disabled)openExt(x.dataset.ext);return}
    const w=e.target.closest(".tw");if(!w)return;const sn=w.closest(".sn,.dyt");
    document.querySelectorAll(".tw.on").forEach(t=>t.classList.remove("on"));w.classList.add("on");
    newsWordPop(stripAcc(w.textContent),sn?stripAcc(sn.textContent).trim():"",a,w)}}
/* 7.33 – stałe oznaczenia słów w newsach i słuchaniu (gwiazdka w okienku słowa) */
const wkey=w=>stripAcc(String(w||"")).toLowerCase().replace(/ё/g,"е");
const wMarks=id=>{const m=store.get("wmarks",{});return new Set(Array.isArray(m[id])?m[id]:[])};
/* ---------- 8.49: Fiszki z newsów dnia – słowa oznaczone ☆ w newsach danego dnia ----------
   nfd = {dzień: {w:[{k,ru,pl,s,a}], seen:[klucz karty], ok:[klucz karty]}}; zrobienie ich zalicza Newsy dnia */
function nfdAll(sk){const m=store.get(sk||"nfd",{});return isObj(m)?m:{}}
function nfdDay(day,sk){const r=nfdAll(sk)[day];return r&&Array.isArray(r.w)?r:{w:[],seen:[],ok:[]}}
function nfdPut(day,r,sk){const m=nfdAll(sk);if(r.w.length||(r.ok||[]).length)m[day]=r;else delete m[day];store.set(sk||"nfd",m)}
/* 9.0: słowa ze Słuchania dnia – osobna talia „Fiszki ze słuchania dnia” (sfd, temat sf-<dzień>) */
const nfdKey=id=>{const t=slToday();return t&&t.list.some(a=>a.id===id)||/s\d+$/.test((DY&&DY.sub)||"")&&/^h\d+s/.test(DY.sub)?"sfd":"nfd"};
/* dzień artykułu: dzisiejsze newsy albo dzień otwarty z kalendarza */
function nfdDayOf(id){const nt=ndToday();if(nt&&nt.list.some(a=>a.id===id))return DAY();const m=/^h(\d+)/.exec((DY&&DY.sub)||"");return m?+m[1]:DAY()}
const nfdSent=(a,k)=>{for(const p of (a&&a.paras)||[])for(const x of p.split(/(?<=[.!?…])\s+(?=[«„"А-ЯЁ])/))if((x.match(TW_RE)||[]).some(w=>wkey(w)===k))return x.slice(0,300);return ""};
function nfdMark(art,word,sentence,on,res){if(!art||art.id==null)return;const sk=nfdKey(art.id),day=nfdDayOf(art.id),r=nfdDay(day,sk),k=wkey(word);
  r.w=r.w.filter(x=>!(x.k===k&&x.a===art.id));
  if(on)r.w.push({k,a:art.id,ru:res&&!isNetR(res)?res.ru:String(word).toLowerCase(),pl:res?String(res.pl).slice(0,120):"",s:String(sentence||"").slice(0,300)});
  nfdPut(day,r,sk);try{checkDay()}catch(e){}}
function nfdFill(art,word,res){if(!art||art.id==null||!res)return;const sk=nfdKey(art.id),day=nfdDayOf(art.id),r=nfdDay(day,sk),k=wkey(word),x=r.w.find(y=>y.k===k&&y.a===art.id);
  if(!x||x.pl)return;x.pl=String(res.pl).slice(0,120);if(!isNetR(res))x.ru=res.ru;nfdPut(day,r,sk)}
/* dzisiejsze oznaczenia (także sprzed 8.49) → lista słów dnia; brakujące tłumaczenia ze słownika, potem z internetu */
function nfdSync(){const nt=ndToday();if(!nt)return;const d=DAY(),r=nfdDay(d),ids=new Set(nt.list.map(a=>a.id));let ch=false;
  nt.list.forEach(a=>wMarks(a.id).forEach(k=>{if(!r.w.some(x=>x.k===k&&x.a===a.id)){r.w.push({k,a:a.id,ru:k,pl:"",s:nfdSent(a,k)});ch=true}}));
  const keep=r.w.filter(x=>!ids.has(x.a)||wMarks(x.a).has(x.k));if(keep.length!==r.w.length){r.w=keep;ch=true}
  if(ch)nfdPut(d,r)}
function nfdTranslate(day,done,sk){const r=nfdDay(day,sk),miss=r.w.filter(x=>!x.pl);if(!miss.length){done&&done();return}
  loadSlownik(()=>{const r2=nfdDay(day,sk);let ch=false;r2.w.forEach(x=>{if(x.pl)return;const t=dictLookup(x.ru);if(t){x.pl=String(t.pl).slice(0,120);x.ru=t.ru;ch=true}});if(ch)nfdPut(day,r2,sk);
    const rest=r2.w.filter(x=>!x.pl);if(!rest.length||!isOnline()){done&&done();return}let n=rest.length;
    rest.forEach(x=>netTranslate(x.ru,t=>{if(t){const r3=nfdDay(day,sk),y=r3.w.find(z=>z.k===x.k&&z.a===x.a);if(y&&!y.pl){y.pl=String(t).slice(0,120);nfdPut(day,r3,sk)}}if(!--n)done&&done()},{best:true}))})}
const nfdKeys=r=>[...new Set(r.w.map(x=>ckey(x)))];
/* null – tego dnia nie oznaczono żadnego słowa (wtedy Newsy dnia zalicza przeczytanie wszystkich) */
function nfDone(day){const r=nfdDay(day);if(!r.w.length)return null;const have=new Set([...(r.ok||[]),...(S.nfDone==="seen"?r.seen||[]:[])]);return nfdKeys(r).every(k=>have.has(k))}
const NF={};
function nfTopic(id){const day=+id.slice(3),sl=id[0]==="s",r=nfdDay(day,sl?"sfd":"nfd");if(!r.w.length)return null;const sig=id+"#"+r.w.map(x=>x.ru+"="+x.pl).join("|");if(NF[id]&&NF[id].sig===sig)return NF[id];
  const lbl=day===DAY()?"dzisiaj":dayDate(day).toLocaleDateString("pl-PL",{day:"numeric",month:"short"});
  NF[id]={id,group:"Na dziś",ru:sl?"Fiszki ze słuchania":"Fiszki z newsów",pl:"Oznaczone słowa · "+lbl,only:"fiszki",sig,words:[{h:sl?"Ze słuchania dnia":"Z newsów dnia",groups:[{t:(sl?"Oznaczone ☆ w słuchaniu · ":"Oznaczone ☆ w newsach · ")+lbl,items:r.w.map(x=>[x.ru,x.pl||"(brak tłumaczenia)"])}]}],ctxList:r.w.map(x=>x.s).filter(Boolean)};
  CTX_S=null;if(typeof CTX_C!=="undefined"&&CTX_C.clear)CTX_C.clear();return NF[id]}
function nfJudge(c,yes){const day=+T.id.slice(3),sk=T.id[0]==="s"?"sfd":"nfd",r=nfdDay(day,sk),k=ckey(c);r.seen=[...new Set([...(r.seen||[]),k])];if(yes)r.ok=[...new Set([...(r.ok||[]),k])];nfdPut(day,r,sk);
  if(sk==="nfd"&&day<DAY()&&nfDone(day))histLate(day,L=>{L.nf=1});try{checkDay()}catch(e){}}
/* przycisk fiszek z oznaczonych słów (Newsy dnia i kalendarz) */
function nfRow(day,sk){const sl=sk==="sfd",r=nfdDay(day,sk),n=nfdKeys(r).length,ok=new Set(r.ok||[]),k=nfdKeys(r).filter(x=>ok.has(x)).length,dn=n&&nfdKeys(r).every(x=>new Set([...(r.ok||[]),...(S.nfDone==="seen"?r.seen||[]:[])]).has(x)),lb=sl?"Fiszki ze słuchania dnia":"Fiszki z newsów dnia";
  if(!n)return `<div class="ios-list nfrow"><div class="irow static hasic">${sq("star","#E09A00")}<span class="lb">${lb}<small>Oznacz ☆ słowa w ${sl?"tekście newsa":"artykułach"} – zrobią się z nich fiszki.</small></span></div></div>`;
  return `<div class="ios-list nfrow"><button type="button" class="irow hasic" data-${sl?"sf":"nf"}="${day}">${sq("cards","#E09A00")}<span class="lb">${lb}<small>${n} ${plural(n,"słowo","słowa","słów")} · ${k} z ${n} umiesz${dn?" · zrobione":""}</small></span>${dn?`<span class="dwok nfok">${icon("check")}</span>`:""}${icon("chev","chv")}</button></div>`}
function wMarkSet(id,w,on){const m=store.get("wmarks",{}),s=new Set(Array.isArray(m[id])?m[id]:[]),k=wkey(w);on?s.add(k):s.delete(k);m[id]=[...s];if(!m[id].length)delete m[id];store.set("wmarks",m)}
function applyMarks(root,id){if(!root||id==null)return;const ms=wMarks(id);root.querySelectorAll(".tw").forEach(t=>t.classList.toggle("mk",ms.has(wkey(t.textContent))))}
/* 8.43: słowa w zadaniach dnia (Odmiana, historia dnia) – stuknięcie otwiera tłumaczenie i „Do fiszek”, jak w newsach */
const TWA_RE=/[А-Яа-яЁё\u0301]+(?:-[А-Яа-яЁё\u0301]+)*/g,TWA_T=/[А-Яа-яЁё]/;
function ruTap(root,src){if(!root)return;
  root.querySelectorAll('[lang="ru"]').forEach(el=>{if(el.closest("button,.kopts")||el.querySelector(".tw,input,button,textarea"))return;
    const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),ns=[];while(w.nextNode())ns.push(w.currentNode);
    ns.forEach(n=>{const t=n.nodeValue;if(!TWA_T.test(t))return;const box=document.createElement("span");box.innerHTML=esc(t).replace(TWA_RE,m=>`<span class="tw">${m}</span>`);n.replaceWith(...box.childNodes)})});
  root.classList.add("rutap");root.dataset.src=src}
document.addEventListener("click",e=>{const w=e.target.closest(".rutap .tw");if(!w)return;const r=w.closest(".rutap"),q=w.closest(".q,.odhint,.lb,p")||w.parentElement;
  document.querySelectorAll(".tw.on").forEach(t=>t.classList.remove("on"));w.classList.add("on");
  const sent=q?stripAcc([...q.childNodes].filter(n=>!(n.classList&&n.classList.contains("n"))).map(n=>n.textContent).join("")).replace(/\s+/g," ").trim():"";
  newsWordPop(stripAcc(w.textContent),sent,{src:r.dataset.src||"Zadania dnia"},w)});
function newsWordPop(word,sentence,art,tapped){
  const marked=art&&art.id!=null&&wMarks(art.id).has(wkey(word));
  const o=sheet(`<div class="wpop">${art&&art.id!=null?`<button type="button" class="wmark" id="nwmark" aria-pressed="${marked}" aria-label="Oznacz słowo na stałe" title="Oznacz na stałe">${icon("star")}<span>${marked?"Oznaczone":"Oznacz"}</span></button>`:""}<p class="pw" lang="ru">${ruH(word)} ${sayBtn(word)}</p><div id="nwres"><p class="pm none">Szukam…</p></div>
    <div class="nwlinks"><button type="button" class="btn small" data-ext="wiki"${isOnline()?"":" disabled"}>Wikisłownik</button><button type="button" class="btn small" data-ext="gt"${isOnline()?"":" disabled"}>Tłumacz Google</button><button type="button" class="btn small" id="nwsent"${isOnline()||trCached(sentence.slice(0,480))?"":" disabled"}>Przetłumacz zdanie</button>${isOnline()?"":`<p class="offnote">${icon("cloudoff","inl")} Bez internetu: Wikisłownik, Tłumacz Google i tłumaczenie nowych zdań są niedostępne. Słowa tłumaczy słownik w aplikacji.</p>`}</div>
    <p class="nwsent" id="nwsentpl" hidden></p>
    <div class="acts"><button type="button" class="btn" data-close>Zamknij</button><button type="button" class="btn primary" id="nwadd" disabled>${icon("plus")}<span>Do fiszek</span></button></div></div>`,art&&art.id!=null?"Słowo z artykułu":"Słowo",true);
  /* po zamknięciu okienka podświetlenie słowa gaśnie przez 2 s */
  if(tapped){const mo=new MutationObserver(()=>{if(o.classList.contains("closing")||!o.isConnected){tapped.classList.remove("on");mo.disconnect()}});mo.observe(o,{attributes:true});}
  o.addEventListener("click",e=>{const m=e.target.closest("#nwmark");if(!m||!art||art.id==null)return;e.stopPropagation();const on=m.getAttribute("aria-pressed")!=="true";
    wMarkSet(art.id,word,on);nfdMark(art,word,sentence,on,res);m.setAttribute("aria-pressed",on);m.querySelector("span").textContent=on?"Oznaczone":"Oznacz";buzz(on?[8,30,8]:6);
    applyMarks(tapped&&tapped.closest(".dyread,.slorig")||document,art.id);toast(on?"Słowo oznaczone na stałe":"Oznaczenie usunięte","info")},true);
  let res=null;
  const paint=()=>{const r=o.querySelector("#nwres"),add=o.querySelector("#nwadd");if(!r)return;
    const inD=newsDeck().some(x=>lowE(x.ru)===lowE(res&&res.ru||word));
    if(!res){r.innerHTML=`<p class="pm none">Nie znalazłem tłumaczenia. Sprawdź w Wikisłowniku albo w Tłumaczu Google.</p><input id="nwpl" class="wpl" type="text" placeholder="Polskie tłumaczenie (opcjonalnie)" autocomplete="off" aria-label="Tłumaczenie">`;add.disabled=false;return}
    nfdFill(art,word,res);
    const from=res.from==="app"?`ze słówek aplikacji${res.where?" – "+esc(res.where):""}`:res.from==="news"?"z Twojej talii „Z newsów”":res.from==="dict"?"Wikisłownik (offline)":res.from==="ai"?"tłumaczenie AI":`tłumaczenie maszynowe${res.pend?`<span class="aipend">AI poprawia…</span>`:""}`;
    r.innerHTML=`<p class="pm"><span lang="ru">${ruH(res.ru)}</span>${res.pos?` <small class="pos">${esc(res.pos)}</small>`:""} – ${esc(res.pl.length>160?res.pl.slice(0,157)+"…":res.pl)}</p><p class="nwfrom">${from}</p>
      ${inD?`<p class="indeck">${icon("check")}<span>Już jest w talii „Z newsów”</span></p>`:""}`;
    add.disabled=inD};
  const find=()=>{res=dictLookup(word);if(res){paint();return}
    if(SLOWNIK_ST<2){loadSlownik(()=>{res=dictLookup(word);if(res)paint();else net()});return}net()};
  const net=()=>{const r=o.querySelector("#nwres");if(r)r.innerHTML=`<p class="pm none">Tłumaczę…</p>`;
    netTranslate(word,(t,src,pend)=>{res=t?{ru:word.toLowerCase(),pl:t,from:src==="ai"?"ai":"net",pend}:null;paint()})};
  find();
  o.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
    if(b.disabled)return;
    if(b.dataset.ext){const w=res&&!isNetR(res)?stripAcc(res.ru):word.toLowerCase();
      openExt(b.dataset.ext==="wiki"?"https://pl.wiktionary.org/wiki/"+encodeURIComponent(w):"https://translate.google.com/?sl=ru&tl=pl&op=translate&text="+encodeURIComponent(sentence||word));return}
    if(b.id==="nwsent"){const p=o.querySelector("#nwsentpl");p.hidden=false;p.textContent="Tłumaczę…";
      netTranslate(sentence.slice(0,480),(t,src,pend)=>{p.innerHTML=t?`<span class="nwsl">${src==="ai"?"Zdanie · AI":"Zdanie"}</span>${esc(t)}${pend?`<span class="aipend">AI poprawia…</span>`:""}`:esc(isOnline()?"Nie udało się przetłumaczyć. Spróbuj „Tłumacz Google”.":"Brak internetu.")});return}
    if(b.id==="nwadd"){const inp=o.querySelector("#nwpl"),pl=res?res.pl:(inp&&inp.value||"").trim();
      const ru=res&&!isNetR(res)?res.ru:word.toLowerCase(),list=newsDeck();
      if(list.some(x=>lowE(x.ru)===lowE(ru))){toast("To słowo już jest w talii „Z newsów”","info");closeLocal();return}
      const nw={ru,pl:pl.length>120?pl.slice(0,117)+"…":pl,s:sentence.slice(0,300),t:art.src,d:DAY()};if(art.title)nw.at=String(art.title).slice(0,200);if(res&&res.pos)nw.pos=String(res.pos).slice(0,20);nw.k=ncatAuto(nw);
      list.unshift(nw);store.set("newsdeck",list);
      closeLocal();toast(`Dodano do fiszek · kategoria „${nw.k}”`)}})}
function syncTyping(sub){
  if(sub!=="runda"&&TY&&TY.isRunning()){if(TY.backToResult()){hpush("pisanie/runda");return}TY.closeRun()}
  if(sub!=="wyczysc")closeSheet();
  if(sub==="runda"&&!typing().isRunning()){typing().openRun()}
  else if(sub==="wyczysc"&&!$(".ovl:not(.closing)")){typing().clearSheet(sheet)}
  const sw=$(".twsw"),bl=$("#back span");if(sw)sw.hidden=!!sub&&sub!=="runda"&&sub!=="wyczysc";if(bl)bl.textContent=(sub==="opcje"||sub==="statystyki")?"Pisanie":"Gry";
  if(!sub||sub==="opcje"||sub==="statystyki"){const r=$("#typing");if(r&&!$(".ovl:not(.closing)")){typing().render(r,sub==="opcje"?"opts":sub==="statystyki"?"stats":undefined);scrollTo(0,0)}}
}


/* ======================================================================
   6.0 – dźwięki, seria trafień, aktywność dnia, seria dni 🔥,
   świętowanie (konfetti), menu ⋯ i opisy pod ⓘ
   ====================================================================== */
/* --- kolor akcentu --- */
const ACCENTS=[["av","Atrament","#2747B8","#8EA6FF"]];
function applyAccent(){const a=ACCENTS[0],r=document.documentElement;r.dataset.acc=a[0];r.style.setProperty("--acc",a[2]);r.style.setProperty("--acc-d",a[3])}
applyAccent();

/* --- dźwięki: krótkie, delikatne tony syntezowane na miejscu (bez plików) --- */
let AC=null;
function actx(){if(!AC){try{const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}catch(e){}}if(AC&&AC.state==="suspended")try{AC.resume()}catch(e){}return AC}
function tone(f,at,dur,type,vol,slide){const c=actx();if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();
  o.type=type||"sine";o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(slide,t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol||.08,t+.006);g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g);g.connect(sOut(c));o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.02)}
/* 10.1 „papier i pióro”: szum o fakturze papieru (włókna = wolno zmienna amplituda), przez filtr pasmowy i wspólną szynę */
const NZ={};
function paperBuf(c,dur,grain,atk){const key=dur+"_"+grain+"_"+atk+"_"+c.sampleRate;if(NZ[key])return NZ[key];const R=c.sampleRate,n=Math.floor(R*dur),b=c.createBuffer(1,n,R),d=b.getChannelData(0);
  let fib=0;for(let i=0;i<n;i++){const x=i/n;if(i%Math.max(1,Math.floor(R/900))===0)fib=.55+.45*Math.random();
    const env=Math.min(1,x/atk)*Math.pow(1-x,2);d[i]=(Math.random()*2-1)*env*(grain?fib:1)}
  return NZ[key]=b}
function noise(at,dur,vol,f1,f2,q,atk){const c=actx();if(!c)return;const t=c.currentTime+(at||0),s=c.createBufferSource(),bp=c.createBiquadFilter(),g=c.createGain();
  s.buffer=paperBuf(c,dur,dur>.05?1:0,atk||(dur>.05?.18:.08));bp.type="bandpass";bp.Q.value=q||1.2;bp.frequency.setValueAtTime(f1,t);if(f2&&f2!==f1)bp.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t);s.connect(bp);bp.connect(g);g.connect(sOut(c));s.onended=()=>{s.disconnect();bp.disconnect();g.disconnect()};s.start(t)}
/* stuknięcie ołówka: 10 ms szumu, pasmo ~4 kHz, Q 3 */
const pencil=(at,vol,f)=>noise(at,.011,vol,f||4200,f||4200,3);
/* „ptaszek” ołówkiem: dwa krótkie pociągnięcia grafitu po papierze */
const tick=(at,vol)=>{noise(at,.035,vol,2600,4600,2.2,.25);noise((at||0)+.04,.06,vol*.8,4800,3000,2.2,.2)};
/* 7.9: miękki, przyjemny dźwięk obracania fiszki – szum kartki, ciepłe „tup” i cichy dzwoneczek (przód i tył różnią się wysokością) */
/* 7.13 – „Bańka”: miękki pop; na odwrocie wyżej, przy powrocie niżej (ton ×0,84) */
const POPBUF={};
function popBuf(c,back){const kk=typeof back==="number"?back:(back?.84:1),key="k"+kk+"_"+c.sampleRate;if(POPBUF[key])return POPBUF[key];
  const R=c.sampleRate,k=kk,f0=320*k,f1=720*k,sw=.012,dur=.085,n=Math.floor(R*dur),d=new Float32Array(n);let ph=0,pk=0;
  for(let i=0;i<n;i++){const t=i/R,f=f1+(f0-f1)*Math.exp(-t/sw);ph+=2*Math.PI*f/R;
    let v=Math.sin(ph)+.12*Math.sin(ph*2)*Math.exp(-t/(dur*.18));v*=Math.min(1,t/.002)*Math.exp(-t/(dur*.28));
    const fe=n-i,fk=Math.floor(R*.008);if(fe<fk)v*=fe/fk;d[i]=v}
  const buf=c.createBuffer(1,n,R),o=buf.getChannelData(0);
  for(let i=0;i<n;i++){o[i]=((d[i-1]||0)+d[i]+(d[i+1]||0))/3;pk=Math.max(pk,Math.abs(o[i]))}
  const g=Math.pow(10,(back?-12:-11)/20)*.8/(pk||1);for(let i=0;i<n;i++)o[i]*=g;
  return POPBUF[key]=buf}
function orbPop(k){if(S.sound===false)return;try{const c=actx();if(!c)return;const s=c.createBufferSource(),g=c.createGain();g.gain.value=.85;s.buffer=popBuf(c,k);s.connect(g);g.connect(bus(c));s.start(c.currentTime+.003)}catch(e){}}
/* 8.7: szklana nuta zderzenia kółek – każde kółko inna nuta akordu (pentatonika), głośność od siły uderzenia */
/* krótkie podświetlenie elementu – przez Web Animations, żeby nie restartować jego własnych animacji CSS */
/* uderzenie kółka: kropla atramentu – cienki obrys w kolorze atramentu rozchodzi się i blednie */
function flash(el){try{if(el._fl)el._fl.cancel();el._fl=el.animate([{outline:"2.5px solid color-mix(in srgb,var(--accent) 70%,transparent)",outlineOffset:"-1px"},{outline:"1.5px solid color-mix(in srgb,var(--accent) 28%,transparent)",outlineOffset:"9px",offset:.55},{outline:"1px solid color-mix(in srgb,var(--accent) 0%,transparent)",outlineOffset:"16px"}],{duration:reduceMotion()?1:620,easing:"cubic-bezier(.23,1,.32,1)"})}catch(e){}}
/* każdy poziom menu ma swoją melodię (pentatonika w innej tonacji) */
const MELS=[[293.66,369.99,440,493.88,587.33,739.99,880,987.77],   /* start – D-dur (oktawę niżej, ciszej) */
  [523.25,659.26,783.99,880,1046.5,1174.66,1318.51,1567.98],             /* Studia / Nauka / Pliki – C-dur */
  [440,523.25,587.33,659.26,783.99,880,1046.5,1174.66],                 /* sekcje – a-moll */
  [698.46,783.99,880,1046.5,1174.66,1396.91,1567.98,1760],              /* kierunki – F-dur */
  [622.25,698.46,783.99,932.33,1046.5,1244.51,1396.91,1567.98]];        /* podgrupy – Es-dur */
const melFor=lv=>MELS[Math.max(0,Math.min(MELS.length-1,lv|0))];
/* uderzenie kółka: stuk ołówka o blat – krótki szum z drewnianym „ciałem”; wysokość ciała idzie za nutą melodii */
function tapF(f,v){if(S.sound===false)return;try{const c=actx();if(!c)return;const t=c.currentTime+.002,vol=Math.max(.02,Math.min(.11,.02+v*.06));
  noise(.002,.022,vol*1.6,2600,1500,1.4,.03);
  let b=f;while(b>380)b/=2;while(b<170)b*=2;
  const o=c.createOscillator(),g=c.createGain();o.type="triangle";o.frequency.setValueAtTime(b*1.25,t);o.frequency.exponentialRampToValueAtTime(b,t+.03);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+.07);
  o.connect(g);g.connect(bus(c));o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+.09)}catch(e){}}
/* 8.66: dźwięki – miękkie, krótkie, dotykowe: wspólna szyna (lekki kompresor i ciepły filtr), marimba z miękką pałeczką, bańka przy stuknięciu */
let BUS=null;
function bus(c){if(BUS&&BUS.context===c)return BUS;const cm=c.createDynamicsCompressor(),lp=c.createBiquadFilter();
  cm.threshold.value=-20;cm.knee.value=18;cm.ratio.value=3;cm.attack.value=.003;cm.release.value=.18;lp.type="lowpass";lp.frequency.value=7500;lp.Q.value=.5;
  cm.connect(lp);lp.connect(c.destination);return BUS=cm}
/* ciepła nuta (filcowe pianino): sinus podstawowy z lekkim opadem wysokości przy ataku, cicha oktawa i krótki alikwot */
function mar(f,at,vol,dur){const c=actx();if(!c)return;const t=c.currentTime+(at||0)+.004,D=dur||.5,out=sOut(c);
  [[1,1,D],[2,.16,D*.35],[3.98,.05,D*.1]].forEach(([m,a,d])=>{if(f*m>9000)return;const o=c.createOscillator(),g=c.createGain();o.type="sine";
    o.frequency.setValueAtTime(f*m*1.012,t);o.frequency.exponentialRampToValueAtTime(f*m,t+.035);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol*a,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(out);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+d+.03)})}
/* tło akordu: ciche sinusy z łagodnym wejściem */
function pad(fs,at,vol,dur){const c=actx();if(!c)return;const t=c.currentTime+(at||0),out=sOut(c);
  fs.forEach(f=>{const o=c.createOscillator(),g=c.createGain();o.type="sine";o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+dur);o.connect(g);g.connect(out);o.onended=()=>{o.disconnect();g.disconnect()};o.start(t);o.stop(t+dur+.05)})}
const SCALE=[1046.5,1174.66,1318.51,1567.98,1760,2093,2349.32,2637.02];   /* C-dur pentatonika od C6 */
/* 10.8: jeden dźwięk naraz – każdy efekt gra przez własny „głos”; nowy, co najmniej tak samo ważny, wycisza poprzedni w 50 ms,
   mniej ważny tuż po ważniejszym nie gra (stuknięcie nie zagłusza ptaszka ani akordu), ten sam dźwięk nie gra dwa razy pod rząd */
const SFX_P={tap:0,flip:1,swipe:1,no:2,ok:2,ring:2,badge:3,combo:3,stamp:3,done:4,gold:4};
const SND={k:"",t:-1e9,p:-1,g:null};let VOICE=null;
const sOut=c=>VOICE&&VOICE.context===c?VOICE:bus(c);
/* 10.1 „papier i pióro”: stuknięcie ołówka, szelest kartki, ptaszek przy dobrej odpowiedzi, cicha nuta przy złej, kartka + akord przy ukończeniu, pieczątka */
function sfx(k,n){if(S.sound===false)return;const now=performance.now(),p=SFX_P[k]||0,dt=now-SND.t;
  if(SND.k===k&&dt<90)return;if(p<SND.p&&dt<(SND.p>=3?900:SND.p>=2?320:160))return;
  try{const c=actx();if(!c)return;
  if(SND.g&&p>=SND.p&&dt<2500){const g=SND.g.gain,t=c.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(0,t+.05)}
  const v=c.createGain();v.connect(bus(c));VOICE=v;Object.assign(SND,{k,t:now,p,g:v});setTimeout(()=>{try{v.disconnect()}catch(e){}},3500);
  const up=Math.pow(2,Math.min(n||0,12)/12);
  if(k==="tap")pencil(0,.5);
  else if(k==="flip")noise(0,.15,.24,n?1500:1900,n?3200:4200,.9);
  else if(k==="swipe")noise(0,.2,.22,3800,1100,.8,.3);
  else if(k==="ok"){tick(0,.12);mar(659.25*up,.03,.1,.5);mar(987.77*up,.09,.075,.65)}
  else if(k==="no")mar(293.66,0,.08,.3);
  else if(k==="combo"){const b=Math.min(n||0,4);tick(0,.12);[0,1,2,3].forEach((x,i)=>mar(SCALE[Math.min(SCALE.length-1,x+b)]/2,.03+i*.06,.07,.55))}
  else if(k==="done"){noise(0,.22,.09,1400,3600,.9);[523.25,659.26,783.99,1046.5].forEach((f,i)=>mar(f,.1+i*.075,.09,.8));pad([261.63,392,659.26],.3,.018,1.6)}
  else if(k==="gold"){noise(0,.22,.09,1400,3600,.9);[523.25,659.26,783.99,1046.5,1318.51].forEach((f,i)=>mar(f,.1+i*.07,.085,.85));pad([261.63,392,523.25,659.26],.42,.02,2.1);mar(1567.98,.62,.05,1)}
  else if(k==="badge"){tick(0,.12);mar(783.99,.04,.08,.6);mar(1174.66,.11,.07,.75)}
  else if(k==="stamp"){tone(140,0,.13,"sine",.32,62);noise(0,.045,.3,900,1500,1.4,.05)}
  else if(k==="ring"){mar(1046.5,0,.07,.6);mar(1396.91,.11,.06,.8)}
}catch(e){}finally{VOICE=null}}
document.addEventListener("click",e=>{const b=e.target.closest("button,.irow,[role=button]");if(b&&!b.matches(".card,.flipcard")&&!b.closest(".judge,.kopts,.ktiles,.kline,.kpool")&&!b.disabled){const t0=performance.now();setTimeout(()=>{if(SND.t<t0)sfx("tap")},0)}},true);

/* --- aktywność dnia: c = słówka (fiszki, ćwiczenia), r = czytanie i słuchanie, w = pisanie --- */
function actLog(){const a=store.get("act",{});return a&&typeof a==="object"?a:{}}
function actDay(d){return Object.assign({c:0,r:0,w:0},actLog()[d==null?DAY():d]||{})}
function stats6(){const s=store.get("st6",{});return s&&typeof s==="object"?s:{}}
function stat6(k,v,max){const s=stats6();s[k]=max?Math.max(s[k]||0,v):(s[k]||0)+(v==null?1:v);store.set("st6",s);return s[k]}
function act(k,n){setTimeout(()=>{try{histSave()}catch(e){}},50);const d=DAY(),a=actLog(),cur=Object.assign({c:0,r:0,w:0},a[d]||{});cur[k]=(cur[k]||0)+(n||1);a[d]=cur;
  const ks=Object.keys(a).map(Number).sort((x,y)=>x-y);while(ks.length>400)delete a[ks.shift()];store.set("act",a);
  if(k==="c")stat6("cards");if(k==="w")stat6("write");
  try{checkDay()}catch(e){}}
/* --- zadania dnia: seria liczy się dopiero, gdy wszystkie są zrobione --- */
function dayTasks(){const d=DAY(),out=[];
  const ds=store.get("daily:set",null);if(S.streakFisz!==false)out.push({k:"fiszki",l:"Fiszki dnia",done:!!(ds&&ds.day===d&&Array.isArray(ds.keys)&&ds.keys.length&&Array.isArray(ds.done)&&ds.done.length>=ds.keys.length)});
  const od=store.get("odm",null);if(S.streakOdm!==false)out.push({k:"odm",l:"Odmiana dnia",done:!!(od&&od.day===d&&odmDone(od))});
  const nt=ndToday();if(S.streakNews!==false&&nt&&nt.list.length){const rd=store.get("nd:read",null),ids=rd&&rd.day===d?rd.ids:[],nf=nfDone(d);out.push({k:"newsy",l:"Newsy dnia",done:nf===null?nt.list.every(a=>ids.includes(a.id)):nf})}
  const sl=slToday();if(S.streakSluch&&sl&&sl.list.length){const sn=slNotes();out.push({k:"sluch",l:"Słuchanie dnia",done:sl.list.every(a=>sn[a.id]&&sn[a.id].r)})}
  return {items:out,n:out.filter(x=>x.done).length,all:out.length>0&&out.every(x=>x.done)}}
function checkDay(){try{histSave()}catch(e){}const t=dayTasks();if(!t.all)return;ntSync(true);const d=DAY(),h=store.get("streakdays",{});if(h[d])return;h[d]=1;store.set("streakdays",h);
  setTimeout(()=>{sfx("gold");confetti(true,["Зачёт","задания дня"]);toast("Wszystkie zadania dnia zrobione – seria "+streak6().n+" "+plural(streak6().n,"dzień","dni","dni"),"info")},600)}
/* --- seria dni 🔥: dzień się liczy, gdy coś zrobisz; jeden opuszczony dzień w tygodniu nie przerywa serii --- */
const wkOf=d=>Math.floor((d+3)/7);
function streak6(){const h=store.get("streakdays",{}),on=d=>!!h[d];
  const today=DAY();let d=on(today)?today:today-1,n=0;const frozen=new Set,used=new Set;
  for(let guard=0;guard<800;guard++){if(on(d)){n++;d--;continue}
    const w=wkOf(d);if(n>0&&!used.has(w)&&d<today&&on(d-1)){used.add(w);frozen.add(d);d--;continue}break}
  return {n,today:on(today),frozen,on}}

/* ======================================================================
   7.12 – PRZYPOMNIENIA (tylko Android): aplikacja układa teksty na najbliższe dni,
   telefon pokazuje je o wybranych godzinach – tylko gdy z zadań dnia coś zostało
   ====================================================================== */
const NTN=()=>window.AndroidNotif||null;
const ntSlots=()=>[1,2,3].map(i=>({i,on:S["ntOn"+i]!==false,t:String(S["ntT"+i]||"")})).filter(x=>x.on&&/^\d\d?:\d\d$/.test(x.t)).sort((a,b)=>ntMin(a.t)-ntMin(b.t));
const ntMin=t=>{const [h,m]=String(t).split(":").map(Number);return h*60+m};
const ntPhase=h=>h<5?"noc":h<11?"rano":h<17?"dzien":h<22?"wieczor":"noc";
const ntPhaseName=t=>({rano:"Rano",dzien:"W ciągu dnia",wieczor:"Wieczorem",noc:"Późnym wieczorem"})[ntPhase(Math.floor(ntMin(t)/60))];
function ntRow(i){const t=String(S["ntT"+i]||"08:00"),on=S["ntOn"+i]!==false;
  return `<div class="irow static ntrow"><span class="lb">${esc(ntPhaseName(t))}</span><input type="time" class="ntime" data-i="${i}" value="${esc(t)}"${on?"":" disabled"} aria-label="Godzina przypomnienia ${i}">
    <span class="switch" role="switch" tabindex="0" data-sw="ntOn${i}" aria-checked="${on}" aria-label="Przypomnienie ${i}"><span class="tr"></span></span></div>`}
function ntPermNote(){let p=1;try{p=NTN()?NTN().perm():1}catch(e){}
  if(S.notif&&p===0)return `<span id="ntperm">Telefon blokuje powiadomienia ze Slovo. <button type="button" class="lnk" data-act="perm">Zezwól na powiadomienia</button></span>`;
  return `<span id="ntperm">${S.notif?"Włączone. Przychodzą o godzinach poniżej.":"Wyłączone."}</span>`}
function ntAsk(orSettings){try{const n=NTN();if(n){if(n.perm()===1)return;n.ask(!!orSettings);setTimeout(()=>{const f=$("#ntperm");if(f)f.outerHTML=ntPermNote()},4000)}}catch(e){}}

/* --- pogoda dla Krakowa (Open-Meteo, bez klucza); prognoza w pamięci na 3 godziny --- */
const WX_URL="https://api.open-meteo.com/v1/forecast?latitude=50.06&longitude=19.94&hourly=temperature_2m,weather_code,precipitation_probability&timezone=Europe%2FWarsaw&forecast_days=7";
let WX_BUSY=false;
function wxRefresh(){if(!NTN()||!S.notif||!S.ntWeather||WX_BUSY||!isOnline())return;const w=store.get("wx",null);if(w&&Date.now()-w.at<3*36e5)return;
  WX_BUSY=true;xhrRaw(WX_URL,t=>{WX_BUSY=false;if(!t)return;try{const j=JSON.parse(t),H=j.hourly,h={};
    H.time.forEach((k,i)=>{h[k.slice(0,13)]=[Math.round(H.temperature_2m[i]),H.weather_code[i],H.precipitation_probability?H.precipitation_probability[i]:null]});
    store.set("wx",{at:Date.now(),h});ntSync(true)}catch(e){}})}
function wxAt(Y,M,D,hh){const w=store.get("wx",null);if(!w||!w.h||Date.now()-w.at>36*36e5||new Date(Y,M,D,hh).getTime()-w.at>48*36e5)return null;/* tylko świeża prognoza na najbliższe 2 doby – inaczej powiadomienie nie wspomina o pogodzie */const p=n=>String(n).padStart(2,"0");return w.h[`${Y}-${p(M+1)}-${p(D)}T${p(hh)}`]||null}
/* kod pogody → rodzaj + słówko */
function wxKind(c,temp){c=+c;
  if(c>=95)return {k:"burza",ru:"гроза",pl:"burza"};
  if((c>=71&&c<=77)||c===85||c===86)return {k:"snieg",ru:"снег",pl:"śnieg"};
  if((c>=51&&c<=67)||(c>=80&&c<=82))return {k:"deszcz",ru:"дождь",pl:"deszcz"};
  if(c===45||c===48)return {k:"mgla",ru:"туман",pl:"mgła"};
  if(c<=1)return temp<=0?{k:"mroz",ru:"мороз",pl:"mróz"}:temp>=25?{k:"upal",ru:"жара",pl:"upał"}:{k:"slonce",ru:"солнце",pl:"słońce"};
  return temp<=0?{k:"mroz",ru:"мороз",pl:"mróz"}:{k:"chmury",ru:"облачно",pl:"pochmurno"}}

const NT_NAME={fiszki:"fiszki",odm:"odmiana",newsy:"newsy",sluch:"słuchanie"};
const ntList=a=>{const n=a.map(k=>NT_NAME[k]||k);return n.length<2?n.join(""):n.slice(0,-1).join(", ")+" i "+n[n.length-1]};
const noAcc=s=>String(s||"").replace(/́/g,"");

/* 8.33: treści w data/powiadomienia.js (wczytywane dopiero, gdy są potrzebne).
   Każda lista jest tasowana stałym ziarnem i czytana po kolei – dzień po dniu – więc nic się nie powtarza, dopóki lista się nie skończy.
   Tekst dopasowuje się do sytuacji: pogoda tylko z aktualnej prognozy, seria tylko gdy jest, słowo tylko gdy jest, powrót po przerwie itd. */
let NTD=window.SLOVO_NT||null;
function loadNt(cb){if(NTD){cb();return}const s=document.createElement("script");s.src=dataBase()+"powiadomienia.js";
  s.onload=()=>{NTD=window.SLOVO_NT||null;cb()};s.onerror=()=>cb();document.head.appendChild(s)}
const NT_PERM={};
function ntAt(key,list,i){const n=list.length;if(!n)return "";let p=NT_PERM[key+n];
  if(!p){p=NT_PERM[key+n]=[...Array(n).keys()];let h=2166136261;for(const ch of key)h=Math.imul(h^ch.charCodeAt(0),16777619);
    for(let j=n-1;j>0;j--){h=Math.imul(h^(h>>>15),2246822507)^Math.imul(h^(h>>>13),3266489909);const r=(h>>>0)%(j+1);[p[j],p[r]]=[p[r],p[j]]}}
  return list[p[((i%n)+n)%n]]}
const ntFill=(t,o)=>String(t).replace(/\{(\w)\}/g,(_,k)=>o[k]!=null?o[k]:"");
const ntDays=n=>n===1?"1 dzień":n+" dni";
/* rodzaje dodatku: 0 przysłowie, 1 ciekawostka, 2 słowo i seria – tylko włączone */
const ntKinds=()=>[S.ntProv!==false?0:-1,S.ntFact!==false?1:-1,2].filter(x=>x>=0);
/* jeden tekst: d – numer dnia, hh – godzina, k – ile dni od dziś, ctx – stan zadań, o – {ix: numer w porze dnia, kind: 0 przysłowie / 1 ciekawostka / 2 słowo i seria} */
function ntText(d,hh,mm,k,ctx,o){const N=NTD;if(!N)return {ti:"Slovo",b:"Zadania dnia czekają."};
  o=o||{ix:d,kind:d%3};const base=new Date(d*864e5),wd=base.getUTCDay(),ph=ntPhase(hh);
  const w=S.ntWeather?wxAt(base.getUTCFullYear(),base.getUTCMonth(),base.getUTCDate(),hh):null,wk=w?wxKind(w[1],w[0]):null;
  const left=ctx.left,tot=ctx.total,done=tot-left.length,L=ntList(left),b=[];
  /* tytuł */
  let ti=ntAt("T"+ph,N.T[ph],o.ix);
  if(ph==="rano"&&o.ix%2===0){if(wd===1)ti=ntAt("pn",N.pn,d/7|0);else if(wd===5)ti=ntAt("pt",N.pt,d/7|0);else if(wd===6||wd===0)ti=ntAt("wk",N.wk,(d/7|0)*2+(wd===0?1:0))}
  /* pogoda: nie w każdym powiadomieniu (zawsze przy burzy i śniegu), za każdym razem inne zdanie */
  const wOn=wk&&(wk.k==="burza"||wk.k==="snieg"||(o.ix+o.kind)%2===0);
  const g=o.g!=null?o.g:o.ix,ev=wk&&wk.k==="mroz"?4:2;if(wOn&&N.WT&&N.WT[wk.k]&&g%ev===0)ti=ntAt("WT"+wk.k,N.WT[wk.k],g/ev|0);
  if(k>=2&&!o.si)ti=ntFill(ntAt("back",N.back,d),{n:k===2?"wczoraj":(k-1)+" dni"});
  if(ph!=="rano"&&left.length===1&&k===0)ti=ntFill(ntAt("one",N.one,o.ix),{x:L});
  /* pogoda – tylko gdy jest aktualna prognoza na tę godzinę */
  if(wOn&&N.W){const k=wk.k==="slonce"&&(ph==="wieczor"||ph==="noc")?"slonceNoc":wk.k,L2=N.W[k]||N.W.chmury;
    b.push(ntFill(ntAt("W"+k,L2,o.ix*3+(o.si||0)),{t:w[0]+"°C"}))}
  /* zadania */
  if(tot){if(k>=2)b.push(ntFill(ntAt("tb",N.tb,o.ix),{l:L}));
    else if(k===0&&left.length===1)b.push(ntFill(ntAt("t1",N.t1,o.ix),{l:L}));
    else if(k===0&&done>0)b.push(ntFill(ntAt("tN",N.tN,o.ix),{d:done,n:tot,l:L}));
    else b.push(ntFill(ntAt("t0",N.t0,o.ix),{l:L}))}
  /* dodatek: przysłowie, ciekawostka albo słowo i seria – na zmianę między porami, bez powtórek */
  const sn=k===0?ctx.streak:(k===1&&ctx.streakToday?ctx.streak:0),c=o.cnt!=null?o.cnt:d;
  if(o.kind===0&&N.P.length){const [ru,pl]=ntAt("P",N.P,c);b.push(`🗣️ «${ru}» – ${pl}`)}
  else if(o.kind===1&&N.F.length){const akt=S.ntAkt!==false&&N.A&&N.A.length&&(!N.Ado||d<Math.floor(Date.parse(N.Ado)/864e5));
    b.push(akt&&c%4===3?"📈 "+ntAt("A",N.A,c>>2):"💡 "+ntAt("F",N.F,akt?c-(c>>2)-1:c))}
  else{if(S.ntWord&&ctx.word)b.push(`Słowo dnia: ${noAcc(ctx.word.ru)} – ${String(ctx.word.pl).replace(/\s*\([^)]*\)/g,"").trim()}.`);
    if(sn>0)b.push(ntFill(ntAt("s1",N.s1,c),{n:ntDays(sn)}));else if(k>=2)b.push(ntAt("s0",N.s0,c))}
  if(o.kind!==2&&sn>1&&(ph==="wieczor"||ph==="noc"))b.push(ntFill(ntAt("s1",N.s1,c+1),{n:ntDays(sn)}));
  return {ti,b:b.join(" ")}}

/* 8.1: słowo dnia – krótkie (najwyżej 2 wyrazy, do 20 liter, krótkie tłumaczenie); szukane od miejsca dnia dalej */
function wordPick(list,start){const n=list.length;if(!n)return null;const short=c=>{if(!c||!c.ru||!c.pl)return false;const r=stripAcc(String(c.ru)).trim();return r.split(/\s+/).length<=2&&r.length<=20&&String(c.pl).length<=40};
  for(let i=0;i<n;i++){const c=list[(start+i)%n];if(short(c))return c}return list[start%n]}
function ntWords(){try{const set=dailySet(),tot=set.cards.length,pool=dailyPool();
  return k=>{if(k===0&&tot)return wordPick(set.cards,DAY());if(!pool.length)return null;return wordPick(pool,(DAY()+k)*7919)}}catch(e){return ()=>null}}
function ntCtx(){const dt=dayTasks(),sk=streak6();
  return {dt,keys:dt.items.map(x=>x.k),left:dt.items.filter(x=>!x.done).map(x=>x.k),streak:sk.n,streakToday:sk.today}}
function ntBuild(){const out=[];if(!S.notif)return out;const slots=ntSlots();if(!slots.length)return out;
  const now=Date.now(),today=DAY(),c=ntCtx(),word=ntWords();if(!c.keys.length)return out;
  /* numer w porze dnia (dwie godziny „w ciągu dnia” = dwa różne tytuły) i rodzaj dodatku – stałe dla godziny, więc teksty się nie powtarzają */
  const KINDS=ntKinds(),phs=slots.map(s=>ntPhase(Math.floor(ntMin(s.t)/60))),nPh=p=>phs.filter(x=>x===p).length,jPh=i=>phs.slice(0,i).filter(x=>x===phs[i]).length,n=slots.length;
  for(let k=0;k<21;k++){const d=today+k;if(k===0&&c.dt.all)continue;
    const base=new Date(d*864e5),Y=base.getUTCFullYear(),M=base.getUTCMonth(),D=base.getUTCDate();
    slots.forEach((s,si)=>{const [hh,mm]=s.t.split(":").map(Number),t=new Date(Y,M,D,hh,mm).getTime();if(t<=now+3e4)return;
      const kind=KINDS[(d+si)%KINDS.length],o={ix:d*nPh(phs[si])+jPh(si),kind,cnt:Math.floor((d*n+si)/KINDS.length),si,g:d*n+si};
      const m=ntText(d,hh,mm,k,{left:k===0?c.left:c.keys,total:c.keys.length,streak:c.streak,streakToday:c.streakToday,word:word(k)},o);
      out.push({t,d:String(d),ti:m.ti,b:m.b})})}
  return out}
/* 8.33: dźwięk powiadomienia – podgląd w ustawieniach (ten sam plik co w Androidzie) */
const ntSnd=()=>["dzwonek","marimba","struna"].includes(S.ntSound)?S.ntSound:"dzwonek";
function ntSoundPlay(){try{const a=new Audio("audio/powiadomienia/slovo_"+ntSnd()+".ogg");a.volume=.9;a.play().catch(()=>{})}catch(e){}}
/* próbka do przycisku „Wyślij próbne” – za każdym razem inna */
function ntSample(){const n=new Date(),c=ntCtx(),word=ntWords(),hh=n.getHours(),i=(store.get("nt:test",0)||0)+1;store.set("nt:test",i);
  return ntText(DAY(),hh,n.getMinutes(),0,{left:c.left.length?c.left:c.keys,total:c.keys.length,streak:c.streak,streakToday:c.streakToday,word:word(0)},{ix:DAY()*3+i,kind:ntKinds()[i%ntKinds().length],cnt:DAY()+i})}
let NT_LAST=0;
function ntSync(force){const n=NTN();if(!n)return;if(!force&&Date.now()-NT_LAST<5000)return;NT_LAST=Date.now();
  if(!NTD){loadNt(()=>{if(NTD){NT_LAST=0;ntSync(true)}});return}
  try{if(n.setSound)n.setSound(ntSnd())}catch(e){}
  try{const c=dayTasks();if(c.all)n.setDayDone(String(DAY()));n.setEnabled(!!S.notif);n.setReminders(JSON.stringify(ntBuild()))}catch(e){}}
function ntInit(){const n=NTN();if(!n)return;try{n.foreground(!document.hidden)}catch(e){}
  document.addEventListener("visibilitychange",()=>{try{n.foreground(!document.hidden)}catch(e){}if(document.hidden)ntSync(true);else wxRefresh()});
  if(S.notif&&!store.get("nt:asked",false)){store.set("nt:asked",true);ntAsk(false)}
  ntSync(true);wxRefresh()}

/* ======================================================================
   7.22 – PŁYNNE PRZEWIJANIE (Android): spokojniejszy rzut palcem (~25% krócej),
   delikatniejsze „rozciąganie” na końcu listy (o połowę) i pasek przewijania do złapania
   ====================================================================== */
const SM={on:false,raf:0,v:0,off:0,thumb:null,hideT:0,drag:null};
const smMax=()=>Math.max(0,document.documentElement.scrollHeight-innerHeight);
const smTarget=()=>document.querySelector("#app .screen > main")||document.querySelector("#app .screen")||$("#app");
function smSkip(t){if(!t||!t.closest)return true;
  if(document.body.classList.contains("fzlock")||document.body.classList.contains("locked"))return true;
  if(t.closest("canvas,[contenteditable],.ovl,#full,.sheet,[data-noscroll],#sthumb,input[type=range]"))return true;
  {const f=t.closest("input,textarea,select");if(f&&document.activeElement===f)return true}
  /* element z własnym przewijaniem w pionie – zostaje zwykłe przewijanie */
  for(let n=t;n&&n!==document.body&&n!==document.documentElement;n=n.parentElement){const cs=getComputedStyle(n);
    if(/(auto|scroll)/.test(cs.overflowY)&&n.scrollHeight>n.clientHeight+2)return true}
  return smMax()<12}
function smSetOff(o){SM.off=o;const el=smTarget();if(!el)return;el.style.transform=o?`translate3d(0,${o.toFixed(1)}px,0)`:"";el.style.willChange=o?"transform":""}
/* gumka: im dalej, tym mocniejszy opór; połowa efektu systemowego */
const smBand=x=>{const h=innerHeight;return Math.sign(x)*(1-1/(Math.abs(x)*.55/h+1))*h*.35};
function smStop(){cancelAnimationFrame(SM.raf);SM.raf=0;SM.v=0}
function smSpringBack(){const o0=SM.off;if(!o0)return;const t0=performance.now(),D=200;
  const step=now=>{const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3);smSetOff(o0*(1-e));if(k<1)SM.raf=requestAnimationFrame(step);else{smSetOff(0);SM.raf=0}};SM.raf=requestAnimationFrame(step)}
function smBounce(v){const peak=Math.max(-28,Math.min(28,v*14)),t0=performance.now(),D=200;
  const step=now=>{const k=Math.min(1,(now-t0)/D);smSetOff(peak*Math.sin(Math.PI*k)*(1-k*.3));if(k<1)SM.raf=requestAnimationFrame(step);else{smSetOff(0);SM.raf=0}};SM.raf=requestAnimationFrame(step)}
/* bezwładność: prędkość w px/ms, wygaszanie wykładnicze */
function smFling(v){smStop();if(Math.abs(v)<.05)return;SM.v=v;let last=performance.now();const TAU=330;
  const step=now=>{const dt=Math.min(32,now-last);last=now;SM.v*=Math.exp(-dt/TAU);const y=scrollY+SM.v*dt,max=smMax();
    if(y<0||y>max){scrollTo(0,y<0?0:max);smBounce(SM.v<0?-SM.v:-SM.v);return}
    scrollTo(0,y);if(Math.abs(SM.v)>.02)SM.raf=requestAnimationFrame(step);else SM.raf=0};
  SM.raf=requestAnimationFrame(step)}
function smInit(){if(SM.on||!/Android/i.test(navigator.userAgent)||!("ontouchstart"in window))return;SM.on=true;
  document.documentElement.classList.add("smscroll");
  let g=null;
  document.addEventListener("touchstart",e=>{const wasMoving=SM.raf&&Math.abs(SM.v)>.3;smStop();if(SM.off)smSetOff(0);
    if(e.touches.length!==1||smSkip(e.target)){g=null;return}
    if(wasMoving)SM.block=Date.now();const t=e.touches[0];g={x:t.clientX,y:t.clientY,ly:t.clientY,axis:null,over:0,pts:[[e.timeStamp,t.clientY]]};
    },{passive:true});
  document.addEventListener("click",e=>{if(SM.block&&Date.now()-SM.block<450){SM.block=0;e.preventDefault();e.stopPropagation()}},true);
  document.addEventListener("touchmove",e=>{if(!g||e.touches.length!==1)return;const t=e.touches[0];
    if(!g.axis){const dx=Math.abs(t.clientX-g.x),dy=Math.abs(t.clientY-g.y);if(dx<4&&dy<4)return;g.axis=dy>=dx?"y":"x";if(g.axis==="x"){g=null;return}}
    if(!e.cancelable){g=null;return}
    e.preventDefault();const d=t.clientY-g.ly;g.ly=t.clientY;g.pts.push([e.timeStamp,t.clientY]);if(g.pts.length>8)g.pts.shift();
    const max=smMax();
    if(g.over){g.over+=d;if(Math.sign(g.over)!==Math.sign(g.over-d)&&g.over-d!==0){g.over=0;smSetOff(0)}else{smSetOff(smBand(g.over));return}}
    const y=scrollY-d;
    if(y<0){scrollTo(0,0);g.over=-y;smSetOff(smBand(g.over))}
    else if(y>max){scrollTo(0,max);g.over=-(y-max);smSetOff(smBand(g.over))}
    else scrollTo(0,y)},{passive:false});
  const end=e=>{if(!g)return;const gg=g;g=null;if(!gg.axis)return;
    if(gg.over||SM.off){smSpringBack();return}
    const p=gg.pts,now=p[p.length-1][0];let i=p.length-1;while(i>0&&now-p[i-1][0]<90)i--;
    const dt=now-p[i][0],dy=p[p.length-1][1]-p[i][1];
    if(dt>0&&e.timeStamp-now<60)smFling(-dy/dt*.75)};
  document.addEventListener("touchend",end,{passive:true});document.addEventListener("touchcancel",end,{passive:true});
  /* zmiana ekranu – bez resztek gumki i rozpędu */
  addEventListener("hashchange",()=>{smStop();smSetOff(0)});
  /* pasek przewijania, który da się złapać */
  const th=document.createElement("div");th.id="sthumb";th.setAttribute("aria-hidden","true");th.innerHTML="<i></i>";document.body.appendChild(th);SM.thumb=th;
  const place=()=>{const max=smMax(),vh=innerHeight;if(max<vh*.25){th.classList.remove("show");return false}
    const top=8,bot=8,track=vh-top-bot,h=Math.max(44,track*vh/(max+vh)),y=top+(track-h)*(scrollY/max);th.style.height=h+"px";th.style.transform=`translateY(${y}px)`;return true};
  const show=()=>{if(!place())return;th.classList.add("show");clearTimeout(SM.hideT);if(!SM.drag)SM.hideT=setTimeout(()=>th.classList.remove("show"),1300)};
  addEventListener("scroll",show,{passive:true});addEventListener("resize",place);
  th.addEventListener("touchstart",e=>{if(!th.classList.contains("show"))return;e.preventDefault();e.stopPropagation();smStop();
    const t=e.touches[0];SM.drag={y:t.clientY,s:scrollY};th.classList.add("drag","show");clearTimeout(SM.hideT)},{passive:false});
  th.addEventListener("touchmove",e=>{if(!SM.drag)return;e.preventDefault();e.stopPropagation();const t=e.touches[0],max=smMax(),vh=innerHeight,track=vh-16,h=parseFloat(th.style.height)||44;
    const ratio=max/Math.max(1,track-h);scrollTo(0,Math.max(0,Math.min(max,SM.drag.s+(t.clientY-SM.drag.y)*ratio)))},{passive:false});
  const tend=()=>{if(!SM.drag)return;SM.drag=null;th.classList.remove("drag");SM.hideT=setTimeout(()=>th.classList.remove("show"),1300)};
  th.addEventListener("touchend",tend);th.addEventListener("touchcancel",tend)}

/* ======================================================================
   7.34 – HISTORIA DNI, KALENDARZ, ŚWIEŻE NEWSY, ZAPISANE NEWSY
   ====================================================================== */
const DAYS_OPT=[7,14,30,60];
const histDays=()=>DAYS_OPT.includes(+S.histDays)?+S.histDays:30;
const calDays=()=>Math.min(histDays(),DAYS_OPT.includes(+S.calDays)?+S.calDays:30);
const dayDate=d=>new Date(d*864e5+new Date(d*864e5).getTimezoneOffset()*6e4);
const dayLong=d=>dayDate(d).toLocaleDateString("pl-PL",{weekday:"long",day:"numeric",month:"long"});
/* --- magazyn historii: IndexedDB (sklep „hist”), w razie braku – localStorage --- */
function histTx(mode,fn,cb){poolOpen(db=>{if(!db||!db.objectStoreNames.contains("hist")){const all=store.get("hist:ls",{});const r=fn(null,all);if(mode==="readwrite")store.set("hist:ls",all);cb&&cb(r);return}
  try{const tx=db.transaction("hist",mode),os=tx.objectStore("hist");let out;const rq=fn(os);if(rq&&"onsuccess"in rq)rq.onsuccess=()=>{out=rq.result};tx.oncomplete=()=>cb&&cb(out);tx.onerror=tx.onabort=()=>cb&&cb(null)}catch(e){cb&&cb(null)}})}
function histPut(rec,cb){histTx("readwrite",(os,ls)=>{if(os)return os.put(rec);ls[rec.day]=rec},cb)}
function histGet(day,cb){histTx("readonly",(os,ls)=>{if(os)return os.get(day);return ls[day]||null},r=>cb(r||null))}
function histAll(cb){histTx("readonly",(os,ls)=>{if(os)return os.getAll();return Object.values(ls)},r=>cb(Array.isArray(r)?r:[]))}
function histDelBefore(day,cb){histTx("readwrite",(os,ls)=>{if(os)return os.delete(IDBKeyRange.upperBound(day,true));Object.keys(ls).forEach(k=>{if(+k<day)delete ls[k]})},cb)}
/* zdjęcie dnia: zadania, liczniki, newsy (z oznaczeniami), słuchanie, fiszki, odmiana */
function histSnap(){const d=DAY(),dt=dayTasks(),sk=streak6(),rd=store.get("nd:read",null),rids=rd&&rd.day===d?rd.ids:[],nt=ndToday(),sl=slToday(),sn=slNotes();
  const rec={day:d,at:Date.now(),tasks:dt.items.map(x=>({k:x.k,l:x.l,done:!!x.done})),all:!!dt.all,streak:sk.n,act:actDay(d)};
  rec.news=(nt?nt.list:[]).map(a=>({id:a.id,src:a.src,title:a.title,pd:a.pd,link:a.link,paras:a.paras,read:rids.includes(a.id),mem:a.mem||0}));
  rec.sl=(sl?sl.list:[]).map(a=>({id:a.id,src:a.src,title:a.title,pd:a.pd,link:a.link,text:a.text,r:(sn[a.id]||{}).r||"",note:(sn[a.id]||{}).note||"",ink:slInks()[a.id]||null,ai:(sn[a.id]||{}).ai||""}));
  try{dailySet()}catch(e){}try{odmState()}catch(e){}
  try{const ds=store.get("daily:set",null);if(ds&&ds.day===d){const set=dailySet(),done=new Set(set.done||[]);rec.cards=set.cards.map(c=>({ru:c.ru,pl:c.pl,done:done.has(ckey(c))}))}}catch(e){}
  const od=store.get("odm",null);if(od&&od.day===d&&Array.isArray(od.items))rec.odm=od.items.map((it,i)=>({tpl:it.tpl,ans:it.ans,nom:it.nom,plw:it.plw,c:it.c,pl:it.pl,pltr:it.pltr,forms:it.forms,a:od.a[i]||null}));
  return rec}
let HS_T=0,HS_Q=0;
function histSave(force){const now=Date.now();if(!force&&now-HS_T<4000){if(!HS_Q)HS_Q=setTimeout(()=>{HS_Q=0;histSave(true)},4000);return}HS_T=now;
  try{const r=histSnap();if(r.tasks.length||r.news.length||r.sl.length||r.cards||r.odm)histPut(r)}catch(e){}}
/* sprzątanie przy starcie: historia starsza niż limit + nieużywane oznaczenia słów */
function histClean(cb){const cut=DAY()-histDays()+1;histDelBefore(cut,()=>histAll(all=>{
  const keep=new Set;all.forEach(r=>{(r.news||[]).forEach(a=>keep.add(a.id));(r.sl||[]).forEach(a=>keep.add(a.id))});
  savedList().forEach(x=>keep.add(x.id));const nt=ndToday(),sl=slToday();(nt?nt.list:[]).forEach(a=>keep.add(a.id));(sl?sl.list:[]).forEach(a=>keep.add(a.id));ndArchive().forEach(a=>keep.add(a.id));
  ["nfd","sfd"].forEach(sk=>{const nf=nfdAll(sk);let c2=false;Object.keys(nf).forEach(d=>{if(+d<cut){delete nf[d];c2=true}});if(c2)store.set(sk,nf)});
  const m=store.get("wmarks",{});let ch=false;Object.keys(m).forEach(k=>{if(!keep.has(k)&&!keep.has(+k)){delete m[k];ch=true}});if(ch)store.set("wmarks",m);cb&&cb()}))}

/* --- świeże newsy: z internetem zawsze najnowsze; zapas tylko za zgodą, gdy sieci nie ma --- */
const offOk=()=>!!store.get("nd:offok",false);
addEventListener("online",()=>{store.set("nd:offok",false);setTimeout(()=>freshen(()=>{try{if(VIEW==="daily"&&DY&&/^(newsy|sluch)?$/.test(DY.sub||""))dailySub(DY.sub)}catch(e){}}),1200)});
/* dziś są artykuły z zapasu, a jest internet → podmień nieprzeczytane na świeże (przeczytane zostają) */
function freshen(cb){if(!isOnline()){cb&&cb(false);return}let left=2,any=false;const fin=ch=>{if(ch)any=true;if(!--left)cb&&cb(any)};
  const nt=ndToday();if(nt&&nt.mem){const rd=store.get("nd:read",null),rids=rd&&rd.day===DAY()?rd.ids:[],keep=nt.list.filter(a=>rids.includes(a.id)),back=nt.list.filter(a=>!rids.includes(a.id));
    const tok={};const tm=setTimeout(()=>{tok.dead=true;fin(false)},12000);
    ndFetchNet(true,r=>{clearTimeout(tm);if(r==="new"){if(back.length)poolPut(back.map(a=>({id:a.id,src:a.src,link:a.link,title:a.title,pd:a.pd,paras:a.paras,got:a.mem||Date.now()})));fin(true)}else fin(false)},tok,keep)}else fin(false);
  const sl=slToday();if(sl&&sl.mem){const sn=slNotes(),keep=sl.list.filter(a=>sn[a.id]&&(sn[a.id].r||sn[a.id].note));
    const tok={};const tm=setTimeout(()=>{tok.dead=true;fin(false)},12000);
    slFetchNet(r=>{clearTimeout(tm);fin(r==="new")},tok,keep)}else fin(false)}
/* okienko: brak internetu – użyć zapisanych artykułów? */
function offlineAsk(kind,onUse,onRetry){const nm=kind==="sl"?"wiadomości do słuchania":"artykułów";
  const o=sheet(`<div class="offask">${icon("cloudoff")}<h3>${isOnline()?"Nie udało się połączyć":"Brak internetu"}</h3>
    <p>${isOnline()?"Serwery z newsami nie odpowiadają, więc nie mogę pobrać nowych "+nm+".":"Telefon nie ma dostępu do internetu, więc nie mogę pobrać nowych "+nm+"."} Możesz skorzystać z ${nm} zapisanych wcześniej w pamięci telefonu.</p>
    <p class="small" id="offpool"></p>
    <div class="acts"><button type="button" class="btn" id="offretry">${icon("reset")}<span>Spróbuj ponownie</span></button><button type="button" class="btn primary" id="offuse">Użyj zapisanych</button></div></div>`,"Brak internetu",true);
  poolInfo(i=>{const p=o.querySelector("#offpool");if(p)p.textContent=i.n?`W pamięci: ${i.n} ${plural(i.n,"artykuł","artykuły","artykułów")}.`:"Zapas w pamięci jest pusty. Uzupełni się, gdy wróci internet."});
  o.querySelector("#offuse").onclick=()=>{store.set("nd:offok",true);closeLocal();setTimeout(onUse,60)};
  o.querySelector("#offretry").onclick=()=>{closeLocal();setTimeout(onRetry,60)}}

/* --- zapas: raz dziennie przy starcie wymień najstarsze (na 4 dni) na świeże --- */
function poolRotate(cb){if(!isOnline()||store.get("pool:rot",0)===DAY()){cb&&cb();return}
  poolFill(true,4*poolPerDay(),ok=>{if(ok)store.set("pool:rot",DAY());cb&&cb()})}
/* kolejność przy starcie: najpierw newsy, potem zapas, na końcu sprzątanie historii */
function startupDaily(step,done){step=step||(()=>{});let cl=false,over=false;const end=()=>{if(over)return;over=true;done&&done()};
  setTimeout(()=>{if(!cl){cl=true;try{histClean()}catch(e){}}},20000);
  const clean=()=>{step(.9,"Porządkuję historię…");if(cl){end();return}cl=true;const t=setTimeout(end,3000);try{histClean(()=>{clearTimeout(t);end()})}catch(e){end()}};
  if(!isOnline()){clean();return}
  const pool=()=>{step(.66,"Uzupełniam zapas na offline…");poolRotate(clean)};
  const fresh=()=>{step(.5);freshen(()=>pool())};
  const full=()=>{step(.42,"Pobieram całe newsy…");slUpgradeAll(fresh)};
  const sl=()=>{step(.35,"Pobieram słuchanie…");if(!slToday())slRefresh(()=>full(),false);else full()};
  const news=()=>{step(.15,"Pobieram newsy…");if(!ndToday())ndRefresh(false,()=>sl(),false);else sl()};
  if(syncOn()){step(.1,"Synchronizuję z Google Drive…");syncStart(news)}else news()}

/* --- zapisane newsy (Moje pliki): nigdy nie znikają same --- */
function savedList(){const a=store.get("saved",[]);return Array.isArray(a)?a.filter(x=>x&&x.id!=null):[]}
const isSaved=(id,kind)=>savedList().some(x=>x.id===id&&x.kind===kind);
function saveArt(a,kind){if(isSaved(a.id,kind)){toast("To już jest w Moich plikach","info");return false}
  const l=savedList();l.unshift({id:a.id,kind,src:a.src,title:a.title,pd:a.pd||0,link:a.link||"",paras:kind==="news"?(a.paras||[]):undefined,text:kind==="sl"?(a.text||""):undefined,saved:Date.now()});
  store.set("saved",l);buzz([8,30,8]);sfx("ok");toast(kind==="sl"?"Zapisano w Moich plikach → Zapisane ze słuchania":"Zapisano w Moich plikach → Zapisane newsy");return true}
function saveBtn(a,kind){const ab=$(".appbar-in");if(!ab||!a)return;const old=$("#appsave");if(old)old.remove();const on=isSaved(a.id,kind);
  ab.insertAdjacentHTML("beforeend",`<button type="button" class="morebtn savebtn${on?" on":""}" id="appsave" aria-pressed="${on}" aria-label="${on?"Zapisane w Moich plikach":"Zapisz w Moich plikach"}" title="Zapisz w Moich plikach">${icon("save")}</button>`);
  $("#appsave").onclick=()=>{if(saveArt(a,kind)){const b=$("#appsave");if(b){b.classList.add("on","pop");b.setAttribute("aria-pressed","true");setTimeout(()=>b.classList.remove("pop"),520)}}}}
/* czytnik: tekst z oznaczeniami i stukaniem w słowa (historia i zapisane) */
function readerHTML(a,kind,extra){const sent=p=>p.split(/(?<=[.!?…»])\s+(?=[«„"А-ЯЁA-Z0-9—–-])/).map(s=>`<span class="sn">${tokHTML(s)}</span>`).join(" ");
  const paras=kind==="sl"?[a.text||""]:(a.paras||[]);
  return `<article class="dyread"><p class="s">${esc(a.src||"")}${a.pd?" · "+new Date(a.pd).toLocaleDateString("pl-PL",{day:"numeric",month:"long"}):""}${kind==="sl"?" · Słuchanie":""}</p>
    <h2 lang="ru" class="dyt">${tokHTML(a.title||"")}</h2><div class="ru dybody" lang="ru">${paras.map(p=>`<p>${sent(p)}</p>`).join("")}</div>${extra||""}
    ${a.link?`<p class="dysrc"><button type="button" class="btn text small" data-ext="${esc(a.link)}"${isOnline()?"":" disabled"}>Źródło: ${esc(a.src||"")} – ${isOnline()?"otwórz oryginał":"oryginał wymaga internetu"}</button></p>`:""}</article>`}
function readerBind(el,a,more){applyMarks(el,a.id);el.onclick=e=>{const x=e.target.closest("[data-ext]");if(x){if(!x.disabled)openExt(x.dataset.ext);return}
  if(more&&more(e))return;const w=e.target.closest(".tw");if(!w)return;const sn=w.closest(".sn,.dyt");
  document.querySelectorAll(".tw.on").forEach(t=>t.classList.remove("on"));w.classList.add("on");newsWordPop(stripAcc(w.textContent),sn?stripAcc(sn.textContent).trim():"",a,w)}}

/* przycisk „Poprzednie dni” na dole zadań dnia – starsze rzeczy są tylko w kalendarzu */
const histCalBtn=()=>`<div class="histcal"><button type="button" class="btn" data-cal>Poprzednie dni</button></div>`;
document.addEventListener("click",e=>{if(e.target.closest("[data-cal]")){e.stopPropagation();buzz(6);calOpen()}},true);
/* --- kalendarz --- */
function calOpen(){histAll(all=>{const have=new Map(all.map(r=>[r.day,r]));const today=DAY(),min=today-calDays()+1,sk=streak6();
  let mY=dayDate(today).getFullYear(),mM=dayDate(today).getMonth();
  const o=sheet(`<div class="calw"><div class="calhd"><button type="button" class="calnav" id="calp" aria-label="Poprzedni miesiąc">${icon("left")}</button><b id="calt"></b><button type="button" class="calnav" id="caln" aria-label="Następny miesiąc">${icon("right")}</button></div>
    <div class="calgrid calwd">${["Pn","Wt","Śr","Cz","Pt","So","Nd"].map(x=>`<span>${x}</span>`).join("")}</div><div class="calgrid" id="calg"></div>
    <div class="acts"><button type="button" class="btn" data-close>Zamknij</button></div></div>`,"Kalendarz",true);
  const dayOf=(y,m,dd)=>Math.floor((Date.UTC(y,m,dd))/864e5);
  const draw=()=>{const first=new Date(mY,mM,1),lead=(first.getDay()+6)%7,len=new Date(mY,mM+1,0).getDate();
    o.querySelector("#calt").textContent=first.toLocaleDateString("pl-PL",{month:"long",year:"numeric"});
    let h="";for(let i=0;i<lead;i++)h+="<span></span>";
    for(let dd=1;dd<=len;dd++){const d=dayOf(mY,mM,dd),inR=d>=min&&d<=today,r=have.get(d),ok=inR&&(r||d===today),fire=sk.on(d);
      h+=`<button type="button" class="calc${d===today?" td":""}${ok?" has":""}${fire?" fire":""}" data-d="${d}"${ok?"":" disabled"} aria-label="${dayLong(d)}${fire?", zaliczony":""}"><span>${dd}</span>${fire?"<i>🔥</i>":r?"<em></em>":""}</button>`}
    o.querySelector("#calg").innerHTML=h;
    const firstD=dayOf(mY,mM,1),lastD=dayOf(mY,mM,len);o.querySelector("#calp").disabled=firstD<=min;o.querySelector("#caln").disabled=lastD>=today};
  draw();
  o.querySelector("#calp").onclick=()=>{mM--;if(mM<0){mM=11;mY--}draw();buzz(5)};o.querySelector("#caln").onclick=()=>{mM++;if(mM>11){mM=0;mY++}draw();buzz(5)};
  o.querySelector("#calg").onclick=e=>{const b=e.target.closest("[data-d]");if(!b||b.disabled)return;buzz(6);const d=+b.dataset.d;closeLocal();setTimeout(()=>{location.hash="nadzis/h"+d},80)}})}

/* --- widok dnia z historii --- */
const HIST_MEM={};
/* 8.21: nadrabianie zadań z poprzednich dni – wynik zapisuje się w historii jako „nadrobione”, seria się nie zmienia */
function histLate(day,fn,cb){if(day>=DAY())return;histGet(day,r=>{if(!r)return;r.late=r.late||{};try{fn(r.late,r)}catch(e){}HIST_MEM[day]=r;histPut(r,()=>{cb&&cb(r)})})}
function lateDone(r,k){const L=r.late||{};
  if(k==="fiszki"){const c=r.cards||[];return c.length>0&&c.every(x=>x.done||(L.cards||{})[x.ru])}
  if(k==="odm"){const o=r.odm||[];return o.length>0&&o.every((x,i)=>x.a||(L.odm||{})[i])}
  if(k==="newsy"){if(L.nf||nfDone(r.day))return true;const n=r.news||[];return nfDone(r.day)===null&&n.length>0&&n.every(x=>x.read||(L.news||{})[x.id])}
  if(k==="sluch"){const n=r.sl||[];return n.length>0&&n.every(x=>x.r||(L.sl||{})[x.id])}
  return false}
const odNorm=x=>stripAcc(String(x||"")).toLowerCase().replace(/ё/g,"е").replace(/\s+/g," ").trim();
function histLoad(day,cb){if(day===DAY()){const r=histSnap();HIST_MEM[day]=r;cb(r);return}if(HIST_MEM[day]){cb(HIST_MEM[day]);return}histGet(day,r=>{if(r)HIST_MEM[day]=r;cb(r)})}
function dyHist(el,day){el.onclick=null;el.innerHTML=`<p class="lsub">Wczytuję…</p>`;const st=$("#dysub");if(st)st.textContent=dayDate(day).toLocaleDateString("pl-PL",{day:"numeric",month:"long"});
  histLoad(day,r=>{if(DY.sub!=="h"+day)return;
    if(!r){el.innerHTML=`${sechead(esc(dayLong(day)),"")}${emptyBox("calendar","Brak zapisu z tego dnia","Dzień zapisuje się, gdy coś w nim robisz. • Starsze usuwa po czasie z „Dzienne zadania – zaawansowane”.","Wróć do kalendarza",'id="hcal"')}`;el.onclick=e=>{if(e.target.closest("#hcal"))calOpen()};return}
    const tk=r.tasks||[],a=r.act||{c:0,r:0,w:0},cards=r.cards||[],od=r.odm||[],cd=cards.filter(c=>c.done).length,L=r.late||{},past=day<DAY(),LC=L.cards||{},LO=L.odm||{},LN=L.news||{},LS=L.sl||{};
    const lateN=tk.filter(x=>!x.done&&lateDone(r,x.k)).length,cdl=cards.filter(c=>!c.done&&LC[c.ru]).length;
    const odType=S.odmMode==="type";
    const SLL=Object.fromEntries(SL_R);
    el.innerHTML=`${sechead(esc(dayLong(day)),"")}
      <div class="hday ${r.all?"ok":""}"><span class="fire${r.all?"":" cold"}">${icon("flame")}</span><span><b>${r.all?"Dzień zaliczony":day===DAY()?"Dzień w toku":"Dzień niezaliczony"}</b><small>${tk.filter(x=>x.done).length} z ${tk.length} zadań${lateN?` · nadrobione ${lateN}`:""}${r.all&&r.streak?` · seria ${r.streak} ${plural(r.streak,"dzień","dni","dni")}`:""}</small></span></div>
      <div class="ios-list htasks">${tk.map(x=>{const lt=!x.done&&lateDone(r,x.k);return `<div class="irow static"><span class="hck ${x.done?"y":lt?"l":"n"}">${icon(x.done||lt?"check":"close")}</span><span class="lb">${esc(x.l)}${lt?`<small class="hlate">nadrobione, nie liczy się do serii</small>`:""}</span></div>`}).join("")}</div>
      <div class="dcstats hstats"><span><b>${a.c||0}</b> ${plural(a.c||0,"odpowiedź","odpowiedzi","odpowiedzi")}</span><span><b>${a.r||0}</b> czytanie i słuchanie</span><span><b>${a.w||0}</b> pisanie</span></div>
      ${(r.news||[]).length?`<h3 class="dyh">Newsy dnia</h3><div class="dyarts">${r.news.map((x,i)=>`<button type="button" class="dyart" data-ha="${i}"><span class="s">${esc(x.src)}${x.read?` · <span class="hread">${icon("check")}przeczytany</span>`:LN[x.id]?` · <span class="hread late">${icon("check")}przeczytany później</span>`:past?` · <span class="hread todo">do przeczytania</span>`:""}</span><b lang="ru">${esc(x.title)}</b></button>`).join("")}</div>`:""}
      ${nfdDay(day).w.length?nfRow(day):""}
      ${nfdDay(day,"sfd").w.length?nfRow(day,"sfd"):""}
      ${(r.sl||[]).length?`<h3 class="dyh">Słuchanie dnia</h3><div class="dyarts">${r.sl.map((x,i)=>`<button type="button" class="dyart" data-hs="${i}"><span class="s">News ${i+1} · ${esc(x.src)}${x.r?` · <span class="hread">${icon("check")}${esc(SLL[x.r]||"")}</span>`:LS[x.id]?` · <span class="hread late">${icon("check")}${esc(SLL[LS[x.id]]||"")} · później</span>`:past?` · <span class="hread todo">do wysłuchania</span>`:""}</span><b lang="ru">${esc(x.title)}</b>${x.note?`<small class="hnote" lang="ru">Notatka: ${esc(x.note.slice(0,140))}${x.note.length>140?"…":""}</small>`:""}</button>`).join("")}</div>`:""}
      ${cards.length?`<h3 class="dyh">Fiszki dnia <small class="hsub">${cd} z ${cards.length} umiałeś${cdl?` · +${cdl} później`:""}</small></h3>
        <div class="ios-list hcards">${cards.map(c=>`<div class="irow static wrd"><span class="hck ${c.done?"y":LC[c.ru]?"l":"n"}">${icon(c.done||LC[c.ru]?"check":"close")}</span><span class="lb"><b lang="ru">${ruH(c.ru)}</b><small>${esc(c.pl||"")}</small></span>${sayBtn(c.ru)}</div>`).join("")}</div>
        <div class="acts"><button type="button" class="btn primary" id="hrep">${icon("cards")}<span>${past&&!lateDone(r,"fiszki")?"Nadrób te fiszki":"Powtórz te fiszki"}</span></button></div>`:""}
      ${od.length?`<h3 class="dyh">Odmiana dnia <small class="hsub">${od.filter(x=>x.a&&x.a.ok).length} z ${od.length} dobrze${Object.keys(LO).length?` · +${Object.values(LO).filter(v=>v.ok).length} później`:""}</small></h3>
        <div class="hodm">${od.map((it,i)=>{const [pre,post]=String(it.tpl||"").split("{}"),an=it.a||LO[i]||null,lt=!it.a&&LO[i];
          let gap=`<span class="odans ${an?an.ok?"ok":"bad":""}" lang="ru">${ruH(it.ans||"")}</span>`,opts="";
          if(!an&&past){if(!odType&&Array.isArray(it.forms)&&it.forms.length){const rng=klRng("h"+day+"o"+i),f=it.forms.map(x=>Array.isArray(x)?x.join(" "):String(x)),cs=klShuf([...new Set(f.filter(x=>x!==it.ans))],rng).slice(0,3);
              gap=`<span class="odgap">…</span>`;opts=`<div class="kopts">${klShuf([it.ans,...cs],rng).map(o=>`<button type="button" class="kopt" lang="ru" data-ho="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`}
            else{gap=`<span class="odgap">…</span>`;opts=`<div class="hodin"><input class="rukin" data-hi="${i}" lang="ru" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Wpisz brakujące słowa"><button type="button" class="btn small" data-hc="${i}">Sprawdź</button></div>`}}
          return `<div class="ex odex ${an?an.ok?"ok":"bad":""}"><p class="q"><span class="n">${i+1}.</span><span lang="ru">${ruH(pre||"")}</span>${gap}<span lang="ru">${ruH(post||"")}</span></p>${opts}
          <p class="odhint"><span lang="ru">${ruH(it.nom||"")}</span>${it.plw?" · "+esc(it.plw):""}${an?an.ok?(lt?" · dobrze, później":" · dobrze"):` · ${lt?"później – ":""}Twoja odpowiedź: <span lang="ru" class="hbad">${esc(an.v||"—")}</span>`:past?"":" · bez odpowiedzi"}</p>${(it.plq||it.pltr)&&an?`<p class="odtr">${esc(it.plq||it.pltr)}</p>`:""}</div>`}).join("")}</div>`:""}
      ${!cards.length&&tk.some(x=>x.k==="fiszki")?`<h3 class="dyh">Fiszki dnia</h3><p class="lsub">Zestaw z tego dnia się nie zapisał.</p>`:""}
      ${!od.length&&tk.some(x=>x.k==="odm")?`<h3 class="dyh">Odmiana dnia</h3><p class="lsub">Zestaw z tego dnia się nie zapisał.</p>`:""}
      ${!(r.news||[]).length&&!(r.sl||[]).length&&!cards.length&&!od.length&&!tk.length?`<p class="lsub">Tego dnia nie było zapisanych zadań.</p>`:""}
      <div class="acts"><button type="button" class="btn" id="hcal">${icon("calendar")}<span>Inny dzień</span></button></div>`;
    ruTap(el,"Zadania z "+dayDate(day).toLocaleDateString("pl-PL",{day:"numeric",month:"long"}));
    const odSave=(i,v)=>{const it=od[i];if(!it||!past)return;const ok=odNorm(v)===odNorm(it.ans);buzz(ok?8:[10,40,10]);try{sfx(ok?"ok":"no")}catch(e){}
      histLate(day,L=>{(L.odm=L.odm||{})[i]={v,ok}},()=>{const y=scrollY;dyHist(el,day);requestAnimationFrame(()=>scrollTo(0,y))})};
    el.onkeydown=e=>{const inp=e.target.closest("[data-hi]");if(inp&&e.key==="Enter"&&inp.value.trim())odSave(+inp.dataset.hi,inp.value.trim())};
    el.onclick=e=>{if(e.target.closest("#hcal")){calOpen();return}
      const ko=e.target.closest("[data-ho]");if(ko){odSave(+ko.dataset.ho,ko.dataset.v);return}
      const hc=e.target.closest("[data-hc]");if(hc){const inp=el.querySelector(`[data-hi="${hc.dataset.hc}"]`);if(inp&&inp.value.trim())odSave(+hc.dataset.hc,inp.value.trim());return}
      const na=e.target.closest("[data-ha]");if(na){location.hash="nadzis/h"+day+"a"+na.dataset.ha;return}
      const ns=e.target.closest("[data-hs]");if(ns){location.hash="nadzis/h"+day+"s"+ns.dataset.hs;return}
      if(e.target.closest("#hrep")){PENDING_TAB="fiszki";location.hash="hz-"+day;return}
      if(e.target.closest("[data-nf]")){PENDING_TAB="fiszki";location.hash="nf-"+day}
      if(e.target.closest("[data-sf]")){PENDING_TAB="fiszki";location.hash="sf-"+day}}})}
function dyHistArt(el,day,kind,i){el.onclick=null;histLoad(day,r=>{const a=r&&(kind==="sl"?r.sl:r.news||[])[i];const st=$("#dysub");if(st)st.textContent=kind==="sl"?"Słuchanie":"News";
  if(!a){el.innerHTML=`<p class="note msg">Nie ma tego artykułu w historii.</p>`;return}
  const past=day<DAY(),L=r.late||{};
  if(past&&kind==="news"&&!a.read&&!(L.news||{})[a.id]){const sub=DY.sub;setTimeout(()=>{if(DY.sub===sub)histLate(day,LL=>{(LL.news=LL.news||{})[a.id]=1})},8000)}
  const lr=(L.sl||{})[a.id],rate=kind==="sl"&&past&&!a.r?`<div class="hnotebox hrate"><b>Ile zrozumiałeś?</b>${lr?`<small>Zaznaczone później: ${esc(Object.fromEntries(SL_R)[lr]||"")}</small>`:""}<div class="kopts">${SL_R.map(([k,l])=>`<button type="button" class="kopt${lr===k?" on":""}" data-hr="${k}">${esc(l)}</button>`).join("")}</div></div>`:"";
  const extra=rate+(kind==="sl"&&(a.note||a.r||a.ink)?`<div class="hnotebox"><b>Twoja notatka</b>${a.r?`<small>Zrozumiałeś: ${esc(Object.fromEntries(SL_R)[a.r]||"")}</small>`:""}${a.note?`<p lang="ru">${esc(a.note)}</p>`:""}${a.ink?pismo().inkImages(a.ink,700).map(u=>`<img class="slthumb" src="${u}" alt="Twoja kartka">`).join(""):""}${a.ai?slAiHTML(a.ai):""}</div>`:"");
  el.innerHTML=readerHTML(a,kind,extra);readerBind(el,a);saveBtn(a,kind);
  if(rate)el.addEventListener("click",e=>{const b=e.target.closest("[data-hr]");if(!b)return;const k=b.dataset.hr;buzz(8);histLate(day,LL=>{(LL.sl=LL.sl||{})[a.id]=k},()=>{el.querySelectorAll("[data-hr]").forEach(x=>x.classList.toggle("on",x.dataset.hr===k));toast("Zapisane jako nadrobione","info")})})})}
/* fiszki z wybranego dnia jako temat (#hz-<dzień>) */
const HZ={};
function histTopic(id){const day=+id.slice(3),r=HIST_MEM[day];if(!r||!(r.cards||[]).length)return null;if(HZ[id])return HZ[id];
  HZ[id]={id,group:"Na dziś",ru:"Fiszki z "+dayDate(day).toLocaleDateString("pl-PL",{day:"numeric",month:"short"}),pl:"Fiszki dnia – powtórka",sig:id,words:[{h:"Fiszki dnia",groups:[{t:dayLong(day),items:r.cards.map(c=>[c.ru,c.pl||"…"])}]}],ctxList:[]};
  CTX_S=null;if(typeof CTX_C!=="undefined"&&CTX_C.clear)CTX_C.clear();return HZ[id]}

/* --- Moje pliki: zapisane newsy i słuchanie --- */
function savedListHTML(kind){const all=savedList(),l=all.map((x,i)=>[x,i]).filter(([x])=>x.kind===kind);
  return l.length?`<div class="dyarts">${l.map(([x,i])=>{return `<div class="dyart svrow" role="button" tabindex="0" data-sv="${i}"><span class="s">${esc(x.src||"")} · zapisano ${new Date(x.saved).toLocaleDateString("pl-PL",{day:"numeric",month:"short",year:"numeric"})}</span><b lang="ru">${esc(x.title)}</b><button type="button" class="svdel" data-svd="${i}" aria-label="Usuń z Moich plików">${icon("trash")}</button></div>`}).join("")}</div>`
    :emptyBox(kind==="sl"?"headphones":"text","Nic tu jeszcze nie ma",kind==="sl"?"W Słuchaniu dnia stuknij 💾 na górze.":"W newsie stuknij 💾 na górze. Zapisze się razem z oznaczeniami.",kind==="sl"?"Słuchanie dnia":"Newsy dnia",`data-goto="nadzis/${kind==="sl"?"sluch":"newsy"}"`)}
function savedDel(i,after){const l=savedList(),x=l[i];if(!x)return;confirmSheet("Usunąć z Moich plików?","„"+x.title+"” zniknie z Moich plików. Tego nie da się cofnąć.","Usuń",()=>{const m=savedList();m.splice(i,1);store.set("saved",m);toast("Usunięto");after&&after()},true)}

/* --- seria trafień --- */
/* 8.44: czas nauki liczony aktywnie – przerwy między odpowiedziami najwyżej 1 min (wyjście z aplikacji czy odłożenie telefonu się nie liczy) */
addEventListener("hashchange",()=>{VIEW_T0=Date.now()});
const AG={};function aGap(key){const now=Date.now(),l=Math.max(AG[key]||0,VIEW_T0);AG[key]=now;return Math.min(Math.max(0,now-l),60e3)}
const durTxt=ms=>{const s=Math.max(1,Math.round(ms/1000));if(s<60)return s+" s";const m=Math.floor(s/60),r=s%60;return r&&m<10?`${m} min ${r} s`:`${Math.round(s/60)} min`};
let COMBO=0;const SESS={y:0,n:0,ms:0,done:false,fy:new Set,fn:new Set,fm:new Set};
function sessReset(){SESS.y=0;SESS.n=0;SESS.ms=0;AG.sess=Date.now();SESS.done=false;SESS.fy=new Set;SESS.fn=new Set;SESS.fm=new Set}
function feel(ok){SESS.ms+=aGap("sess");if(ok){COMBO++;SESS.y++;stat6("combo",COMBO,true);
    if([5,10,20,30,50,75,100].includes(COMBO)){sfx("combo",COMBO);comboPop(COMBO);buzz([10,40,10])}else sfx("ok",COMBO)}
  else{COMBO=0;SESS.n++;sfx("no")}}
function comboPop(n){const el=document.createElement("div");el.className="combo";el.textContent="×"+n;document.body.appendChild(el);
  void el.offsetWidth;el.classList.add("go");setTimeout(()=>el.remove(),1550)}

/* --- konfetti --- */
/* 8.66: efekty wyglądu „Awangarda” – plakatowy pasek z napisem przecięty klinem i geometryczne konfetti (koła, kwadraty, kliny, belki) w czerwieni i tuszu */
function avStamp(t,sub){try{const d=document.createElement("div");d.className="avstamp";d.setAttribute("aria-hidden","true");
  d.innerHTML=`<b lang="ru">${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:""}`;document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add("on"));
  const rm=reduceMotion();
  const a=d.animate(rm?[{opacity:0},{opacity:1}]:[{opacity:0,transform:"translateY(10px) scale(.94)"},{opacity:1,transform:"none"}],{duration:rm?200:320,easing:"cubic-bezier(.23,1,.32,1)",fill:"forwards"});
  setTimeout(()=>{sfx("stamp");buzz(16)},rm?0:180);
  a.finished.then(()=>setTimeout(()=>{const b=d.animate([{opacity:1},{opacity:0,transform:"translateY(-8px)"}],{duration:260,fill:"forwards",easing:"cubic-bezier(.23,1,.32,1)"});b.finished.then(()=>d.remove(),()=>d.remove())},1300),()=>d.remove())}catch(e){}}
function avConf(gold){if(reduceMotion())return;const c=document.createElement("canvas");c.className="avconf";document.body.appendChild(c);
  const k=devicePixelRatio||1,W=c.width=innerWidth*k,H=c.height=innerHeight*k,x=c.getContext("2d"),cs=getComputedStyle(document.documentElement);
  const acc=cs.getPropertyValue("--accent").trim()||"#2747B8",red=cs.getPropertyValue("--margin").trim()||"#D0463E",cols=[acc,acc,red];
  const P=Array.from({length:gold?64:40},()=>{const a=Math.random()*Math.PI*2,v=(5+Math.random()*9)*k;return {x:W/2,y:H*.42,vx:Math.cos(a)*v,vy:Math.sin(a)*v-5*k,s:(5+Math.random()*7)*k,t:Math.random()*4|0,r:Math.random()*6,vr:(Math.random()-.5)*.2,c:cols[Math.random()*cols.length|0]}});
  const t0=performance.now();let lt=t0;const step=t=>{const el=t-t0,f=Math.min(3,Math.max(0,(t-lt)/16.667));lt=t;x.clearRect(0,0,W,H);
    P.forEach(p=>{p.vy+=.32*k*f;p.vx*=Math.pow(.985,f);p.x+=p.vx*f;p.y+=p.vy*f;p.r+=p.vr*f;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.globalAlpha=Math.max(0,Math.min(1,(2400-el)/600));x.fillStyle=p.c;
      if(p.t===0){x.beginPath();x.arc(0,0,p.s*.55,0,7);x.fill()}else if(p.t===1)x.fillRect(-p.s/2,-p.s/2,p.s,p.s);else if(p.t===2){x.beginPath();x.moveTo(-p.s,-p.s*.35);x.lineTo(p.s,0);x.lineTo(-p.s,p.s*.35);x.fill()}else x.fillRect(-p.s,-p.s*.16,p.s*2,p.s*.32);x.restore()});
    if(el<2400)requestAnimationFrame(step);else c.remove()};requestAnimationFrame(step)}
/* liczby w podsumowaniu dobiegają do wyniku */
function countUp(el,ms){const v=+el.textContent;if(!isFinite(v)||v<=0||reduceMotion())return;const t0=performance.now(),d=ms||700;el.textContent="0";
  const st=t=>{const k=Math.min(1,(t-t0)/d),e=1-Math.pow(1-k,3);el.textContent=String(Math.round(v*e));if(k<1)requestAnimationFrame(st)};requestAnimationFrame(st)}
function confetti(gold,stamp){if(stamp)avStamp(stamp[0],stamp[1]);avConf(gold)}

/* --- świętowanie po skończonym zestawie --- */
function celebrate(o){if(S.celebrate===false){sfx(o.perfect?"gold":"done");return}
  const dur=durTxt(o.ms!=null?o.ms:SESS.ms);
  if(o.perfect)stat6("perfect");
  const sh=sheet(`<div class="celebr${o.perfect?" gold":""}"><div class="medal avmedal"><b lang="ru">${o.perfect?"отлично":"зачёт"}</b></div><h2>${esc(o.title)}</h2>${o.sub?`<p class="sub">${esc(o.sub)}</p>`:""}
    <div class="cstats"><div class="g"><b>${o.y}</b><small>${o.yl||"umiem"}</small></div><div class="r"><b>${o.n}</b><small>${o.nl||"do powtórki"}</small></div><div><b>${dur}</b><small>czas</small></div></div>
    <div class="acts col">${o.again?`<button type="button" class="btn primary block" id="cagain">${esc(o.again)}</button>`:""}<button type="button" class="btn ${o.again?"text":"primary"} block" data-close>Gotowe</button></div></div>`,o.title,true);
  const a=sh.querySelector("#cagain");if(a)a.onclick=()=>{closeLocal();setTimeout(o.onAgain,60)};
  sh.querySelectorAll(".cstats b").forEach((b,i)=>setTimeout(()=>countUp(b,650),120+i*80));
  setTimeout(()=>{confetti(o.perfect);sfx(o.perfect?"gold":"done");buzz([12,60,18])},180)}


/* --- ⓘ: opis schowany pod ikoną; ⋯: rzadkie opcje w menu --- */
/* 7.39: okienko ⓘ – drugie stuknięcie w ikonę zamyka, stuknięcie obok zamyka, zawsze da się otworzyć ponownie */
let POP_A=null,POP_OFF=null;
function infoPop(anchor,text){const again=POP_A===anchor&&$(".infopop");closePops();if(again)return;
  const r=anchor.getBoundingClientRect(),p=document.createElement("div");p.className="infopop";p.setAttribute("role","tooltip");
  const lines=String(text).split(/\n|(?:^|\s)•\s*/).map(x=>x.trim()).filter(Boolean);
  if(lines.length>1)p.innerHTML=`<ul>${lines.map(l=>`<li>${esc(l)}</li>`).join("")}</ul>`;else p.textContent=text;
  document.body.appendChild(p);POP_A=anchor;
  const w=p.offsetWidth,h=p.offsetHeight;let left=Math.min(innerWidth-w-12,Math.max(12,r.left+r.width/2-w/2)),top=r.bottom+8;if(top+h>innerHeight-12)top=Math.max(12,r.top-h-8);
  p.style.left=left+"px";p.style.top=top+"px";
  POP_OFF=e=>{if(e.target.closest&&e.target.closest("[data-info]")===POP_A)return;closePops()};
  setTimeout(()=>{if(POP_OFF)document.addEventListener("pointerdown",POP_OFF,true)},0)}
function closePops(){document.querySelectorAll(".infopop,.menupop").forEach(x=>x.remove());if(POP_OFF){document.removeEventListener("pointerdown",POP_OFF,true);POP_OFF=null}POP_A=null}
addEventListener("hashchange",closePops);addEventListener("scroll",()=>{if($(".infopop"))closePops()},{passive:true});
document.addEventListener("click",e=>{const b=e.target.closest("[data-info]");if(!b)return;e.preventDefault();e.stopPropagation();infoPop(b,b.dataset.info)});
const infoBtn=(text,label)=>`<button type="button" class="infoi" data-info="${esc(text)}" aria-label="${esc(label||"Wyjaśnienie")}">${icon("info")}</button>`;
/* opis na górze sekcji (p.note zaraz pod tytułem) chowa się pod ⓘ obok tytułu */
/* 7.39: luźne podpowiedzi (p.note.tip) chowają się pod ⓘ przy najbliższym nagłówku */
function tipize(root){if(!root)return;root.querySelectorAll("p.note.tip").forEach(n=>{const txt=n.textContent.trim();if(!txt){n.remove();return}
  let h=null,pr=n.previousElementSibling;for(let k=0;k<4&&pr&&!h;k++,pr=pr.previousElementSibling){if(pr.matches("h2,h3,.plh,.label,.dyh"))h=pr;else if(pr.matches(".sechead"))h=pr.querySelector("h2")}
  if(h){const ex=h.querySelector(".infoi");if(ex)ex.dataset.info=ex.dataset.info+" • "+txt;else h.insertAdjacentHTML("beforeend",infoBtn(txt));n.remove();return}
  n.outerHTML=`<p class="tipmini">${infoBtn(txt,"Wskazówka")}<span>Wskazówka</span></p>`})}
/* 8.19: wskazówka z góry ekranu (Na dziś, Moje pliki, Pismo) zawsze trafia pod ⓘ w pasku – także po odświeżeniu listy, trybie offline itp. */
function hoistNote(sec){const f=sec&&sec.firstElementChild,scr=sec&&sec.closest(".screen"),ab=scr&&scr.querySelector(".appbar-in")||$(".appbar-in");if(!ab||!f||!f.matches("p.note:not(.msg)")||f.querySelector("button,a,input"))return;
  const txt=f.textContent.trim();f.remove();const own=ab.querySelector(".morebtn[data-info]:not(#appinfo)");
  if(own){const bs=own.dataset.base||(own.dataset.base=own.dataset.info);own.dataset.info=bs.includes(txt)?bs:bs+" • "+txt;return}let b=$("#appinfo");
  if(b)b.dataset.info=txt;else ab.insertAdjacentHTML("beforeend",`<button type="button" class="morebtn" id="appinfo" data-info="${esc(txt)}" aria-label="Wyjaśnienie">${icon("info")}</button>`)}
function infoize(root){if(!root)return;tipize(root);
  const old=$("#appinfo");if(old)old.remove();
  root.querySelectorAll("#nadzis,#pliki,#pismo").forEach(hoistNote);
  if(!infoize.mo&&$("#app")){infoize.mo=new MutationObserver(()=>{if(infoize.busy)return;const app=$("#app");if(!app||!app.querySelector("p.note:not(.msg)"))return;
    infoize.busy=1;try{document.querySelectorAll("#nadzis,#pliki,#pismo").forEach(hoistNote);infoBody(app)}finally{infoize.busy=0}});infoize.mo.observe($("#app"),{childList:true,subtree:true})}
  infoBody(root);lgInit()}
/* tytuł w pasku = duży nagłówek pod spodem: w pasku pojawia się dopiero po przewinięciu nagłówka */
function lgTitle(){lgTitle.f=0;const ab=[...document.querySelectorAll("#app .appbar")].pop();if(!ab)return;const b=ab.querySelector(".appbar-title b"),scr=ab.closest(".screen")||document,h=scr.querySelector("main h2");
  const on=!!(b&&h&&h.offsetParent&&b.textContent.trim()===h.textContent.trim());ab.classList.toggle("lgt",on);if(on)ab.classList.toggle("past",h.getBoundingClientRect().bottom<ab.getBoundingClientRect().bottom+4)}
function lgInit(){if(lgInit.on||!$("#app"))return;lgInit.on=1;const q=()=>{if(!lgTitle.f){lgTitle.f=1;requestAnimationFrame(lgTitle)}};
  document.addEventListener("scroll",q,{passive:true,capture:true});addEventListener("resize",q);new MutationObserver(q).observe($("#app"),{childList:true,subtree:true});q()}
/* wskazówki przy nagłówkach (Teoria, Ćwiczenia, sekcje) – też po ponownym narysowaniu */
function infoBody(root){tipize(root);
  /* nota tuż pod nagłówkiem → ⓘ przy nagłówku; jeśli ⓘ już jest, tekst dopisuje się do niego */
  const put=(h,n,at)=>{if(!h||!n||!n.matches("p.note:not(.msg)")||n.querySelector("button,a,input"))return;const t=n.textContent.trim(),ex=h.querySelector(".infoi");
    if(ex)ex.dataset.info=ex.dataset.info+" • "+t;else if(at)at.insertAdjacentHTML("afterend",infoBtn(t));else h.insertAdjacentHTML("beforeend",infoBtn(t));n.remove()};
  root.querySelectorAll(".plh").forEach(h=>put(h,h.nextElementSibling,h.querySelector("span")));
  root.querySelectorAll(".exset>h3,.block>h3").forEach(h=>put(h,h.nextElementSibling));
  root.querySelectorAll(".sechead").forEach(h=>{const h2=h.querySelector("h2");if(h2)put(h2,h.nextElementSibling)})}
function menuPop(anchor,items){const again=POP_A===anchor&&$(".menupop");closePops();if(again)return;POP_A=anchor;const r=anchor.getBoundingClientRect(),m=document.createElement("div");m.className="menupop";m.setAttribute("role","menu");
  m.innerHTML=items.map((it,i)=>`<button type="button" role="menuitem" data-i="${i}" class="${it.red?"red":""}"><span>${esc(it.l)}</span>${it.ic?icon(it.ic):""}</button>`).join("");
  document.body.appendChild(m);m.style.top=Math.min(innerHeight-m.offsetHeight-12,r.bottom+6)+"px";m.style.left=Math.max(8,Math.min(innerWidth-m.offsetWidth-8,r.right-m.offsetWidth))+"px";
  m.onclick=e=>{const b=e.target.closest("[data-i]");if(!b)return;e.stopPropagation();closePops();buzz(6);items[+b.dataset.i].f()};
  POP_OFF=e=>{if(m.contains(e.target)||anchor.contains(e.target))return;closePops()};setTimeout(()=>{if(POP_OFF)document.addEventListener("pointerdown",POP_OFF,true)},0)}

/* --- przesuwanie fiszki palcem (zwykły widok): w prawo = umiem, w lewo = nie umiem --- */
function bindSwipe(card,onYes,onNo,canSwipe){if(!card||card.dataset.sw)return;card.dataset.sw="1";
  let st=null,dx=0,dy=0;const lim=()=>Math.min(140,card.offsetWidth*.3);
  card.addEventListener("pointerdown",e=>{if(e.target.closest("button")||!canSwipe())return;if(e.pointerType==="mouse"&&e.button)return;st={x:e.clientX,y:e.clientY,id:e.pointerId,on:false}});
  card.addEventListener("pointermove",e=>{if(!st)return;dx=e.clientX-st.x;dy=e.clientY-st.y;
    if(!st.on){if(Math.abs(dx)<10)return;if(Math.abs(dy)>Math.abs(dx)){st=null;return}st.on=true;card.classList.add("swiping");try{card.setPointerCapture(st.id)}catch(_){}
      if(!card.querySelector(".stamp"))card.insertAdjacentHTML("beforeend",`<span class="stamp y" aria-hidden="true">Umiem</span><span class="stamp n" aria-hidden="true">Nie umiem</span>`)}
    card.style.transform=`translateX(${dx}px) rotate(${dx/18}deg)`;const k=Math.min(1,Math.abs(dx)/lim());
    const y=card.querySelector(".stamp.y"),n=card.querySelector(".stamp.n");if(y)y.style.opacity=dx>0?k:0;if(n)n.style.opacity=dx<0?k:0});
  const end=()=>{if(!st)return;const was=st.on;st=null;card.classList.remove("swiping");card.querySelectorAll(".stamp").forEach(s=>s.remove());
    if(!was)return;card.dataset.swiped="1";setTimeout(()=>delete card.dataset.swiped,50);
    if(Math.abs(dx)>=lim()){sfx("swipe");flyGhost(card,dx>0?1:-1);card.style.transform="";(dx>0?onYes:onNo)();popIn(card)}
    else{card.style.transition="transform .52s var(--spring)";card.style.transform="";setTimeout(()=>card.style.transition="",540)}dx=0};
  card.addEventListener("pointerup",end);card.addEventListener("pointercancel",end)}

/* --- Fiszki dnia jako pełna talia (wszystkie funkcje fiszek) --- */
let DZ=null;
function dayTopic(){const set=dailySet(),sig=set.day+"#"+set.keys.join("|");if(DZ&&DZ.sig===sig)return DZ;
  const by=new Map;set.cards.forEach(c=>{const g=String(c.tag||c.src||"Na dziś").split(" · ")[0];if(!by.has(g))by.set(g,[]);by.get(g).push([c.ru,c.pl])});
  DZ={id:"dz",group:"Na dziś",ru:"Fiszki dnia",pl:"Fiszki dnia",sig,words:[{h:"Fiszki dnia",groups:[...by].map(([t,items])=>({t,items}))}],ctxList:set.cards.map(c=>c.ex).filter(Boolean)};
  CTX_S=null;if(typeof CTX_C!=="undefined"&&CTX_C.clear)CTX_C.clear();return DZ}
function dayMark(c,yes){if(T&&/^[ns]f-\d+$/.test(T.id))nfJudge(c,yes);if(T&&/^hz-\d+$/.test(T.id)&&yes){const day=+T.id.slice(3);histLate(day,L=>{(L.cards=L.cards||{})[c.ru]=1})}
  dayMark0(c,yes)}
function dayMark0(c,yes){if(!T||T.id!=="dz"||!yes)return;const set=store.get("daily:set",null);if(!set||set.day!==DAY())return;const k=ckey(c);
  set.done=Array.isArray(set.done)?set.done:[];if(!set.done.includes(k)){set.done.push(k);store.set("daily:set",set);try{checkDay()}catch(e){}}}
/* temat po id – także talie z Moich plików i Fiszki dnia */
function findTopic(id){return TOPICS.find(x=>x.id===id)||(id==="zn"&&newsDeck().length?newsTopic():null)||(/^zs-/.test(id)?setTopic(id):null)||(id==="dz"?dayTopic():null)||(/^[ns]f-\d+$/.test(id)?nfTopic(id):null)||(/^hz-\d+$/.test(id)?histTopic(id):null)}
/* etykieta „Wstecz” w temacie (U6) */
function backLabel(t){if(t.id==="dz")return "Na dziś";if(/^hz-/.test(t.id))return "Historia dnia";if(t.group==="Moje pliki")return "Moje pliki";return t.sub||gOf(t)}
/* historia dla tematów spoza kółek (Moje pliki, Na dziś) */
function chainFor(t){if(/^hz-/.test(t.id)){history.replaceState(null,"","#");hpush("o");OBACK[1]=true;hpush("o/N");OBACK[2]=true;hpush("nadzis");hpush("nadzis/h"+t.id.slice(3));return}
  if(t.id==="dz"||t.group==="Moje pliki"){history.replaceState(null,"","#");hpush("o");OBACK[1]=true;
  if(t.id==="dz"){hpush("o/N");OBACK[2]=true;hpush("nadzis")}else hpush("pliki");return}chainTo(t)}



/* ======================================================================
   ODMIANA DNIA (6.11): 10 krótkich zdań – przymiotnik + rzeczownik w odpowiednim przypadku
   ====================================================================== */
const OD_N={/* rzeczownik: [rodzaj, żywotny, M, D, C, B, N, Ms, polski] */
  брат:["m",1,"брат","брата","брату","брата","братом","брате","brat"],друг:["m",1,"друг","друга","другу","друга","другом","друге","przyjaciel"],
  учитель:["m",1,"учитель","учителя","учителю","учителя","учителем","учителе","nauczyciel"],сосед:["m",1,"сосед","соседа","соседу","соседа","соседом","соседе","sąsiad"],
  преподаватель:["m",1,"преподаватель","преподавателя","преподавателю","преподавателя","преподавателем","преподавателе","wykładowca"],
  сестра:["f",1,"сестра","сестры","сестре","сестру","сестрой","сестре","siostra"],подруга:["f",1,"подруга","подруги","подруге","подругу","подругой","подруге","przyjaciółka"],
  бабушка:["f",1,"бабушка","бабушки","бабушке","бабушку","бабушкой","бабушке","babcia"],студентка:["f",1,"студентка","студентки","студентке","студентку","студенткой","студентке","studentka"],
  дом:["m",0,"дом","дома","дому","дом","домом","доме","dom"],город:["m",0,"город","города","городу","город","городом","городе","miasto"],
  парк:["m",0,"парк","парка","парку","парк","парком","парке","park"],музей:["m",0,"музей","музея","музею","музей","музеем","музее","muzeum"],
  книга:["f",0,"книга","книги","книге","книгу","книгой","книге","książka"],машина:["f",0,"машина","машины","машине","машину","машиной","машине","samochód"],
  комната:["f",0,"комната","комнаты","комнате","комнату","комнатой","комнате","pokój"],площадь:["f",0,"площадь","площади","площади","площадь","площадью","площади","plac"],
  письмо:["n",0,"письмо","письма","письму","письмо","письмом","письме","list"],окно:["n",0,"окно","окна","окну","окно","окном","окне","okno"],
  море:["n",0,"море","моря","морю","море","морем","море","morze"],здание:["n",0,"здание","здания","зданию","здание","зданием","здании","budynek"],
  врач:["m",1,"врач","врача","врачу","врача","врачом","враче","lekarz"],журналист:["m",1,"журналист","журналиста","журналисту","журналиста","журналистом","журналисте","dziennikarz"],
  писатель:["m",1,"писатель","писателя","писателю","писателя","писателем","писателе","pisarz"],девушка:["f",1,"девушка","девушки","девушке","девушку","девушкой","девушке","dziewczyna"],
  соседка:["f",1,"соседка","соседки","соседке","соседку","соседкой","соседке","sąsiadka"],театр:["m",0,"театр","театра","театру","театр","театром","театре","teatr"],
  магазин:["m",0,"магазин","магазина","магазину","магазин","магазином","магазине","sklep"],библиотека:["f",0,"библиотека","библиотеки","библиотеке","библиотеку","библиотекой","библиотеке","biblioteka"],
  улица:["f",0,"улица","улицы","улице","улицу","улицей","улице","ulica"],озеро:["n",0,"озеро","озера","озеру","озеро","озером","озере","jezioro"],
  фильм:["m",0,"фильм","фильма","фильму","фильм","фильмом","фильме","film"],платье:["n",0,"платье","платья","платью","платье","платьем","платье","sukienka"],
  подарок:["m",0,"подарок","подарка","подарку","подарок","подарком","подарке","prezent"]};
/* przymiotnik: [rdzeń, typ, polski]: h – twardy (-ый), o – akcentowane -ой, g – tylny (-кий/-гий), z – syczący (-ший), s – miękki (-ний) */
const OD_A={новый:["нов","h","nowy"],добрый:["добр","h","dobry"],красивый:["красив","h","ładny"],любимый:["любим","h","ulubiony"],белый:["бел","h","biały"],
  тёплый:["тёпл","h","ciepły"],молодой:["молод","o","młody"],дорогой:["дорог","og","drogi"],большой:["больш","oz","duży"],маленький:["маленьк","g","mały"],
  русский:["русск","g","rosyjski"],хороший:["хорош","z","dobry"],последний:["последн","s","ostatni"],
  интересный:["интересн","h","ciekawy"],известный:["известн","h","znany"],старый:["стар","h","stary"],высокий:["высок","g","wysoki"]};
const OD_PERS=["новый","добрый","молодой","любимый","хороший","известный","интересный","старый","высокий","красивый"],OD_THING=["новый","большой","маленький","красивый","белый","тёплый","дорогой","хороший","русский","последний","интересный","известный","старый","высокий"];
function odAdj(a,g,c,anim,pl){const [st,t]=OD_A[a];const soft=t==="s"||t==="z",velar=t==="g"||t==="og",yi=soft||velar||t==="oz"?"и":"ы";
  if(pl){const E=[yi+"е",yi+"х",yi+"м",anim?yi+"х":yi+"е",yi+"ми",yi+"х"];return st+E[c]}
  if(g==="f"){const E=soft&&t==="s"?["яя","ей","ей","юю","ей","ей"]:t==="z"?["ая","ей","ей","ую","ей","ей"]:["ая","ой","ой","ую","ой","ой"];return st+E[c]}
  const nomM=t[0]==="o"?"ой":soft||velar?"ий":"ый",nomN=soft?"ее":"ое";
  const gen=soft?"его":"ого",dat=soft?"ему":"ому",ins=yi+"м",prp=soft?"ем":"ом";
  const E=[g==="n"?nomN:nomM,gen,dat,g==="n"?nomN:(anim?gen:nomM),ins,prp];return st+E[c]}
/* liczba mnoga rzeczowników: M, D, C, B, N, Ms */
const OD_PL={брат:"братья братьев братьям братьев братьями братьях",друг:"друзья друзей друзьям друзей друзьями друзьях",учитель:"учителя учителей учителям учителей учителями учителях",
  сосед:"соседи соседей соседям соседей соседями соседях",преподаватель:"преподаватели преподавателей преподавателям преподавателей преподавателями преподавателях",
  сестра:"сёстры сестёр сёстрам сестёр сёстрами сёстрах",подруга:"подруги подруг подругам подруг подругами подругах",бабушка:"бабушки бабушек бабушкам бабушек бабушками бабушках",
  студентка:"студентки студенток студенткам студенток студентками студентках",дом:"дома домов домам дома домами домах",город:"города городов городам города городами городах",
  парк:"парки парков паркам парки парками парках",музей:"музеи музеев музеям музеи музеями музеях",книга:"книги книг книгам книги книгами книгах",
  машина:"машины машин машинам машины машинами машинах",комната:"комнаты комнат комнатам комнаты комнатами комнатах",площадь:"площади площадей площадям площади площадями площадях",
  письмо:"письма писем письмам письма письмами письмах",окно:"окна окон окнам окна окнами окнах",море:"моря морей морям моря морями морях",здание:"здания зданий зданиям здания зданиями зданиях",
  врач:"врачи врачей врачам врачей врачами врачах",журналист:"журналисты журналистов журналистам журналистов журналистами журналистах",писатель:"писатели писателей писателям писателей писателями писателях",
  девушка:"девушки девушек девушкам девушек девушками девушках",соседка:"соседки соседок соседкам соседок соседками соседках",театр:"театры театров театрам театры театрами театрах",
  магазин:"магазины магазинов магазинам магазины магазинами магазинах",библиотека:"библиотеки библиотек библиотекам библиотеки библиотеками библиотеках",улица:"улицы улиц улицам улицы улицами улицах",
  озеро:"озёра озёр озёрам озёра озёрами озёрах",фильм:"фильмы фильмов фильмам фильмы фильмами фильмах",платье:"платья платьев платьям платья платьями платьях",подарок:"подарки подарков подаркам подарки подарками подарках"};
/* wersja trudniejsza: dłuższe zdania, rzadsze rządy (без, благодаря, по, над, на фоне…), liczba mnoga; h – osoby, p – miejsca, t – rzeczy; s – tylko lp.; n – dozwolone rzeczowniki */
const OD_PLACES=["город","парк","музей","площадь","море","театр","магазин","библиотека","улица","озеро"],OD_NA=["площадь","море","улица","озеро"];
const OD_TH={h:[[1,"Без {} нам было бы гораздо труднее закончить этот проект.","Bez … byłoby nam dużo trudniej skończyć ten projekt."],[1,"Мы долго ждали письма от {}, но так ничего и не получили.","Długo czekaliśmy na list od …, ale nic nie dostaliśmy."],
    [2,"Вчера вечером я наконец позвонил {} и всё рассказал.","Wczoraj wieczorem w końcu zadzwoniłem do … i wszystko opowiedziałem."],[2,"Благодаря {} мы быстро нашли подходящую квартиру.","Dzięki … szybko znaleźliśmy odpowiednie mieszkanie."],
    [3,"Я давно не видел {}, поэтому очень обрадовался встрече.","Dawno nie widziałem …, więc bardzo ucieszyłem się ze spotkania."],[3,"На выходные мы пригласили к себе {} из соседнего района.","Na weekend zaprosiliśmy do siebie … z sąsiedniej dzielnicy."],
    [4,"Мама всегда очень гордилась {}.","Mama zawsze była bardzo dumna z …"],[4,"После лекции мы долго спорили с {} о литературе.","Po wykładzie długo spieraliśmy się z … o literaturę."],
    [5,"В каждом письме бабушка подробно писала о {}.","W każdym liście babcia szczegółowo pisała o …"],
    [3,"Вчера на остановке я случайно встретил {}.","Wczoraj na przystanku przypadkiem spotkałem …"],[4,"Я давно хотел познакомиться с {}.","Od dawna chciałem poznać …"],
    [2,"На прошлой неделе мы отправили посылку {}.","W zeszłym tygodniu wysłaliśmy paczkę …"],[1,"Мы так и не дождались ответа от {}.","Nie doczekaliśmy się odpowiedzi od …"],[5,"На встрече выпускников все с теплотой вспоминали о {}.","Na spotkaniu absolwentów wszyscy ciepło wspominali …"]],
  p:[[1,"Недалеко от {} есть маленькое уютное кафе.","Niedaleko … jest mała, przytulna kawiarnia."],[1,"Туристы весь день фотографировались на фоне {}.","Turyści cały dzień robili sobie zdjęcia na tle …"],
    [2,"Мы весь день гуляли по {} и сделали много фотографий.","Cały dzień spacerowaliśmy po … i zrobiliśmy dużo zdjęć."],[2,"Экскурсовод подробно объяснил, как пройти к {}.","Przewodnik dokładnie wyjaśnił, jak dojść do …"],
    [3,"Этим летом мы обязательно поедем {в} {}.","Tego lata na pewno pojedziemy do (nad) …",1],[3,"Из окна гостиницы мы прекрасно видели {}.","Z okna hotelu świetnie widzieliśmy …"],
    [4,"Над {} с громкими криками кружили чайки.","Nad … z głośnym krzykiem krążyły mewy."],[4,"Мы долго молча любовались {}.","Długo w milczeniu podziwialiśmy …"],
    [5,"{В} {} мы провели целую неделю и совсем не скучали.","W (nad) … spędziliśmy cały tydzień i wcale się nie nudziliśmy.",1],[5,"Мы до сих пор с удовольствием вспоминаем о {}.","Do dziś z przyjemnością wspominamy …"]],
  t:[[1,"У нас до сих пор нет {}, и это очень неудобно.","Wciąż nie mamy …, i to bardzo niewygodne."],[1,"Он целый час искал ключи от {}.","Przez godzinę szukał kluczy od …",0,["машина","комната","дом","здание"]],
    [2,"Мы медленно подошли к {} и остановились.","Powoli podeszliśmy do … i zatrzymaliśmy się.",0,["дом","здание","машина","окно","магазин","театр","музей","библиотека","озеро","море","площадь","парк"]],[3,"После долгих поисков мы наконец купили {}.","Po długich poszukiwaniach w końcu kupiliśmy …",0,["книга","машина","дом"]],
    [4,"Отец был очень доволен {}.","Ojciec był bardzo zadowolony z …"],[5,"Весь вечер мы спорили о {}.","Cały wieczór spieraliśmy się o …"],
    [3,"На день рождения мы подарили сестре {}.","Na urodziny podarowaliśmy siostrze …",0,["книга","платье","подарок","машина"]],[4,"Все гости долго восхищались {}.","Wszyscy goście długo zachwycali się …"],
    [2,"Дети очень обрадовались {}.","Dzieci bardzo ucieszyły się z …",0,["подарок","письмо","книга","платье","фильм"]],[5,"В вечерней газете подробно писали о {}.","W wieczornej gazecie szczegółowo pisano o …"]]};
const OD_CASE=["mianownik","dopełniacz","celownik","biernik","narzędnik","miejscownik"];
const OD_T={p:[[1,"Это машина {}.","To samochód …"],[1,"У {} есть собака.","… ma psa."],[2,"Я звоню {}.","Dzwonię do …"],[2,"Мы помогаем {}.","Pomagamy …"],[3,"Я давно знаю {}.","Od dawna znam …"],[3,"Мы ждём {}.","Czekamy na …"],[4,"Я разговариваю с {}.","Rozmawiam z …"],[4,"Мы гуляем с {}.","Spacerujemy z …"],[5,"Мы часто думаем о {}.","Często myślimy o …"],[5,"Она рассказала о {}.","Opowiedziała o …"]],
  t:[[1,"У меня нет {}.","Nie mam …"],[1,"Мы вышли из {}.","Wyszliśmy z …"],[2,"Мы подошли к {}.","Podeszliśmy do …"],[3,"Я вижу {}.","Widzę …"],[3,"Мы любим {}.","Kochamy …"],[4,"Мы стоим перед {}.","Stoimy przed …"],[4,"Я доволен {}.","Jestem zadowolony z …"],[5,"Мы говорим о {}.","Mówimy o …"],[5,"Я думаю о {}.","Myślę o …"]]};
/* zdania, które nie pasują znaczeniowo */
const OD_OK={тёплый:["комната","море","дом","письмо","город","платье","озеро"],белый:["дом","машина","книга","здание","комната","окно","платье"],русский:["город","книга","музей","письмо","фильм","театр","писатель","журналист","врач","учитель","преподаватель","девушка","студентка"],
  последний:["письмо","книга","дом","здание","машина","фильм","подарок"],дорогой:["машина","книга","дом","комната","подарок","платье","магазин","театр"],
  интересный:["книга","фильм","музей","город","письмо","преподаватель","писатель","журналист","учитель","театр","подарок"],известный:["писатель","журналист","врач","театр","музей","город","фильм","книга","улица","площадь"],
  старый:["друг","сосед","город","дом","парк","музей","книга","машина","здание","улица","письмо","фильм","театр","платье","соседка","подруга"],высокий:["здание","дом","окно","брат","друг","девушка","студентка","учитель","сосед"],
  красивый:["город","парк","дом","книга","машина","комната","площадь","здание","окно","море","музей","театр","улица","озеро","платье","подарок","девушка","сестра","подруга","студентка","соседка"]};
const OD_NOT={новый:["брат","сестра","бабушка"],молодой:["бабушка"],любимый:["врач","журналист","преподаватель"]};
const OD_FIT=(a,n)=>(!OD_OK[a]||OD_OK[a].includes(n))&&!(OD_NOT[a]||[]).includes(n);
const OD_BAD=(n,tp)=>(tp.startsWith("Мы вышли из")&&["письмо","окно","книга","море","площадь","машина","платье","подарок","фильм","улица","озеро"].includes(n))||(tp.startsWith("Мы подошли к")&&["платье","фильм","подарок"].includes(n))||(tp.startsWith("Мы подошли к")&&["письмо","книга"].includes(n))||(tp.startsWith("Я доволен")&&["окно","море","площадь","здание"].includes(n));
/* 10.6: polskie zdanie pod rosyjskim (pokazuje się po stuknięciu) – polskie przymiotniki i imiesłowy w przypadkach, szablony z data/grypl.js */
const GPL=()=>window.ROSYJSKI_GPL||{N:{},T:{},PAST:{},PZ:[],RZ:{},AP:[],TR:{}};
const PL_VIR=[["ący","ący"],["any","ani"],["ony","eni"],["ty","ci"],["ny","ni"],["ry","rzy"],["dy","dzi"],["ły","li"],["ki","cy"],["gi","dzy"],["ży","zi"],["wy","wi"],["y","i"]];
function plAdj(a,g,c,pl){const hard=/y$/.test(a),b=hard?a.slice(0,-1):a,ne=hard?b+"e":a+"e",f=/[kg]i$/.test(a)?a.slice(0,-1):b;
  if(pl){if(g==="mp"&&c===0){const v=PL_VIR.find(([e])=>a.endsWith(e));return v?a.slice(0,-v[0].length)+v[1]:a}return [ne,a+"ch",a+"m",g==="mp"?a+"ch":ne,a+"mi",a+"ch"][c]}
  if(g==="f")return [f+"a",b+"ej",b+"ej",f+"ą",f+"ą",b+"ej"][c];
  return [g==="n"?ne:a,b+"ego",b+"emu",g==="mp"?b+"ego":g==="n"?ne:a,a+"m",a+"m"][c]}
/* fraza z imiesłowem: odmienia się pierwszy przymiotnik; „który …” dostaje rodzaj i liczbę rzeczownika */
function plPhr(p,g,c,pl){const w=p.split(" ");
  if(w[0]==="który"){const P=GPL().PAST,i=w.findIndex(x=>P[x]),k=pl?(g==="mp"?2:3):g==="f"?0:g==="n"?1:-1;
    w[0]=pl?(g==="mp"?"którzy":"które"):g==="f"?"która":g==="n"?"które":"który";if(i>0&&k>=0)w[i]=P[w[i]].split(" ")[k];return w.join(" ")}
  const i=w.findIndex(x=>x.length>2&&/[yi]$/.test(x));if(i>=0)w[i]=plAdj(w[i],g,c,pl);return w.join(" ")}
const plG=n=>(GPL().N[n]||[])[0];
const plN=(n,c,pl)=>{const x=GPL().N[n];return x?x[pl?2:1].split(" ")[c]:""};
const plFix=s=>s.replace(/(^|[\s(])([zZ]) (?=[sSzZśŚźŹ][^aąeęioóuy\s])/g,"$1$2e ").replace(/(^|[\s(])([wW]) (?=[wWfF][^aąeęioóuy\s])/g,"$1$2e ").replace(/\s+([,.!?])/g,"$1").replace(/^\S/,x=>x.toUpperCase());
/* {0}…{5} – polski przypadek frazy, {DO} – dokąd, {W} – gdzie (plac, ulica: na; morze, jezioro: nad) */
function plFill(t,n,ph){if(!t)return "";const x=n==="море"||n==="озеро"?2:OD_NA.includes(n)?1:0;
  return plFix(t.replace("{DO}",()=>x===2?"nad "+ph(3):x?"na "+ph(3):"do "+ph(1)).replace("{W}",()=>x===2?"Nad "+ph(4):x?"Na "+ph(5):"W "+ph(5)).replace(/\{(\d)\}/,(m,c)=>ph(+c)))}
function odPl(a,n,tk,pl){const G=GPL(),[k,i]=tk.split(":"),t=(G.T[k]||[])[+i],g=plG(n);if(!t||!g||!OD_A[a])return "";
  return plFill(t,n,c=>plAdj(OD_A[a][2],g,c,pl)+" "+plN(n,c,pl))}
const PLV=new Set;
const plVeil=t=>t?`<span class="plv${PLV.has(t)?" on":""}" role="button" tabindex="0" aria-expanded="${PLV.has(t)}" data-plv="${esc(t)}"><span class="plh">Pokaż po polsku</span><span class="plt">${esc(t)}</span></span>`:"";
const plOpen=v=>{if(!v||v.classList.contains("on"))return;v.classList.add("on");v.setAttribute("aria-expanded","true");PLV.add(v.dataset.plv);buzz(4)};
document.addEventListener("click",e=>{const v=e.target.closest&&e.target.closest(".plv");if(v)plOpen(v)});
document.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("plv")){e.preventDefault();plOpen(e.target)}});
/* 8.45: które przypadki losować – null = wszystkie; want() = przypadek wylosowany wg błędów (tryb „więcej tych, w których się mylisz”) */
function odPickT(T,rng,want){const c=want?want():null,L=c?T.filter(t=>t[0]===c):T;return L.length?L[Math.floor(rng()*L.length)]:null}
function odSet(used,rng,want,max){rng=rng||Math.random;max=max||10;if(S.odmLevel!=="easy")return odSetHard(rng,used,want,max);used=used||new Set;const out=[],seen=new Set;let guard=0;
  const N=Object.keys(OD_N);
  while(out.length<max&&guard++<600){const n=N[Math.floor(rng()*N.length)],[g,anim]=OD_N[n],pool=anim?OD_PERS:OD_THING,a=pool[Math.floor(rng()*pool.length)],T=OD_T[anim?"p":"t"],tp=odPickT(T,rng,want);if(!tp)continue;
    const key=n+tp[1];if(!OD_FIT(a,n))continue;if(seen.has(key)||seen.has(n)&&out.length<8||OD_BAD(n,tp[1]))continue;
    const uk=a+"|"+n+"|"+tp[1]+"|e";if(used.has(uk)&&guard<500)continue;seen.add(key);seen.add(n);
    const c=tp[0],forms=[0,1,2,3,4,5].map(k=>[odAdj(a,g,k,anim),OD_N[n][2+k]]);
    out.push({uk,a,n,c,tpl:odFix(tp[1],forms[c].join(" ")),pltr:tp[2],plq:odPl(a,n,(anim?"P":"T")+":"+T.indexOf(tp),false),forms,nom:forms[0].join(" "),ans:forms[c].join(" "),plw:OD_A[a][2]+" + "+OD_N[n][8]})}
  return out}
function odFix(tpl,ph){const v=/^[аеёиоуыэюя]/i.test(ph),cc=/^[сзшж][^аеёиоуыэюя]/i.test(ph);
  return tpl.replace(/(^|\s)([оО]) \{\}/,(m,a,o)=>a+(v?o+"б":o)+" {}").replace(/(^|\s)([сС]) \{\}/,(m,a,c)=>a+(cc?c+"о":c)+" {}")}
function odSetHard(rng,used,want,max){rng=rng||Math.random;used=used||new Set;max=max||10;const out=[],seen=new Set;let guard=0;const N=Object.keys(OD_N);
  while(out.length<max&&guard++<1500){const n=N[Math.floor(rng()*N.length)],[g,anim]=OD_N[n],place=OD_PLACES.includes(n);
    const kind=anim?"h":place&&rng()<.6?"p":"t",T=OD_TH[kind],tp=odPickT(T,rng,want);if(!tp)continue;if(tp[4]&&!tp[4].includes(n))continue;
    const pool=anim?OD_PERS:OD_THING,a=pool[Math.floor(rng()*pool.length)];if(!OD_FIT(a,n))continue;
    const key=n+tp[1];if(seen.has(key)||seen.has("T"+tp[1])&&!(want&&guard>400)||seen.has(n)&&out.length<8||tp[1].includes(n.slice(0,5)))continue;/* przy jednym przypadku zdania mogą się powtórzyć z innym słowem */seen.add("T"+tp[1]);
    const pl=!tp[3]&&rng()<.5,c=tp[0],plf=OD_PL[n].split(" ");
    const forms=[0,1,2,3,4,5].map(k=>[odAdj(a,g,k,anim,pl),pl?plf[k]:OD_N[n][2+k]]);
    const na=OD_NA.includes(n);let tpl=odFix(tp[1].replace("{в}",na?"на":"в").replace("{В}",na?"На":"В"),forms[c].join(" "));
    const uk=a+"|"+n+"|"+tp[1]+"|"+(pl?1:0);if(used.has(uk)&&guard<1300)continue;
    seen.add(key);seen.add(n);
    out.push({uk,a,n,c,pl,tpl,pltr:tp[2],plq:odPl(a,n,kind+":"+T.indexOf(tp),pl),forms,nom:forms[0].join(" "),ans:forms[c].join(" "),plw:OD_A[a][2]+" + "+OD_N[n][8]+(pl?" (lm.)":"")})}
  return out}
const odStem=arr=>{let p=arr[0];arr.forEach(x=>{let i=0;while(i<p.length&&i<x.length&&p[i]===x[i])i++;p=p.slice(0,i)});return p};
/* 8.20: zestaw Odmiany dnia powstaje od razu (nie dopiero po wejściu), więc każdy dzień ma go w historii/kalendarzu */
/* ---------- 8.45: Trening przypadków (tryb Odmiany dnia) ---------- */
const odTrain=()=>S.odmKind==="train";
const OD_Q=["kto? co?","kogo? czego?","komu? czemu?","kogo? co?","kim? czym?","o kim? o czym?"];
const OD_WK=[["prep","Przyimek"],["verb","Czasownik (rząd)"],["neg","Przeczenie нет"],["poss","Przynależność – czyj?"]];
const OD_PREP={без:1,от:1,из:1,у:1,до:1,для:1,около:1,фоне:1,к:2,по:2,благодаря:2,через:3,про:3,с:4,со:4,над:4,перед:4,под:4,о:5,об:5,обо:5};
/* dlaczego ten przypadek: przyimek / czasownik / нет / przynależność */
function odWhy(it){const pre=it.tpl.split("{}")[0].toLowerCase().replace(/[.,!?«»]/g," ").trim(),w=pre.split(/\s+/),lw=w[w.length-1]||"",c=it.c,q=OD_Q[c];
  if(lw==="фоне")return {k:"prep",t:`на фоне + ${OD_CASE[c]} (${q})`};
  if(lw==="в"||lw==="на")return {k:"prep",t:`${lw} + ${OD_CASE[c]} – ${c===3?"dokąd?":"gdzie?"}`};
  if(OD_PREP[lw])return {k:"prep",t:`przyimek ${lw} + ${OD_CASE[c]} (${q})`};
  if(/(^|\s)нет$/.test(pre))return {k:"neg",t:`нет + dopełniacz (czego nie ma?)`};
  if(/^это /.test(pre))return {k:"poss",t:`czyj? – przynależność = dopełniacz`};
  return {k:"verb",t:`czasownik wymaga: ${OD_CASE[c]} (${q})`}}
/* pułapki do statystyk */
function odTraps(it){const out=[],a=OD_A[it.a],nn=OD_N[it.n];if(!a||!nn)return out;
  if(it.c===3&&nn[1])out.push("anim");if(it.pl)out.push("pl");if(["g","og","oz","z"].includes(a[1]))out.push("spell");if(a[1]==="s")out.push("soft");
  if(nn[0]==="f"&&/ь$/.test(it.n))out.push("soft_n");return out}
const OD_TRAP={anim:"Biernik żywotny (= dopełniacz)",pl:"Liczba mnoga",spell:"Pisownia po г, к, х, ж, ш, щ, ч",soft:"Przymiotnik miękki (-ний)",soft_n:"Rzeczownik żeński na -ь"};
function odCases(){if(!odTrain()||S.odmCases!=="pick")return null;const c=[1,2,3,4,5].filter(k=>S["odmC"+k]!==false);return c.length?c:null}
function odWant(rng){const pick=odCases();
  if(pick)return ()=>pick[Math.floor(rng()*pick.length)];
  if(odTrain()&&S.odmCases==="auto"){const st=store.get("odm:stat",{}),w=[1,2,3,4,5].map(c=>{const x=(st.c||{})[c]||[0,0];return .2+(x[1]?1-x[0]/x[1]:.5)}),sum=w.reduce((a,b)=>a+b,0);
    return ()=>{let r=rng()*sum;for(let i=0;i<5;i++){r-=w[i];if(r<=0)return i+1}return 5}}
  return null}
const odSig=()=>odTrain()?"t"+(S.odmCases||"all")+(S.odmCases==="pick"?(odCases()||[]).join(""):""):"s";
function odmState(){const d=DAY(),lvl=S.odmLevel==="easy"?"e":"h";let st=store.get("odm",null);
  const fresh=!st||st.day!==d||!Array.isArray(st.items)||!st.items.length,blank=st&&!Object.keys(st.a||{}).length;
  if(fresh||(st.lv||"e")!==lvl||(blank&&(st.sig||"s")!==odSig())){
    const usedA=store.get("odm:used",[]),used=new Set(Array.isArray(usedA)?usedA:[]),rng=klRng("odm"+d+lvl+odSig());/* 8.38: ziarno z dnia – na każdym urządzeniu te same zdania */
    /* 8.45: w treningu najpierw powtórki błędów z poprzednich dni (najwyżej 5) */
    const rev=odTrain()?Object.values(store.get("odm:rev",{})).filter(x=>x&&x.it&&x.due<=d).sort((a,b)=>a.due-b.due).slice(0,5).map(x=>Object.assign({},x.it,{rv:1})):[];
    rev.forEach(x=>used.add(x.uk));const items=rev.concat(odSet(used,rng,odWant(rng),10-rev.length));
    store.set("odm:used",[...usedA,...items.map(x=>x.uk)].slice(-4000));st={day:d,lv:lvl,sig:odSig(),a:{},items};store.set("odm",st)}
  return st}
const odmDone=o=>!!(o&&Array.isArray(o.items)&&o.items.length&&o.items.every((x,i)=>(o.a||{})[i]));
/* X – 8.49: „Odmiana bez końca” w Nauce: te same zdania i zasady, własne ustawienia (X.cfg), wspólne statystyki i powtórki błędów */
function dyOdm(el,X){const d=DAY(),C=X?X.cfg:S;let st=X?X.st:odmState();
  const items=st.items;const save=()=>store.set(X?"odx:st":"odm",st);st.k=st.k||{};
  const type=C.odmMode==="type",low=x=>String(x||"").toLowerCase().replace(/ё/g,"е").trim();
  /* 8.45: Trening przypadków – kroki: case (przypadek → forma), reason (przypadek → powód → forma), form (forma + wyjaśnienie) */
  const tr=C.odmKind==="train",steps=tr?(C.odmSteps||"case"):"",N=()=>items.length;
  const done=()=>Object.keys(st.a).length,okN=()=>Object.values(st.a).filter(x=>x.ok).length;
  const why=(it,k)=>{const w=odWhy(it),cBad=k&&k.c!=null&&!k.cok,rBad=k&&k.r&&!k.rok;
    return `<p class="odwhy ${cBad||rBad?"bad":"ok"}">${icon(cBad||rBad?"close":"check")}<span>${cBad?`Wybrałeś: ${OD_CASE[k.c]}. `:""}<b>${OD_CASE[it.c]}${it.pl?", lm.":""}</b> – ${esc(w.t)}${rBad?` <small>(powód: ${esc((OD_WK.find(x=>x[0]===w.k)||[])[1]||"")})</small>`:""}</span></p>`};
  const card=(it,i)=>{const r=st.a[i],k=st.k[i]||{},sa=odStem(it.forms.map(f=>f[0])),sn=odStem(it.forms.map(f=>f[1]));
    const needC=tr&&steps!=="form"&&!r&&k.c==null,needR=tr&&steps==="reason"&&!r&&k.c!=null&&!k.r,formNow=!r&&!needC&&!needR;
    const gap=r?`<span class="odans ${(r.f!=null?r.f:r.ok)?"ok":"bad"}" lang="ru">${ruH(it.ans)}</span>`:formNow&&type?`<span class="odin" lang="ru">${esc(sa)}<input class="rukin" data-i="${i}" data-p="a" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Końcówka przymiotnika" size="3"> ${esc(sn)}<input class="rukin" data-i="${i}" data-p="n" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Końcówka rzeczownika" size="3"></span>`:`<span class="odgap">…</span>`;
    const [pre,post]=it.tpl.split("{}");
    let opts="";
    if(needC)opts=`<p class="odask">Jaki przypadek?</p><div class="kopts odcases">${[1,2,3,4,5].map(c=>`<button type="button" class="kopt" data-oc="${i}" data-v="${c}">${OD_CASE[c]}</button>`).join("")}</div>`;
    else if(needR)opts=`<p class="odask">Dlaczego?</p><div class="kopts odcases">${OD_WK.map(([v,l])=>`<button type="button" class="kopt" data-or="${i}" data-v="${v}">${esc(l)}</button>`).join("")}</div>`;
    else if(formNow&&!type){const rng=klRng(X?"x"+st.seed+i:"o"+d+i),cs=klShuf([0,1,2,3,4,5].filter(x=>it.forms[x].join(" ")!==it.ans),rng).slice(0,3);
      const all=klShuf([it.ans,...[...new Set(cs.map(x=>it.forms[x].join(" ")))]],rng);
      opts=`<div class="kopts">${all.map(o=>`<button type="button" class="kopt" lang="ru" data-i="${i}" data-v="${esc(o)}">${esc(o)}</button>`).join("")}</div>`}
    const showWhy=tr&&(r||k.c!=null&&!needR);/* przy pytaniu „Dlaczego?” powód jeszcze ukryty */
    return `<div class="ex odex${r?r.ok?" ok":" bad":""}${it.rv||it.rep?" odrep":""}" id="od${i}">${it.rep?`<p class="odtag">${icon("reset")}<span>Jeszcze raz</span></p>`:it.rv?`<p class="odtag">${icon("reset")}<span>Powtórka błędu</span></p>`:""}<p class="q"><span class="n">${i+1}.</span><span lang="ru">${ruH(pre)}</span>${gap}<span lang="ru">${ruH(post)}</span></p>
      <p class="odhint">${esc(it.plw)}${r&&!tr?` · <b>${OD_CASE[it.c]}${it.pl?", lm.":""}</b>`:""}</p>${C.odmPl&&it.plq?plVeil(it.plq):""}
      ${showWhy?why(it,k):""}${r&&r.f===false&&r.v?`<p class="odyour">Twoja odpowiedź: <s lang="ru">${esc(r.v)}</s></p>`:""}
      ${opts}${type&&formNow?`<div class="acts"><button type="button" class="btn primary small" data-chk="${i}">Sprawdź</button><button type="button" class="btn text small" data-give="${i}">Pokaż</button></div>`:""}</div>`};
  const stats=()=>{if(!tr)return "";const S2=store.get("odm:stat",{}),C=S2.c||{},T2=S2.t||{};
    const rows=[1,2,3,4,5].map(c=>{const x=C[c]||[0,0],p=x[1]?Math.round(100*x[0]/x[1]):null;return `<div class="odst"><span>${OD_CASE[c]}</span><span class="odbar"><i style="width:${p||0}%;background:${p==null?"transparent":p>=85?"var(--ok)":p>=60?"var(--warn)":"var(--bad)"}"></i></span><b>${p==null?"–":p+"%"}</b><small>${x[1]?x[0]+"/"+x[1]:""}</small></div>`}).join("");
    const tl=Object.entries(T2).map(([k,x])=>[k,x[1]-x[0],x[1]]).filter(x=>x[1]>0&&OD_TRAP[x[0]]).sort((a,b)=>b[1]-a[1]).slice(0,3);
    const cs=S2.cs||[0,0];
    return `<h3 class="dyh">Twoje przypadki</h3><div class="odstats">${rows}</div>${cs[1]?`<p class="lsub">Rozpoznawanie przypadku: ${Math.round(100*cs[0]/cs[1])}% (${cs[0]}/${cs[1]})</p>`:""}
      ${tl.length?`<h3 class="dyh">Najwięcej błędów</h3><div class="ios-list">${tl.map(([k,e,n])=>`<div class="irow static"><span class="lb">${esc(OD_TRAP[k])}</span><span class="val">${e} ${plural(e,"błąd","błędy","błędów")} z ${n}</span></div>`).join("")}</div>`:""}`};
  const draw=()=>{if(X){X.draw(card,stats,st);ruTap(el,"Odmiana bez końca");return}el.innerHTML=`<div class="sechead"><h2>Odmiana dnia</h2></div><p class="lsub">${tr?"Trening przypadków · ":""}${done()} z ${N()} · ${okN()} dobrze</p><div class="pbar" style="margin:10px 0 6px"><i style="width:${Math.round(done()*100/N())}%"></i></div>
    ${items.map(card).join("")}${stats()}${histCalBtn()}`;ruTap(el,"Odmiana dnia")};
  const redraw=()=>{const y=scrollY;draw();scrollTo(0,y)};
  const stat=(it,fok,k)=>{const S2=store.get("odm:stat",{c:{},t:{},cs:[0,0]});S2.c=S2.c||{};S2.t=S2.t||{};
    const c=S2.c[it.c]||[0,0];c[1]++;if(fok)c[0]++;S2.c[it.c]=c;odTraps(it).forEach(t=>{const x=S2.t[t]||[0,0];x[1]++;if(fok)x[0]++;S2.t[t]=x});
    if(k&&k.c!=null){S2.cs=S2.cs||[0,0];S2.cs[1]++;if(k.cok)S2.cs[0]++}store.set("odm:stat",S2)};
  /* błąd: wraca na koniec dzisiejszego zestawu i w kolejne dni (1, 3, 7) */
  const review=(it,ok)=>{if(!tr)return;const rv=store.get("odm:rev",{}),cur=rv[it.uk],core={};["uk","a","n","c","pl","tpl","pltr","forms","nom","ans","plw"].forEach(f=>{if(it[f]!==undefined)core[f]=it[f]});
    if(!ok){rv[it.uk]={it:core,due:d+1,step:0};if(!items.some((x,j)=>x.uk===it.uk&&!st.a[j]))items.push(Object.assign({},core,{rep:1}))}
    else if(cur&&it.rv){const stp=(cur.step||0)+1;if(stp>=3)delete rv[it.uk];else rv[it.uk]={it:cur.it,due:d+[1,3,7][stp],step:stp}}
    store.set("odm:rev",rv)};
  const answer=(i,v,give)=>{const it=items[i];if(st.a[i])return;const k=st.k[i]||{},fok=!give&&low(v)===low(it.ans),ok=fok&&k.cok!==false&&k.rok!==false;
    st.a[i]={v,ok,f:fok};st.tt=(st.tt||0)+aGap("odm");stat(it,fok,k);review(it,ok);save();
    try{feel(ok);act("c")}catch(e){}buzz(ok?12:20);if(X){st.streak=ok?(st.streak||0)+1:0;st.nTot=(st.nTot||0)+1;if(ok)st.okTot=(st.okTot||0)+1;save()}redraw();
    if(!X&&done()===N()){const y2=okN(),n=N();setTimeout(()=>celebrate({ms:st.tt||0,title:y2===n?"Bez żadnego błędu!":"Odmiana dnia zrobiona",sub:n+" "+plural(n,"zdanie","zdania","zdań"),y:y2,n:n-y2,yl:"dobrze",nl:"z błędem",perfect:y2===n}),500)}};
  el.onclick=e=>{const b=e.target.closest("button");if(!b)return;
    if(b.dataset.oc!=null){const i=+b.dataset.oc,c=+b.dataset.v,ok=c===items[i].c;st.k[i]={c,cok:ok};save();buzz(ok?8:[10,40,10]);try{sfx(ok?"ok":"no")}catch(e2){}redraw();return}
    if(b.dataset.or!=null){const i=+b.dataset.or,ok=b.dataset.v===odWhy(items[i]).k;st.k[i]=Object.assign({},st.k[i],{r:b.dataset.v,rok:ok});save();buzz(ok?8:[10,40,10]);try{sfx(ok?"ok":"no")}catch(e2){}redraw();return}
    if(b.classList.contains("kopt")){answer(+b.dataset.i,b.dataset.v);return}
    const chk=b.dataset.chk||b.dataset.give;if(chk!=null){const i=+chk,ins=el.querySelectorAll(`input[data-i="${i}"]`),it=items[i];
      const sa=odStem(it.forms.map(f=>f[0])),sn=odStem(it.forms.map(f=>f[1]));
      /* 8.49: końcówka rzeczownika bywa pusta (книг, сестёр) – wymagana jest tylko końcówka przymiotnika */
      if(b.dataset.chk!=null&&ins[0]&&!ins[0].value.trim()){toast("Wpisz końcówkę przymiotnika. Końcówka rzeczownika może być pusta, np. книг.","info");return}
      answer(i,sa+(ins[0]?ins[0].value.trim():"")+" "+sn+(ins[1]?ins[1].value.trim():""),b.dataset.give!=null)}};
  if(X)X.redraw=redraw;
  el.onkeydown=e=>{if(X&&e.key==="Enter"&&!e.target.matches("input")){const nx=el.querySelector("#oxnext");if(nx){e.preventDefault();nx.click();return}}if(e.key==="Enter"&&e.target.matches("input[data-i]")){e.preventDefault();const i=e.target.dataset.i;if(e.target.dataset.p==="a"){const n=el.querySelector(`input[data-i="${i}"][data-p="n"]`);if(n)n.focus()}else{const b=el.querySelector(`[data-chk="${i}"]`);if(b)b.click()}}};
  draw()}
/* ---------- 8.49: Odmiana bez końca (Nauka) ---------- */
const ODX_K=["odmKind","odmSteps","odmCases","odmC1","odmC2","odmC3","odmC4","odmC5","odmLevel","odmMode"];
function odxCfg(){const c=store.get("odx:cfg",{}),o={};ODX_K.forEach(k=>{o[k]=k in c?c[k]:S[k]});o.odmPl=!!c.odmPl;return o}
const odxSig=c=>ODX_K.map(k=>String(c[k])).join(",");
/* zdania układa ten sam generator co Odmiana dnia – na chwilę z ustawieniami gry */
function odxGen(cfg,used){const keep={};ODX_K.forEach(k=>{keep[k]=S[k];S[k]=cfg[k]});
  try{const r=Math.random;return odSet(used,r,odWant(r),1)[0]||null}finally{ODX_K.forEach(k=>{S[k]=keep[k]})}}
function odxView(sub){closeOverlays(true);VIEW="odmx";T=null;saveLast();const game=sub==="gra";
  const anim=enterClass(game?2:1);document.title="Gra: Odmiana · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-gram ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>${game?"Ustawienia gry":"Gry"}</span></button>
      <div class="appbar-title"><b>Gra: Odmiana</b></div></div></header>
    <main class="wrap section" id="odmx"></main></div>`;
  $("#back").onclick=()=>{if(!navLocked())goBack()};
  const el=$("#odmx");game?odxGame(el):odxMenu(el);scrollTo(0,0)}
function odxMenu(el){const c=odxCfg(),st=store.get("odx:st",null),cont=st&&st.sig===odxSig(c)&&(st.nTot||0)>0;
  const seg=(k,o)=>`<div class="iseg">${segHTML("ox-"+k,o,String(c[k]),"full")}</div>`;
  const row=(l,h)=>`<div class="gsrow"><span class="gsl">${l}</span>${h}</div>`;
  el.innerHTML=`${gHero({t:"Odmiana",d:"Zdania jak w Odmianie dnia, ale bez limitu. Błędy i statystyki przypadków są wspólne z zadaniem dnia.",
      stats:cont?[[st.nTot,plural(st.nTot,"zdanie","zdania","zdań")],[st.okTot||0,"dobrze","g"],[st.streak||0,"z rzędu"]]:[],
      acts:`<button type="button" class="btn primary" id="oxgo">${icon("play")}<span>${cont?"Graj dalej":"Zacznij"}</span></button>${cont?`<button type="button" class="btn" id="oxnew">${icon("reset")}<span>Od zera</span></button>`:""}`})}
    <h3 class="ios-h">Ustawienia gry</h3><div class="gset">
    ${row("Tryb",seg("odmKind",[["std","Zwykła"],["train","Trening przypadków"]]))}
    ${c.odmKind==="train"?row("Kroki w zdaniu",seg("odmSteps",[["case","Przypadek → forma"],["reason","Przypadek → powód → forma"],["form","Tylko forma"]]))+
      row("Przypadki",seg("odmCases",[["all","Wszystkie"],["auto","Gdzie się mylę"],["pick","Wybrane"]])+(c.odmCases==="pick"?`<div class="chips oxc">${[1,2,3,4,5].map(k=>`<button type="button" class="chip" data-oc="${k}" aria-pressed="${c["odmC"+k]!==false}">${OD_CASE[k]}</button>`).join("")}</div>`:"")):""}
    ${row("Zdania",seg("odmLevel",[["easy","Łatwiejsze"],["hard","Trudniejsze"]]))}
    ${row("Odpowiadanie",seg("odmMode",[["click","Klikam formę"],["type","Wpisuję końcówki"]]))}
    ${row("Tłumaczenie",`<div class="chips gqc"><button type="button" class="chip" id="oxpl" aria-pressed="${c.odmPl}">Zdanie po polsku</button></div>`)}</div>
    `;
  el.onclick=e=>{const b=e.target.closest("button");if(!b)return;const cf=store.get("odx:cfg",{}),set=(k,v)=>{const now=odxCfg();now[k]=v;store.set("odx:cfg",Object.assign(cf,now));buzz(6);const y=scrollY;odxMenu(el);scrollTo(0,y)};
    const sg=b.closest(".seg");if(sg&&b.dataset.v!=null){set(sg.id.slice(3),b.dataset.v);return}
    if(b.dataset.oc){const k="odmC"+b.dataset.oc,now=odxCfg();if(now[k]!==false&&[1,2,3,4,5].filter(x=>now["odmC"+x]!==false).length<2){toast("Zostaw co najmniej jeden przypadek","info");return}set(k,now[k]===false);return}
    if(b.id==="oxpl"){set("odmPl",!c.odmPl);return}
    if(b.id==="oxnew"){store.del("odx:st");toast("Licznik gry wyzerowany","info");odxMenu(el);return}
    if(b.id==="oxgo"){buzz(8);hpush("odmiana/gra");route()}}}
function odxGame(el){const cfg=odxCfg(),sig=odxSig(cfg);let st=store.get("odx:st",null);
  if(!st||st.sig!==sig||!Array.isArray(st.items))st={sig,seed:Date.now()%1e6,items:[],a:{},k:{},nTot:0,okTot:0,streak:0,view:0};
  const used=new Set(store.get("odx:used",[]));
  const pend=()=>st.items.findIndex((x,i)=>!st.a[i]);
  const more=()=>{let i=pend();if(i<0){const it=odxGen(cfg,used);if(!it){toast("Nie udało się ułożyć zdania. Zmień ustawienia","info");return}
      used.add(it.uk);store.set("odx:used",[...used].slice(-600));st.items.push(it);i=st.items.length-1}
    /* starsze zdania nie są potrzebne – zostaje ostatnie (do podglądu) */
    if(i>20){const cut=i-1;st.items.splice(0,cut);const a={},k={};Object.keys(st.a).forEach(j=>{if(+j>=cut)a[j-cut]=st.a[j]});Object.keys(st.k).forEach(j=>{if(+j>=cut)k[j-cut]=st.k[j]});st.a=a;st.k=k;i-=cut;st.seed++}
    st.view=i;store.set("odx:st",st)};
  if(st.view==null||!st.items[st.view])more();
  const X={cfg,st,draw:(card,stats,s2)=>{const i=s2.view,it=s2.items[i],ans=!!s2.a[i];
    el.innerHTML=`<p class="lsub oxst"><span><b>${s2.nTot||0}</b> ${plural(s2.nTot||0,"zdanie","zdania","zdań")}</span><span class="g"><b>${s2.okTot||0}</b> dobrze</span><span><b>${s2.streak||0}</b> z rzędu</span></p>
      ${it?card(it,i).replace(/<span class="n">\d+\.<\/span>/,""):""}
      ${ans?`<div class="acts gqnext"><button type="button" class="btn primary" id="oxnext">${icon("right")}<span>Następne zdanie</span></button></div>`:""}
      ${stats()}`;
    const nx=el.querySelector("#oxnext");if(nx){nx.onclick=e=>{e.stopPropagation();buzz(6);more();X.redraw();scrollTo(0,0)};setTimeout(()=>{try{nx.focus({preventScroll:true})}catch(_){}},30)}
    else{const inp=el.querySelector("input[data-i]");if(inp&&DEV!=="phone")inp.focus({preventScroll:true})}}};
  dyOdm(el,X)}
/* ---------- 8.52: generator zadań do gier (imiesłowy i tryb rozkazujący) ----------
   Imiesłowy: odmiana jak przymiotnik (-щий/-ший jak хороший, -ый jak новый), -ся zawsze; zdania z szablonów Odmiany dnia.
   Każde zadanie mówi, jaki imiesłów / jaką formę utworzyć; po błędzie – wyjaśnienie krok po kroku. */
const PD_H={m:["ый","ого","ому","ый","ым","ом"],f:["ая","ой","ой","ую","ой","ой"],n:["ое","ого","ому","ое","ым","ом"],p:["ые","ых","ым","ые","ыми","ых"]};
const PD_S={m:["ий","его","ему","ий","им","ем"],f:["ая","ей","ей","ую","ей","ей"],n:["ее","его","ему","ее","им","ем"],p:["ие","их","им","ие","ими","их"]};
/* forma imiesłowu: nom – r. męski, g – m/f/n, c – przypadek 0–5, anim – żywotny (biernik), pl – liczba mnoga; zwraca [forma, końcówka, wzór] */
function pDecl(nom,g,c,anim,pl){let w=nom,sja="";if(w.endsWith("ся")){sja="ся";w=w.slice(0,-2)}
  const hard=/ый$/.test(w),E=hard?PD_H:PD_S,st=w.slice(0,-2),k=pl?"p":g;let e=E[k][c];
  if(c===3&&anim&&(pl||g==="m"))e=E[k][1];
  return [st+e+sja,e,hard?"новый":"хороший"]}
const GCASE=["mianownik","dopełniacz","celownik","biernik","narzędnik","miejscownik"],GGEN={m:"r. męski",f:"r. żeński",n:"r. nijaki"};
const gForm=(g,c,anim,pl)=>GCASE[c]+", "+(pl?"lm.":"lp., "+GGEN[g])+(c===3&&(pl||g==="m")?(anim?" (żywotny)":" (nieżywotny)"):"");
const PT_L={cter:"imiesłów czynny teraźniejszy",cprz:"imiesłów czynny przeszły",bter:"imiesłów bierny teraźniejszy",bprz:"imiesłów bierny przeszły",przys:"imiesłów przysłówkowy"};
/* jak powstaje imiesłów (krok 1 wyjaśnienia) */
function ptHow(type,inf,nom,base){const refl=/ся$/.test(nom),r=refl?" Na końcu zawsze -ся (także po samogłosce).":"";
  if(type==="cter"){const b=base||"",m=b.match(/(ут|ют|ат|ят)(ся)?$/),suf=m?{ут:"-ущ-",ют:"-ющ-",ат:"-ащ-",ят:"-ящ-"}[m[1]]:"-щ-";
    return `Od czasownika niedokonanego. Bierzemy formę <b lang="ru">они ${esc(b||"…")}</b>, odcinamy <b>-т</b> i dodajemy <b>-щ-</b> ${m?`(${esc("-"+m[1]+" → "+suf)})`:""} + <b>-ий</b> → <b lang="ru">${esc(nom)}</b>.${r}`}
  if(type==="cprz"){const b=base||"",l=/л(ся)?$/.test(b);return `Bierzemy czas przeszły <b lang="ru">он ${esc(b)}</b>. ${l?"Temat na samogłoskę: odcinamy <b>-л</b>, dodajemy <b>-вш-</b>":"Nie ma -л (temat na spółgłoskę): dodajemy <b>-ш-</b>"} + <b>-ий</b> → <b lang="ru">${esc(nom)}</b>.${/шедш/.test(nom)?" Uwaga: идти i pochodne mają temat шед-.":""}${/едш|етш/.test(nom)?" Uwaga: czasowniki z д/т (вести, цвести) – temat z д/т + -ш-.":""}${r}`}
  if(type==="bter"){if(/ава/.test(inf)&&/аваемый$/.test(nom))return `Czasowniki na <b>-авать</b> tworzą go od bezokolicznika: <b lang="ru">${esc(inf.replace(/ть$/,"-ть"))}</b> → <b>-ва-</b> zostaje + <b>-емый</b> → <b lang="ru">${esc(nom)}</b>.`;
    return `Od czasownika niedokonanego przechodniego. Bierzemy formę <b lang="ru">мы ${esc(base||"…")}</b> i dodajemy <b>-ый</b> (I koniugacja <b>-емый</b>, II <b>-имый</b>) → <b lang="ru">${esc(nom)}</b>.`}
  if(type==="bprz"){const how=/[ая]нный$/.test(nom)?"bezokolicznik na <b>-ать / -ять</b> (i -еть) → <b>-нн-</b>":/[её]нный$/.test(nom)?"bezokolicznik na <b>-ить / -ти</b> → <b>-енн- / -ённ-</b>; <b>и</b> znika, a spółgłoska może się wymienić (с→ш, т→щ/ч, д→жд/ж, б/п/в/м → бл/пл/вл/мл)":"krótkie tematy (-ыть, -уть, -ять/-ать z odmianą -ну/-му, -ереть, -оть) → <b>-т-</b>";
    return `Od czasownika (zwykle dokonanego) przechodniego: ${how} → <b lang="ru">${esc(inf)}</b> → <b lang="ru">${esc(nom)}</b>.`}
  if(type==="przys")return /[ая](сь)?$/.test(nom)?`Niedokonany: forma <b lang="ru">они</b> bez końcówki + <b>-я</b> (po ж, ш, ч, щ: <b>-а</b>) → <b lang="ru">${esc(nom)}</b>. Imiesłów przysłówkowy się nie odmienia.`:`Dokonany: temat bezokolicznika + <b>-в</b> (zwrotne <b>-вшись</b>) → <b lang="ru">${esc(nom)}</b>. Imiesłów przysłówkowy się nie odmienia.`;
  return ""}
/* krok 2: zgoda z rzeczownikiem */
const ptAgree=(nom,g,c,anim,pl,noun)=>{const [f,e,wz]=pDecl(nom,g,c,anim,pl);
  return `${noun?`Rzeczownik <b lang="ru">${esc(noun)}</b> stoi w formie: `:"Potrzebna forma: "}<b>${gForm(g,c,anim,pl)}</b>${c===3&&anim&&(pl||g==="m")?" – biernik żywotny = dopełniacz":""}. Imiesłów odmienia się jak <b lang="ru">${wz}</b>: końcówka <b lang="ru">-${e}</b>${/ся$/.test(nom)?" + -ся":""} → <b lang="ru">${esc(f)}</b>.`};
/* frazy z imiesłowem dopasowane do rzeczowników: [bezokolicznik, typ, forma (r. m.), forma bazowa do wyjaśnienia, dopowiedzenie, rzeczowniki ("H" = osoby), polski] */
const PH=[
 ["работать","cter","работающий","работают","в банке","H","pracujący w banku"],["жить","cter","живущий","живут","в Москве","H","mieszkający w Moskwie"],
 ["учиться","cter","учащийся","учатся","в университете","H","uczący się na uniwersytecie"],["изучать","cter","изучающий","изучают","русский язык","H","uczący się rosyjskiego"],
 ["говорить","cter","говорящий","говорят","по-русски","H","mówiący po rosyjsku"],["заниматься","cter","занимающийся","занимаются","спортом","H","uprawiający sport"],
 ["интересоваться","cter","интересующийся","интересуются","политикой","H","interesujący się polityką"],["писать","cter","пишущий","пишут","статьи о России","H","piszący artykuły o Rosji"],
 ["преподавать","cter","преподающий","преподают","историю","учитель преподаватель","uczący historii"],
 ["находиться","cter","находящийся","находятся","в центре города","дом музей театр магазин библиотека здание парк площадь","znajdujący się w centrum miasta"],
 ["стоять","cter","стоящий","стоят","на углу","дом здание магазин машина","stojący na rogu"],["строиться","cter","строящийся","строятся","на нашей улице","дом здание театр музей библиотека","budowany przy naszej ulicy"],
 ["приехать","cprz","приехавший","приехал","из Петербурга","H","który przyjechał z Petersburga"],["вернуться","cprz","вернувшийся","вернулся","из отпуска","H","który wrócił z urlopu"],
 ["уехать","cprz","уехавший","уехал","за границу","H","który wyjechał za granicę"],["работать","cprz","работавший","работал","в банке","H","który pracował w banku"],
 ["жить","cprz","живший","жил","в Сибири","H","który mieszkał na Syberii"],["написать","cprz","написавший","написал","эту статью","журналист писатель студентка преподаватель учитель","który napisał ten artykuł"],
 ["помочь","cprz","помогший","помог","нам","H","który nam pomógł"],["принести","cprz","принёсший","принёс","цветы","H","który przyniósł kwiaty"],
 ["прийти","cprz","пришедший","пришёл","на встречу","H","który przyszedł na spotkanie"],["стоять","cprz","стоявший","стоял","здесь раньше","дом здание магазин","który stał tu wcześniej"],
 ["уважать","bter","уважаемый","уважаем","всеми","учитель преподаватель врач писатель журналист","szanowany przez wszystkich"],
 ["любить","bter","любимый","любим","всеми","учитель писатель бабушка город парк театр фильм озеро море книга","kochany przez wszystkich"],
 ["посещать","bter","посещаемый","посещаем","туристами","музей театр парк город озеро площадь библиотека","odwiedzany przez turystów"],
 ["обсуждать","bter","обсуждаемый","обсуждаем","всеми","фильм книга письмо","omawiany przez wszystkich"],["читать","bter","читаемый","читаем","студентами","книга письмо","czytany przez studentów"],
 ["издавать","bter","издаваемый","издаём","в Париже","книга","wydawany w Paryżu"],["критиковать","bter","критикуемый","критикуем","журналистами","фильм книга писатель","krytykowany przez dziennikarzy"],
 ["поддерживать","bter","поддерживаемый","поддерживаем","молодёжью","писатель журналист фильм театр","popierany przez młodzież"],
 ["построить","bprz","построенный","","в прошлом веке","дом здание театр музей библиотека","zbudowany w zeszłym wieku"],["открыть","bprz","открытый","","недавно","магазин музей театр парк библиотека","niedawno otwarty"],
 ["купить","bprz","купленный","","вчера","книга машина платье подарок","kupiony wczoraj"],["написать","bprz","написанный","","известным писателем","книга письмо","napisany przez znanego pisarza"],
 ["получить","bprz","полученный","","вчера","письмо подарок книга","otrzymany wczoraj"],["снять","bprz","снятый","","в Москве","фильм","nakręcony w Moskwie"],
 ["прочитать","bprz","прочитанный","","мной","книга письмо","przeczytany przeze mnie"],["закрыть","bprz","закрытый","","на ремонт","магазин музей театр библиотека парк","zamknięty z powodu remontu"],
 ["пригласить","bprz","приглашённый","","на встречу","H","zaproszony na spotkanie"],["наградить","bprz","награждённый","","премией","писатель журналист врач учитель преподаватель","nagrodzony nagrodą"],
 ["выбрать","bprz","выбранный","","нами","город подарок платье книга фильм машина","wybrany przez nas"],["забыть","bprz","забытый","","всеми","писатель фильм книга город","zapomniany przez wszystkich"],
 ["сделать","bprz","сделанный","","своими руками","подарок платье","zrobiony własnymi rękami"]];
const PT_PERS=Object.keys(OD_N).filter(n=>OD_N[n][1]);
const pick1=(a,r)=>a[Math.floor(r()*a.length)];
/* zadanie: imiesłów w zdaniu (z szablonów Odmiany dnia) */
function genPtSent(types,r,cat){for(let guard=0;guard<300;guard++){
  const ph=pick1(PH.filter(x=>types.includes(x[1])),r);if(!ph)return null;const [inf,type,nom,base,compl,ns,plp]=ph;
  const nouns=ns==="H"?PT_PERS:ns.split(" "),n=pick1(nouns,r),[g,anim]=OD_N[n],place=OD_PLACES.includes(n);
  const kind=anim?"h":place&&r()<.5?"p":"t",tp=pick1(OD_TH[kind],r);if(tp[4]&&!tp[4].includes(n))continue;if(tp[1].includes(n.slice(0,5)))continue;
  const pl=!tp[3]&&r()<.4,c=tp[0],nf=pl?OD_PL[n].split(" ")[c]:OD_N[n][2+c],[ans]=pDecl(nom,g,c,anim,pl),pg=plG(n);
  const plq=plFill(GPL().T[kind][OD_TH[kind].indexOf(tp)],n,k=>{const x=plPhr(plp,pg,k,pl);return plN(n,k,pl)+(/^któr/.test(x)?", "+x+"\u0001":" "+x)}).replace(/\u0001(?=[.,!?…;:]|$)/g,"").replace(/\u0001/g,",");
  const na=OD_NA.includes(n);let tpl=odFix(tp[1].replace("{в}",na?"на":"в").replace("{В}",na?"На":"В"),nf);
  const i=tpl.indexOf("{}"),after=tpl.slice(i+2),end=/^\s*[.,!?…]/.test(after);
  const q=tpl.slice(0,i)+nf+", ("+inf+") ___ "+compl+(end?"":",")+after;
  const opts=[...new Set([ans,...[0,1,2,3,4,5].map(k=>pDecl(nom,g,k,anim,pl)[0]),pDecl(nom,g,c,anim,!pl)[0]])].slice(0,6);
  const alt=PH.find(x=>x[0]===inf&&x[1]!==type);if(alt)opts.push(pDecl(alt[2],g,c,anim,pl)[0]);
  const fo=cat==="forma";
  return {key:(fo?"f|":"g|")+type+"|"+inf+"|"+n+"|"+c+"|"+(pl?1:0)+"|"+tp[1].slice(0,12),type,cat:fo?"forma":"wybor",gen:1,q,plq,
    sub:fo?`Utwórz ${PT_L[type]} od „${inf}” w formie pasującej do zdania.`:`Wstaw ${PT_L[type]} od „${inf}” – w przypadku, liczbie i rodzaju rzeczownika „${nf}”.`,
    K:{a:[ans],k:ans,pl:`${tp[2]} (… = ${OD_N[n][8]}${pl?", lm.":""} – ${plp})`,opts:[...new Set(opts)],
      why:[ptHow(type,inf,nom,base),ptAgree(nom,g,c,anim,pl,nf)]}}}
  return null}
/* zadanie: forma imiesłowu od bezokolicznika – zawsze w zdaniu (przysłówkowy: zdania z grypl.js, pozostałe: jak „Wybór formy w zdaniu”) */
function genPtForm(types,r){const ok=types.filter(t=>PT_L[t]);if(!ok.length)return null;const type=pick1(ok,r);
  if(type!=="przys")return genPtSent([type],r,"forma");
  const z=pick1(GPL().PZ,r);if(!z)return null;
  return {key:"f|przys|"+z[0]+"|"+z[2].slice(0,14),type,cat:"forma",gen:1,q:z[2],plq:z[3],sub:`Utwórz ${PT_L.przys} od „${z[0]}”.`,
    K:{a:[z[1]],k:z[1],pl:z[3],opts:[...new Set([z[1],...z[4].split(" ")])],why:[ptHow("przys",z[0],z[1],"")]}}}
/* ---------- tryb rozkazujący ---------- */
const RZ_WHY={v:(x,o)=>`Forma <b lang="ru">они ${esc(o)}</b> – po odcięciu końcówki temat kończy się na <b>samogłoskę</b> → <b>-й / -йте</b>.`,
  e:(x,o)=>`Forma <b lang="ru">они ${esc(o)}</b> – temat na <b>spółgłoskę</b>, a w formie <b>я</b> akcent pada na <b>końcówkę</b> → <b>-и / -ите</b>.`,
  s:(x,o)=>`Forma <b lang="ru">они ${esc(o)}</b> – temat na <b>spółgłoskę</b>, a w formie <b>я</b> akcent pada na <b>temat</b> → <b>-ь / -ьте</b>. Wymiana spółgłoski z formy я nie przechodzi do rozkazu.`,
  x:x=>/ава/.test(x[0])?"Czasowniki na <b>-авать</b> tworzą rozkaz od bezokolicznika – <b>-ва-</b> zostaje: дава-ть → давай.":/^(пить|бить|лить|шить)$/.test(x[0])?"<b>пить, бить, лить, шить</b> mają w rozkazie <b>-ей</b>: пей, бей, лей, шей.":x[0]==="помнить"?"Po <b>dwóch spółgłoskach</b> zawsze <b>-и</b>, nawet gdy akcent pada na temat: по́мни.":"Forma <b>nieregularna</b> – trzeba ją zapamiętać."};
const rzWhy=x=>{const o=String(x[1]).split(" (")[0].replace(/́/g,""),pl=s=>s.replace(/́/g,"");
  return [RZ_WHY[x[5]](x,o),`${/ся$/.test(x[0])?"Zwrotny: po samogłosce <b>-ся</b>, po spółgłosce <b>-сь</b>. ":""}<b>ты</b>: <b lang="ru">${esc(pl(x[2]))}</b>, <b>вы</b> (kilka osób albo grzecznie): <b lang="ru">${esc(pl(x[3]))}</b> = forma ты + <b>-те</b>.`]};
function genRzForm(types,r){const V=window.ROSYJSKI_ROZKAZ||[],RZ=GPL().RZ;const ks=types.filter(t=>t==="ty"||t==="vy");if(!V.length||!ks.length)return null;
  const x=pick1(V.filter(v=>RZ[v[0]]),r);if(!x)return null;const z=RZ[x[0]],k=pick1(ks,r),vy=k==="vy",pl=s=>s.replace(/́/g,""),ans=pl(x[vy?3:2]),o=pl(String(x[1]).split(" (")[0]);
  const t=pl(x[2]),oth=/и$/.test(t)?t.slice(0,-1)+"ь":/[ьй]$/.test(t)?t.slice(0,-1)+"и":t+"и",lc=s=>s.charAt(0).toLowerCase()+s.slice(1),dot=s=>/[.!?]$/.test(s)?"":".";
  const q=(vy?"Друзья, ":"Саша, ")+lc(z[0]).replace("___",`(${x[0]}) ___`)+dot(z[0]),plq=plFix((vy?"Przyjaciele, ":"Saszo, ")+lc(z[2]).replace("{}",vy?z[1].replace(/^(\S+)/,"$1cie"):z[1])+dot(z[2]));
  return {key:"rf|"+x[0]+"|"+k,type:k,cat:"forma",gen:1,q,plq,sub:`Utwórz tryb rozkazujący – forma na „${vy?"вы":"ты"}”${x[4]?` (${x[4]})`:""}.`,
    K:{a:[ans],k:ans,pl:plq,opts:[...new Set([ans,pl(x[vy?2:3]),vy?oth+"те":oth,x[0],o])],why:rzWhy(x)}}}
/* pary aspektowe: [ndk, ты, вы, dk, ты, вы, dopełnienie, polski, ostrzeżenie OK, czynność powtarzalna OK, мы dk, он dk] */
const AP=[["открывать","открывай","открывайте","открыть","открой","откройте","окно","otworzyć okno",0,1,"откроем","откроет"],["закрывать","закрывай","закрывайте","закрыть","закрой","закройте","дверь","zamknąć drzwi",0,1,"закроем","закроет"],
 ["читать","читай","читайте","прочитать","прочитай","прочитайте","этот текст","przeczytać ten tekst",0,1,"прочитаем","прочитает"],["писать","пиши","пишите","написать","напиши","напишите","письмо","napisać list",0,1,"напишем","напишет"],
 ["звонить","звони","звоните","позвонить","позвони","позвоните","маме","zadzwonić do mamy",0,1,"позвоним","позвонит"],["покупать","покупай","покупайте","купить","купи","купите","хлеб","kupić chleb",0,1,"купим","купит"],
 ["рассказывать","рассказывай","рассказывайте","рассказать","расскажи","расскажите","о себе","opowiedzieć o sobie",0,0,"расскажем","расскажет"],["повторять","повторяй","повторяйте","повторить","повтори","повторите","новые слова","powtórzyć nowe słowa",0,1,"повторим","повторит"],
 ["готовить","готовь","готовьте","приготовить","приготовь","приготовьте","ужин","przygotować kolację",0,1,"приготовим","приготовит"],["делать","делай","делайте","сделать","сделай","сделайте","домашнее задание","zrobić zadanie domowe",0,1,"сделаем","сделает"],
 ["говорить","говори","говорите","сказать","скажи","скажите","правду","powiedzieć prawdę",0,1,"скажем","скажет"],["брать","бери","берите","взять","возьми","возьмите","зонт","wziąć parasol",0,1,"возьмём","возьмёт"],
 ["показывать","показывай","показывайте","показать","покажи","покажите","фотографии","pokazać zdjęcia",0,0,"покажем","покажет"],
 ["забывать","забывай","забывайте","забыть","забудь","забудьте","ключи","zapomnieć kluczy",1,0],["опаздывать","опаздывай","опаздывайте","опоздать","опоздай","опоздайте","на поезд","spóźnić się na pociąg",1,0],
 ["терять","теряй","теряйте","потерять","потеряй","потеряйте","паспорт","zgubić paszport",1,0],["падать","падай","падайте","упасть","упади","упадите","","przewrócić się",1,0],
 ["разбивать","разбивай","разбивайте","разбить","разбей","разбейте","чашку","stłuc filiżankę",1,0],["простужаться","простужайся","простужайтесь","простудиться","простудись","простудитесь","","przeziębić się",1,0]];
function genRzSent(types,r){const ok=types.filter(t=>t==="asp"||t==="dav");if(!ok.length)return null;const type=pick1(ok,r);
  for(let guard=0;guard<50;guard++){const p=pick1(AP,r),vy=r()<.5,i=vy?2:1,ndk=p[i],pf=p[3+i],c=p[6]?" "+p[6]:"",who=vy?"вы":"ты";
    const z=GPL().AP[AP.indexOf(p)]||["","","","",""],vf=s=>vy?s.replace(/^(\S+)/,"$1cie"):s,my=s=>s.replace(/^(\S+)/,"$1my"),ob=s=>s?" "+s:"";
    if(type==="asp"){const ctx=pick1([0,1,2,3],r);
      if((ctx===0||ctx===2)&&p[8])continue;if(ctx===2&&!p[9])continue;if(ctx===3&&!p[8])continue;
      const L=[[`Пожалуйста, ___${c}.`,pf,"Jednorazowa, konkretna prośba → aspekt <b>dokonany</b>."],[`Не ___${c}!`,ndk,"Zakaz (<b>не</b> + rozkaz: nie rób tego) → aspekt <b>niedokonany</b>."],
        [`___${c} каждый день.`,ndk,"Czynność powtarzana, ogólna rada → aspekt <b>niedokonany</b>."],[`Смотри${vy?"те":""}, не ___${c}!`,pf,"Ostrzeżenie (uważaj, żeby się nie stało) → <b>не</b> + aspekt <b>dokonany</b>."]][ctx];
      const plq=z[0]?plFix([`Proszę, ${vf(z[1])}${ob(z[3])}.`,`Nie ${vf(z[0])}${ob(z[4])}!`,`${vf(z[0])}${ob(z[3])} codziennie.`,`Uważaj${vy?"cie":""}, nie ${vf(z[1])}${ob(z[4])}!`][ctx]):"";
      return {key:"ra|"+p[0]+"|"+ctx+"|"+i,type:"asp",cat:"wybor",gen:1,q:L[0].replace("___",`(${p[0]} / ${p[3]}) ___`),plq,sub:`Wybierz aspekt i utwórz rozkaz na „${who}”.`,
        K:{a:[L[1]],k:L[1],pl:p[7],opts:[p[1],p[2],p[4],p[5]],
          why:[L[2],`Pary: <b lang="ru">${esc(p[0])}</b> (ndk) → <b lang="ru">${esc(ndk)}</b>; <b lang="ru">${esc(p[3])}</b> (dk) → <b lang="ru">${esc(pf)}</b>. Na „${who}”: ${vy?"forma z <b>-те</b>":"forma bez -те"}.`]}}}
    if(!p[10])continue;const ctx=pick1([0,1,2],r);
    if(ctx===2&&!p[9])continue;
    const L=[[`Давайте ___${c}!`,p[10],`<b>Давайте</b> + forma <b>мы</b> czasownika <b>dokonanego</b> – zachęta do jednej konkretnej czynności: ${esc(p[3])} → мы ${esc(p[10])}.`,"Давайте + forma мы czasownika dokonanego (jedna czynność)"],
      [`Пусть он ___${c}.`,p[11],`<b>Пусть</b> + 3. osoba (он / она / они): niech zrobi = czas przyszły dokonany ${esc(p[3])} → он ${esc(p[11])}.`,"Пусть + forma он czasownika dokonanego"],
      [`Давайте ___${c} каждый день!`,p[0],`<b>Давайте</b> + <b>bezokolicznik niedokonany</b> – zachęta do czynności ogólnej, powtarzanej.`,"Давайте + bezokolicznik niedokonany (czynność powtarzana)"]][ctx];
    const plq=z[0]?plFix([`${my(z[1])}${ob(z[3])}!`,`Niech on ${z[2]}${ob(z[3])}.`,`${my(z[0])}${ob(z[3])} codziennie!`][ctx]):"";
    return {key:"rd|"+p[0]+"|"+ctx,type:"dav",cat:"wybor",gen:1,q:L[0].replace("___",`(${p[0]} / ${p[3]}) ___`),plq,sub:`Wstaw właściwą formę: ${L[3]}.`,
      K:{a:[L[1]],k:L[1],pl:p[7],opts:[...new Set([p[10],p[11],p[0],p[3],p[4]])],why:[L[2]]}}}
  return null}
/* jedno wygenerowane zadanie do gry; null – brak w wybranym zakresie */
function gqGen(kind,cfg,r){r=r||Math.random;const cats=cfg.cats.filter(c=>c==="forma"||c==="wybor");if(!cats.length)return null;
  for(let i=0;i<6;i++){const c=pick1(cats,r),t=kind==="im"?(c==="forma"?genPtForm(cfg.types,r):genPtSent(cfg.types,r)):(c==="forma"?genRzForm(cfg.types,r):genRzSent(cfg.types,r));if(t)return t}
  return null}
/* ======================================================================
   Asystent AI: Google Gemini z kluczem użytkownika (Google AI Studio), wołany prosto z telefonu
   Ustawienia → Asystent AI (klucz „ai:cfg” synchronizuje się jak postęp). Bez klucza AI jest wyłączone.
   ====================================================================== */
const aiSaveIn=()=>{const g=$("#aigkey");if(g)store.set("ai:cfg",{gkey:g.value.trim()})};
const aiCfg=()=>{const c=store.get("ai:cfg",{})||{};return {gkey:String(c.gkey||"").trim()}};
const aiSt=()=>aiOn()?"Klucz zapisany.":"Bez klucza działa wszystko poza AI.";
const aiOn=()=>aiCfg().gkey.length>=20;
const GEM_URL="https://generativelanguage.googleapis.com/v1beta/models/",GEM_MODELS=["gemini-flash-latest","gemini-2.5-flash","gemini-2.0-flash"],GEM_FAST=["gemini-flash-lite-latest","gemini-2.5-flash-lite","gemini-2.0-flash"];let GEM_M=0,GEM_FM=0;
/* wiadomości w stylu OpenAI → Gemini (system → systemInstruction, obrazki data: → inlineData) */
function gemBody(msgs,o){const sys=[],contents=[];
  msgs.forEach(m=>{const parts=(Array.isArray(m.content)?m.content:[{type:"text",text:m.content}]).map(x=>{if(x.type==="image_url"){const u=(x.image_url&&x.image_url.url)||"",mm=u.match(/^data:([^;]+);base64,(.*)$/);return mm?{inlineData:{mimeType:mm[1],data:mm[2]}}:null}return {text:String(x.text||"")}}).filter(Boolean);
    if(m.role==="system")sys.push(...parts);else{const role=m.role==="assistant"?"model":"user",l=contents[contents.length-1];if(l&&l.role===role)l.parts.push(...parts);else contents.push({role,parts})}});
  const b={contents,generationConfig:{temperature:o.temp==null?.4:o.temp}};if(o.fast&&o.max)b.generationConfig.maxOutputTokens=o.max;if(sys.length)b.systemInstruction={parts:sys};return b}
async function aiAsk(msgs,o){o=o||{};const c=aiCfg();if(!aiOn())throw new Error("cfg");if(!isOnline())throw new Error("offline");
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),o.timeout||45000),chk=r=>{if(r.status===401||r.status===403)throw new Error("auth");if(r.status===429)throw new Error("limit")};
  try{let out="";
    for(let i=0;;i++){const ML=o.fast?GEM_FAST:GEM_MODELS,mi=o.fast?GEM_FM:GEM_M;const r=await fetch(GEM_URL+ML[mi]+":generateContent",{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json","x-goog-api-key":c.gkey},body:JSON.stringify(gemBody(msgs,o))});
        if(r.status===404&&mi<ML.length-1&&i<ML.length){if(o.fast)GEM_FM++;else GEM_M++;continue}
        if(r.status===400){const t=await r.text();if(/API_KEY|api key/i.test(t))throw new Error("auth");throw new Error("http")}chk(r);if(!r.ok)throw new Error("http");
        const j=await r.json(),cd=j&&j.candidates&&j.candidates[0];out=((cd&&cd.content&&cd.content.parts)||[]).filter(x=>!x.thought).map(x=>x.text||"").join("");break}
    out=String(out).replace(/<think>[\s\S]*?<\/think>/g,"").trim();if(!out)throw new Error("empty");return out}
  finally{clearTimeout(tm)}}
const aiErr=e=>{const m=e&&e.message;return m==="cfg"?"Najpierw wklej klucz AI (Ustawienia → Asystent AI).":m==="offline"?"Brak internetu.":m==="auth"?"Klucz AI nie działa. Sprawdź go w ustawieniach.":m==="limit"?"Darmowy limit AI chwilowo się wyczerpał. Spróbuj za chwilę.":e&&e.name==="AbortError"?"AI nie odpowiedziało na czas.":"Nie udało się połączyć z AI."};
/* JSON z odpowiedzi modelu (bywa w ```json … ``` albo z tekstem wokół) */
function aiJSON(t){const s=String(t||"").replace(/```(?:json)?/gi,""),a=s.indexOf("["),b=s.indexOf("{"),i=a<0?b:b<0?a:Math.min(a,b);if(i<0)return null;
  try{return JSON.parse(s.slice(i,(s[i]==="["?s.lastIndexOf("]"):s.lastIndexOf("}"))+1))}catch(e){return null}}
/* tekst modelu → bezpieczny HTML: **pogrubienie**, punkty, akapity */
const aiHTML=t=>esc(String(t||"").trim()).replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/^\s*[-*•]\s+/gm,"• ").replace(/^#+\s*/gm,"").replace(/\n{2,}/g,"<br><br>").replace(/\n/g,"<br>");
const AI_SYS="Jesteś nauczycielem rosyjskiego dla polskiego studenta rosjoznawstwa (poziom B1–B2). Piszesz po polsku, krótko i konkretnie, bez wstępów. Rosyjskie słowa piszesz cyrylicą.";
/* tłumaczenie przez AI (Newsy, słowa spoza słownika) – null, gdy się nie uda */
async function aiTranslate(text){const one=!/\s/.test(String(text).trim());
  try{let r=await aiAsk([{role:"system",content:"Tłumaczysz z rosyjskiego na polski. Zwracasz wyłącznie tłumaczenie – bez cudzysłowów, komentarzy, transkrypcji i wyjaśnień."},
      {role:"user",content:one?"Słowo: "+text+"\nPodaj 1–3 najczęstsze polskie znaczenia, po przecinku (dla odmienionej formy – znaczenia formy podstawowej).":"Przetłumacz: "+text}],{temp:.1,max:one?80:Math.min(2000,200+String(text).length),timeout:15000,fast:true});
    r=r.replace(/^["„«']+|["”»']+$/g,"").trim();if(one)r=r.split("\n")[0].slice(0,120);return r||null}catch(e){return null}}
/* „Wyjaśnij (AI)” pod złą odpowiedzią – działa w każdym ćwiczeniu i grze (pole .ex z pytaniem .q) */
const aiWhyBtn=(v,corr)=>aiOn()&&S.aiWhy!==false?`<button type="button" class="btn text small aiwhy" data-aiw="1" data-v="${esc(v||"")}" data-c="${esc(corr||"")}">${icon("spark")}<span>Wyjaśnij (AI)</span></button>`:"";
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-aiw]");if(!b)return;e.preventDefault();e.stopPropagation();if(b.disabled)return;
  const box=b.closest(".ex")||document,q=box.querySelector(".q"),sub=box.querySelector(".gqsub"),v=b.dataset.v,c=b.dataset.c;
  b.disabled=true;const out=document.createElement("div");out.className="aibox";out.innerHTML=`<span class="aiload">Myślę…</span>`;b.after(out);buzz(6);
  aiAsk([{role:"system",content:AI_SYS},{role:"user",content:`Zadanie${T?` (temat: ${T.pl||T.id})`:""}: ${sub?sub.textContent.trim()+" ":""}${q?q.textContent.trim().replace(/^\d+\s*/,""):""}\n${v?"Moja odpowiedź: "+v+"\n":"Nie znałem odpowiedzi.\n"}Poprawna odpowiedź: ${c}\nWyjaśnij w 2–4 krótkich punktach, dlaczego poprawna jest właśnie ta forma${v?" i na czym polega mój błąd":""}. Podaj regułę i jeden podobny przykład.`}],{max:450})
    .then(t=>{b.remove();out.innerHTML=`<b class="aih">${icon("spark")} Wyjaśnienie AI</b><span>${aiHTML(t)}</span>`},err=>{out.innerHTML=`<span class="aierr">${esc(aiErr(err))}</span>`;b.disabled=false})},true);
/* zadania od AI w grach (Imiesłowy, Rozkaz): paczki po 6, zapas w telefonie, by grać też bez czekania */
const AIQ_BUSY={};
function aiqTake(kind,cfg){const L=store.get("gq:"+kind+":aiq",[]),ok=L.filter(x=>cfg.types.includes(x.type));if(ok.length<3)aiqFill(kind,cfg);if(!ok.length)return null;
  const it=ok[0];store.set("gq:"+kind+":aiq",L.filter(x=>x!==it&&x.key!==it.key));return Object.assign({},it,{K:Object.assign({},it.K)})}
function aiqFill(kind,cfg){if(AIQ_BUSY[kind]||!aiOn()||!isOnline())return;AIQ_BUSY[kind]=1;const G=GQ[kind],types=G.types.filter(([k])=>cfg.types.includes(k)),pick=types[Math.floor(Math.random()*types.length)];
  if(!pick){AIQ_BUSY[kind]=0;return}
  const what=kind==="im"?"imiesłowy (причастия i деепричастия)":"tryb rozkazujący (повелительное наклонение)";
  aiAsk([{role:"system",content:AI_SYS+" Odpowiadasz wyłącznie poprawnym JSON-em."},{role:"user",content:`Ułóż 6 zadań na ${what}, zakres: „${pick[1]}”. Każde zadanie to naturalne rosyjskie zdanie z luką ___ na jedno słowo (albo krótką formę), a tuż przed luką w nawiasie forma wyjściowa do przekształcenia, np. „(написать) ___”. Zwróć tablicę JSON obiektów: {"q":"zdanie z (forma) ___","a":"poprawna forma","bad":["3 błędne, ale podobne formy"],"pl":"tłumaczenie całego zdania na polski","why":"jedno zdanie po polsku: jak powstaje ta forma"}. Bez akcentów. Formy muszą być w 100% poprawne.`}],{temp:.7,max:1600,timeout:60000})
    .then(t=>{const J=aiJSON(t),cyr=/^[а-яё\s-]+$/i;if(!Array.isArray(J))return;const L=store.get("gq:"+kind+":aiq",[]);
      J.forEach(x=>{if(!x||typeof x.q!=="string"||typeof x.a!=="string"||!/\([^)]+\)\s*___/.test(x.q))return;const a=x.a.trim().toLowerCase();if(!cyr.test(a))return;
        const bad=(Array.isArray(x.bad)?x.bad:[]).map(s=>String(s).trim().toLowerCase()).filter(s=>s&&s!==a&&cyr.test(s));
        L.push({key:"ai|"+kind+"|"+a+"|"+x.q.slice(0,40),type:pick[0],cat:"ai",ai:1,q:x.q.trim(),sub:"Zadanie od AI · "+pick[1]+".",K:{a:[a],k:a,pl:String(x.pl||"").slice(0,300),opts:[...new Set([a,...bad])].slice(0,6),why:x.why?[esc(String(x.why).slice(0,400))]:[]}})});
      store.set("gq:"+kind+":aiq",L.slice(-40))},()=>{}).finally(()=>{AIQ_BUSY[kind]=0})}
/* ---------- Rozmowa po rosyjsku (AI) – Nauka → Gry ---------- */
const CHAT_TOP=[["","Wolny temat"],["Учёба в университете","Studia"],["Новости и политика","Newsy"],["Путешествия","Podróże"],["Культура и кино","Kultura"],["Собеседование на работу","Rozmowa o pracę"],["В магазине и в кафе","Sklep i kawiarnia"]];
const chatGet=()=>{const c=store.get("ai:chat",null);return c&&Array.isArray(c.m)?c:{top:"",m:[]}};
function chatSys(top){return "Jesteś przyjaznym rozmówcą-Rosjaninem i nauczycielem rosyjskiego dla polskiego studenta (poziom B1–B2). Rozmawiasz po rosyjsku prostym, naturalnym językiem, 1–3 zdania, i zawsze kończysz pytaniem, żeby rozmowa trwała."+(top?" Temat rozmowy: "+top+".":"")+
  " Odpowiadasz WYŁĄCZNIE JSON-em: {\"ru\":\"twoja odpowiedź po rosyjsku\",\"fix\":\"poprawiona wersja ostatniej wiadomości ucznia albo pusty tekst, gdy była bez błędów\",\"why\":\"po polsku, krótko: co było źle (pusty tekst, gdy bez błędów)\"}. Drobne literówki i brak wielkich liter pomijasz."}
function chatView(){closeOverlays(true);VIEW="chat";T=null;saveLast();const anim=enterClass(2);document.title="Rozmowa · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-gram ${anim}">
    <header class="appbar"><div class="appbar-in"><button class="backbtn" id="back" aria-label="Wstecz – Gry">${icon("back")}<span>Gry</span></button>
      <div class="appbar-title"><b>Rozmowa</b></div></div></header>
    <main class="wrap section" id="chat"></main></div>`;
  $("#back").onclick=()=>{if(!navLocked())goBack()};chatRender();scrollTo(0,0)}
function chatRender(){const el=$("#chat");if(!el)return;
  if(!aiOn()){el.innerHTML=sechead("Rozmowa po rosyjsku","")+emptyBox("spark","Potrzebny klucz AI","Rozmowa działa z AI. • Darmowy klucz Gemini wkleisz w Ustawienia → Asystent AI.","Ustaw AI",'id="chset"');
    el.onclick=e=>{if(e.target.closest("#chset"))location.hash="ustawienia/ai"};return}
  const c=chatGet(),busy=!!CHAT_BUSY;
  const msg=(m,i)=>m.r==="u"?`<div class="cmsg u"><p lang="ru">${esc(m.t)}</p>${m.fix?`<div class="cfix">${icon("pen")}<span><span class="ans" lang="ru">${klDiff(m.t,m.fix)}</span>${m.why?`<small>${esc(m.why)}</small>`:""}</span></div>`:""}</div>`
    :`<div class="cmsg a"><p lang="ru">${ruH(m.t)}</p><span class="cact"><button type="button" class="btn text small" data-say="${i}">${icon("speaker")}</button><button type="button" class="btn text small" data-tr="${i}">${m.pl?"Ukryj":"Po polsku"}</button></span>${m.pl&&m.pl!=="…"?`<small class="ctr">${esc(m.pl)}</small>`:m.pl==="…"?`<small class="ctr">…</small>`:""}</div>`;
  el.innerHTML=`${sechead("Rozmowa po rosyjsku","")}${c.m.length?`<p class="lsub">${c.top?`Temat: <b lang="ru">${esc(c.top)}</b> · `:""}Piszesz po rosyjsku – AI odpowiada i poprawia Twoje błędy.</p>`
      :`<p class="lsub">Piszesz po rosyjsku, a AI odpowiada i poprawia błędy. Wybierz temat, żeby zacząć.</p><div class="chips gqc" id="chtop">${CHAT_TOP.map(([v,l])=>`<button type="button" class="chip" data-top="${esc(v)}">${esc(l)}</button>`).join("")}</div>`}
    <div class="clog" id="clog">${c.m.map(msg).join("")}${busy?`<div class="cmsg a"><p class="aiload">Пишет…</p></div>`:""}</div>
    ${c.m.length?`<div class="cin"><input id="chin" class="rukin" autocomplete="off" autocapitalize="sentences" spellcheck="false" lang="ru" enterkeyhint="send" placeholder="Napisz po rosyjsku…" aria-label="Wiadomość po rosyjsku"${S.exKbd?' inputmode="none"':""}${busy?" disabled":""}><button type="button" class="btn primary" id="chsend" aria-label="Wyślij"${busy?" disabled":""}>${icon("right")}</button></div>
      <div class="acts" style="justify-content:center"><button type="button" class="btn text small" id="chnew">Nowa rozmowa</button></div>`:""}`;
  const inp=$("#chin");if(inp)inp.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();chatSend(inp.value)}};
  el.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const c2=chatGet();
    if(b.dataset.top!=null){buzz(6);store.set("ai:chat",{top:b.dataset.top,m:[]});chatReply();return}
    if(b.id==="chsend"){chatSend($("#chin").value);return}
    if(b.id==="chnew"){confirmSheet("Zacząć nową rozmowę?","Obecna rozmowa zniknie.","Nowa rozmowa",()=>{store.del("ai:chat");chatRender()});return}
    if(b.dataset.say!=null){const m=c2.m[+b.dataset.say];if(m)speak(m.t);return}
    if(b.dataset.tr!=null){const i=+b.dataset.tr,m=c2.m[i];if(!m)return;if(m.pl){delete m.pl;store.set("ai:chat",c2);chatRender();return}
      m.pl="…";store.set("ai:chat",c2);chatRender();aiTranslate(m.t).then(t=>{const c3=chatGet();if(c3.m[i]){c3.m[i].pl=t||"Nie udało się przetłumaczyć.";store.set("ai:chat",c3)}chatRender()})}};
  const lg=$("#clog");if(lg&&c.m.length)requestAnimationFrame(()=>{const last=lg.lastElementChild;if(last)last.scrollIntoView({block:"nearest"})})}
let CHAT_BUSY=0;
function chatSend(v){v=String(v||"").trim();if(!v||CHAT_BUSY)return;const c=chatGet();c.m.push({r:"u",t:v.slice(0,600)});store.set("ai:chat",c);buzz(6);chatReply()}
function chatReply(){const c=chatGet();CHAT_BUSY=1;chatRender();
  const hist=c.m.slice(-16).map(m=>m.r==="u"?{role:"user",content:m.t}:{role:"assistant",content:JSON.stringify({ru:m.t,fix:"",why:""})});
  if(!hist.length)hist.push({role:"user",content:"(Zacznij rozmowę: przywitaj się i zadaj pierwsze pytanie.)"});
  aiAsk([{role:"system",content:chatSys(c.top)},...hist],{temp:.8,max:500,timeout:60000}).then(t=>{const J=aiJSON(t),c2=chatGet();
      const ru=J&&typeof J.ru==="string"&&J.ru.trim()?J.ru.trim():String(t).replace(/^\{[\s\S]*$/,"").trim();if(!ru)throw new Error("empty");
      const u=c2.m.length&&c2.m[c2.m.length-1];if(u&&u.r==="u"&&J&&typeof J.fix==="string"&&J.fix.trim()&&norm(J.fix)!==norm(u.t)){u.fix=J.fix.trim().slice(0,600);u.why=String(J.why||"").trim().slice(0,400)}
      c2.m.push({r:"a",t:ru.slice(0,1200)});c2.m=c2.m.slice(-60);store.set("ai:chat",c2)})
    .catch(e=>toast(aiErr(e),"alert")).finally(()=>{CHAT_BUSY=0;if(VIEW==="chat"){chatRender();const i=$("#chin");if(i&&DEV!=="phone")i.focus({preventScroll:true})}})}
/* ---------- 8.52: kategoria „Gry” w Nauce – wszystkie gry bez końca w jednym miejscu ---------- */
const GRY=[["pisanie","Gra: Cyrylica","Pisanie na klawiaturze","keyboard","#30B0C7"],["odmiana","Gra: Odmiana","Przypadki","words","#AC8E68"],
  ["imgra","Gra: Imiesłowy","Причастия","book","#FF2D55"],["rzgra","Gra: Rozkaz","Tryb rozkazujący","alert","#E07000"],["rozmowa","Rozmowa","Po rosyjsku z AI","chat","#34C759"]];
/* 9.0: nagłówek ekranu gry – numer na klinie, tytuł, ostatnie wyniki, Graj / drugi przycisk */
function gHero(o){const st=(o.stats||[]).filter(Boolean);
  return `<section class="gq2"><h2 class="gtitle">${esc(o.t)}</h2><p class="gdesc">${o.d}</p>
    ${st.length?`<div class="gstats">${st.map(([v,l,c])=>`<div${c?` class="${c}"`:""}><b>${v}</b><span>${l}</span></div>`).join("")}</div>`:""}
    <div class="gbtns">${o.acts}</div></section>`}
function gryLine(h){const g=k=>store.get(k,null);
  if(h==="imgra"||h==="rzgra"){const k=h==="imgra"?"im":"rz",s=g("gq:"+k+":ses"),ex=g("gq:"+k+":exam");return [s&&s.n?`${s.ok}/${s.n} dobrze`:"",ex?`egzamin ${ex.p}%`:""].filter(Boolean).join(" · ")}
  if(h==="odmiana"){const s=g("odx:st");return s&&s.nTot?`${s.okTot||0}/${s.nTot} dobrze`:""}return ""}
function gryView(){closeOverlays(true);VIEW="gry";T=null;saveLast();const anim=enterClass(1);document.title="Gry · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-gram ${anim}">
    <header class="appbar"><div class="appbar-in"><button class="backbtn" id="back" aria-label="Wstecz – Nauka">${icon("back")}<span>Nauka</span></button>
      <div class="appbar-title"><b>Gry</b></div></div></header>
    <main class="wrap section" id="gry">${sechead("Gry","")}<p class="lsub">Grasz bez limitu. Wyniki i błędy się zapisują.</p>
      <div class="ggrid">${GRY.map(([h,t,d,ic,c],i)=>{const ln=gryLine(h);return `<button type="button" class="gtile" data-h="${h}" style="--oc:${c}">${icon(ic)}<b>${esc(t.replace(/^Gra: /,""))}</b><small>${esc(d)}</small>${ln?`<small class="gln">${esc(ln)}</small>`:""}</button>`}).join("")}</div></main></div>`;
  $("#back").onclick=()=>{if(!navLocked())goBack()};
  $("#gry").onclick=e=>{const b=e.target.closest("[data-h]");if(!b)return;buzz(6);hpush(b.dataset.h);route()};scrollTo(0,0)}
/* ---------- 8.51: Gry egzaminacyjne – Imiesłowy i Tryb rozkazujący (bez końca + Egzamin) ----------
   Zadania z tematów Gramatyki: forma od bezokolicznika, zamiana „который”, wybór formy w zdaniu.
   Błędy wracają po kilku zadaniach, statystyki według rodzaju, egzamin: 20 zadań bez podpowiedzi. */
const GQ={
  im:{t:"Gra: Imiesłowy",ic:"ex",col:"#FF2D55",cats:[["forma","Forma od bezokolicznika"],["ktory","Zamiana „который”"],["wybor","Wybór formy w zdaniu"]],
    types:[["cter","Czynny teraźniejszy"],["cprz","Czynny przeszły"],["bter","Bierny teraźniejszy"],["bprz","Bierny przeszły"],["przys","Przysłówkowy"],["mix","Mieszane i odmiana"],["krot","Pełna / krótka"],["strb","Strona bierna"]],
    src:[["imczyn",0,"forma","cter"],["imczyn",1,"ktory","cter"],["imczprz",0,"forma","cprz"],["imczprz",1,"ktory","cprz"],["imbter",0,"forma","bter"],["imbter",1,"ktory","bter"],
      ["imbier",0,"forma","bprz"],["imbier",1,"ktory","bprz"],["imprzys",0,"forma","przys"],["imprzys",1,"ktory","przys"],["imwszy",2,"ktory","mix"],["imodm",0,"wybor","mix"],
      ["przkrot",0,"wybor","krot"],["przkrot",1,"wybor","krot"],["strbier",0,"wybor","strb"]],
    lab:{cter:"imiesłów czynny teraźniejszy",cprz:"imiesłów czynny przeszły",bter:"imiesłów bierny teraźniejszy",bprz:"imiesłów bierny przeszły",przys:"imiesłów przysłówkowy"}},
  rz:{t:"Gra: Rozkaz",ic:"pen",col:"#FF9500",cats:[["forma","Forma od bezokolicznika"],["wybor","Wybór formy w zdaniu"]],
    types:[["ty","Forma на „ты”"],["vy","Forma на „вы”"],["asp","Aspekt"],["dav","Давай / пусть"]],
    src:[["rozkaz",1,"forma",q=>/→ ты/.test(q)?"ty":"vy"],["rozkaz",2,"wybor","asp"],["rozkaz",3,"wybor","asp"],["rozkaz",4,"wybor","dav"]],lab:{}}};
const GQ_SUB={ty:()=>"Utwórz tryb rozkazujący – forma na „ты”.",vy:()=>"Utwórz tryb rozkazujący – forma na „вы”.",asp:()=>"Wybierz aspekt w trybie rozkazującym.",dav:()=>"Wstaw давай / давайте / пусть albo właściwą formę czasownika.",
  krot:()=>"Forma pełna czy krótka? Przekształć słowo z nawiasu.",strb:()=>"Strona bierna – wstaw właściwą formę.",mix:()=>"Wstaw imiesłów w przypadku, liczbie i rodzaju rzeczownika."};
function gqCfg(kind){const G=GQ[kind],c=store.get("gq:"+kind+":cfg",{});
  return {cats:Array.isArray(c.cats)&&c.cats.length?c.cats:G.cats.map(x=>x[0]),types:Array.isArray(c.types)&&c.types.length?c.types:G.types.map(x=>x[0]),mode:c.mode==="type"?"type":c.mode==="click"?"click":(S.ansMode==="type"?"type":"click"),ai:!!c.ai,pl:!!c.pl}}
function gqPool(kind,cfg){const G=GQ[kind],out=[];
  G.src.forEach(([id,si,cat,ty])=>{const t=findTopic(id),set=t&&t.exsets&&t.exsets[si];if(!set||!cfg.cats.includes(cat)||cat==="forma")return;const rules=((window.ROSYJSKI_REGULY||{})[id]||{}).sets||[];
    set.items.forEach((g,i)=>{const type=typeof ty==="function"?ty(g.q):ty;if(!cfg.types.includes(type))return;
      const K={a:g.a.flatMap(alts),k:g.k||firstAlt(g.a[0]),pl:g.pl,free:!!set.free,rule:g.rule||set.rule||rules[si],opts:g.opts};
      if(cat==="forma"&&PT_L[type])K.why=[ptHow(type,g.q,firstAlt(g.a[0]),g.k?String(g.k).split(" → ")[0]:"")];
      if(cat==="forma"&&kind==="rz"){const x=(window.ROSYJSKI_ROZKAZ||[]).find(v=>v[0]===g.q.split(" →")[0]);if(x)K.why=rzWhy(x)}
      const sub=g.sub||(cat==="forma"&&PT_L[type]?"Utwórz "+PT_L[type]+" (mianownik, r. męski).":cat==="ktory"?(PT_L[type]?`Zamień „который” na ${PT_L[type]} – w przypadku, liczbie i rodzaju rzeczownika.`:"Zamień „который” na właściwy imiesłów – w przypadku, liczbie i rodzaju rzeczownika."):(GQ_SUB[type]?GQ_SUB[type](g.q):""));
      const tr=GPL().TR[g.q]||(/___/.test(g.q)&&!/→/.test(g.q)&&/\s/.test(g.pl||"")?String(g.pl).replace(/\s*\([^)]*\)\s*$/,""):"");
      out.push({key:id+"|"+si+"|"+i,type,cat,q:gqHint(g,type),plq:tr,sub,K})})});
  return out}
/* 8.53: przy luce zawsze słowo do przekształcenia – pełna/krótka: forma podstawowa (r. m.), wybór aspektu: obie formy z karty */
function mascNom(w){let sj="";if(/ся$/.test(w)){sj="ся";w=w.slice(0,-2)}const m=w.match(/(ыми|ими|ого|его|ому|ему|ая|яя|ое|ее|ые|ие|ую|юю|ой|ей|ым|им|ых|их|ый|ий)$/);if(!m)return null;if(m[1]==="ой")return w+sj;/* живой, плохой – akcentowane -ой */
  const st=w.slice(0,-m[1].length);return st+(/[щшжчкгх]$/.test(st)||/^(яя|ее|ие|юю|его|ему|ей|им|их|ими)$/.test(m[1])?"ий":"ый")+sj}
function gqHint(g,type){const q=g.q;if(!g.opts||!/___/.test(q)||/\([^)]*\)\s*___/.test(q))return q;
  let h=null;if(type==="krot"){const f=g.opts.map(o=>mascNom(String(o).toLowerCase())).find(Boolean);h=f}
  if(!h&&g.opts.length<=3)h=g.opts.join(" / ");return h?q.replace("___",`(${h}) ___`):q}
const gqStat=kind=>store.get("gq:"+kind+":stat",{});
/* wyjaśnienie po błędzie: kroki dla tego słowa, a gdy ich nie ma – reguła z karty */
const gqWhy=K=>K.why&&K.why.length?`<span class="gqwhy"><b>Jak to zrobić:</b><ol>${K.why.map(w=>`<li>${w}</li>`).join("")}</ol></span>`:K.rule?`<span class="gqwhy"><b>Zasada:</b> ${inl(K.rule)}</span>`:"";
function gqView(kind,sub){closeOverlays(true);VIEW="gq";T=null;saveLast();const G=GQ[kind],run=sub==="gra"||sub==="egzamin";
  const anim=enterClass(run?2:1);document.title=G.t+" · Slovo";document.body.classList.add("nonav");
  $("#app").innerHTML=`<div class="screen scr-gram ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>${run?"Ustawienia gry":"Gry"}</span></button>
      <div class="appbar-title"><b>${esc(G.t)}</b></div></div></header>
    <main class="wrap section" id="gq"></main></div>`;
  $("#back").onclick=()=>{if(!navLocked())goBack()};
  const el=$("#gq");run?gqRun(el,kind,sub==="egzamin"):gqMenu(el,kind);scrollTo(0,0)}
function gqStatsHTML(kind){const G=GQ[kind],st=gqStat(kind),rows=G.types.filter(([k])=>st[k]&&st[k][1]).map(([k,l])=>{const x=st[k],p=Math.round(100*x[0]/x[1]);
    return `<div class="odst"><span>${esc(l)}</span><span class="odbar"><i style="width:${p}%;background:${p>=85?"var(--ok)":p>=60?"var(--warn)":"var(--bad)"}"></i></span><b>${p}%</b><small>${x[0]}/${x[1]}</small></div>`});
  return rows.length?`<h3 class="ios-h">Twoje wyniki</h3><div class="odstats gqst">${rows.join("")}</div>`:""}
function gqMenu(el,kind){const G=GQ[kind],c=gqCfg(kind),n=gqPool(kind,c).length,ex=store.get("gq:"+kind+":exam",null),ses=store.get("gq:"+kind+":ses",null);
  const chips=(f,L)=>`<div class="chips gqc">${L.map(([v,l])=>`<button type="button" class="chip" data-f="${f}" data-v="${v}" aria-pressed="${c[f].includes(v)}">${esc(l)}</button>`).join("")}</div>`;
  el.innerHTML=`${gHero({t:G.t.replace(/^Gra: /,""),d:"Zadania bez końca i ćwiczenia z kart z zajęć. Po błędzie widzisz rozwiązanie krok po kroku, a zadanie wraca po kilku następnych.",
      stats:[ses&&ses.n?[ses.n,plural(ses.n,"zadanie","zadania","zadań")]:null,ses&&ses.n?[ses.ok,"dobrze","g"]:null,ex?[ex.p+"%","ostatni egzamin"]:null],
      acts:`<button type="button" class="btn primary" id="gqgo">${icon("play")}<span>${ses&&ses.n?"Graj dalej":"Graj"}</span></button><button type="button" class="btn" id="gqexam">${icon("check")}<span>Egzamin · 20 zadań</span></button>`})}
    <h3 class="ios-h">Ustawienia gry</h3><div class="gset">
      <div class="gsrow"><span class="gsl">Rodzaje zadań</span>${chips("cats",G.cats)}</div>
      <div class="gsrow"><span class="gsl">Zakres</span>${chips("types",G.types)}</div>
      <div class="gsrow"><span class="gsl">Odpowiadanie</span>${segHTML("gq-mode",[["click","Klikam"],["type","Wpisuję"]],c.mode,"full")}</div>
      ${aiOn()?`<div class="gsrow"><span class="gsl">AI${infoBtn("Co kilka zadań – zdanie ułożone przez AI z wybranego zakresu. • AI przygotowuje zapas z wyprzedzeniem, więc grasz bez czekania. • Zadania od AI mogą zawierać błędy – są oznaczone.","Wyjaśnienie: AI")}</span><div class="chips gqc"><button type="button" class="chip" id="gqai" aria-pressed="${c.ai}">Zadania od AI</button></div></div>`:""}</div>
      <div class="gsrow"><span class="gsl">Tłumaczenie</span><div class="chips gqc"><button type="button" class="chip" id="gqpl" aria-pressed="${c.pl}">Zdanie po polsku</button></div></div>
    <p class="gsnote">Zadania generowane bez końca${n?` + ${n} z kart z zajęć`:""}.</p>
    ${gqStatsHTML(kind)}${Object.keys(gqStat(kind)).length?`<div class="acts" style="justify-content:center"><button type="button" class="btn text small" id="gqreset">Wyzeruj wyniki</button></div>`:""}`;
  el.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const cf=gqCfg(kind),re=()=>{store.set("gq:"+kind+":cfg",cf);store.del("gq:"+kind+":ses");buzz(6);const y=scrollY;gqMenu(el,kind);scrollTo(0,y)};
    if(b.dataset.f){const f=b.dataset.f,v=b.dataset.v,on=cf[f].includes(v);if(on&&cf[f].length<2){toast("Zostaw co najmniej jedno","info");return}cf[f]=on?cf[f].filter(x=>x!==v):[...cf[f],v];re();return}
    if(b.closest("#gq-mode")&&b.dataset.v){cf.mode=b.dataset.v;re();return}
    if(b.id==="gqpl"){cf.pl=!cf.pl;store.set("gq:"+kind+":cfg",cf);buzz(6);const y=scrollY;gqMenu(el,kind);scrollTo(0,y);return}
    if(b.id==="gqai"){cf.ai=!cf.ai;re();if(cf.ai)aiqFill(kind,cf);return}
    if(b.id==="gqreset"){confirmSheet("Wyzerować wyniki gry?","Statystyki tej gry zaczną się od zera.","Wyzeruj",()=>{store.del("gq:"+kind+":stat");store.del("gq:"+kind+":exam");gqMenu(el,kind)},true);return}
    if(b.id==="gqgo"){buzz(8);hpush((kind==="im"?"imgra":"rzgra")+"/gra");route();return}
    if(b.id==="gqexam"){buzz(8);hpush((kind==="im"?"imgra":"rzgra")+"/egzamin");route()}}}
function gqRun(el,kind,exam){const cfg=gqCfg(kind),pool=gqPool(kind,cfg),klik=cfg.mode==="click",canGen=!!gqGen(kind,cfg);
  if(!pool.length&&!canGen){el.innerHTML=emptyBox("ex","Brak zadań","Zmień zakres w ustawieniach gry.","Ustawienia",'id="gqback"');el.onclick=e=>{if(e.target.closest("#gqback"))goBack()};return}
  /* sesja gry: liczniki, kolejka błędów (wracają po 3–5 zadaniach), ostatnie zadania (bez powtórek) */
  let ses=exam?null:store.get("gq:"+kind+":ses",null);if(!ses||!Array.isArray(ses.pend))ses={n:0,ok:0,streak:0,pend:[],recent:[]};
  const strip=it=>Object.assign({},it,{K:Object.assign({},it.K,{m:null})});
  /* egzamin: 20 zadań – ok. 3/4 wygenerowanych, reszta z kart z zajęć */
  const examSet=()=>{const out=[],seen=new Set,cards=klShuf(pool,klRng(Date.now()));let ci=0,g=0;
    while(out.length<20&&g++<400){const gen=canGen&&(!cards.length||Math.random()<.75),it=gen?gqGen(kind,cfg):cards[ci++];if(!it){if(!gen)break;continue}if(seen.has(it.key))continue;seen.add(it.key);out.push(it)}return out};
  const X=exam?{items:examSet(),i:0,res:[]}:null;
  let cur=null,done=false,seed=Date.now();if(cfg.ai&&!exam)aiqFill(kind,cfg);
  const pick=()=>{if(X)return X.items[X.i];const due=ses.pend.find(p=>p.d<=ses.n&&p.it);if(due){ses.pend=ses.pend.filter(p=>p!==due);return Object.assign({},due.it,{rep:1})}
    const rec=new Set(ses.recent);
    if(cfg.ai&&aiOn()&&Math.random()<.35){const it=aiqTake(kind,cfg);if(it&&!rec.has(it.key))return it}
    if(canGen&&(!pool.length||Math.random()<.75))for(let i=0;i<8;i++){const it=gqGen(kind,cfg);if(it&&!rec.has(it.key))return it}
    const fresh=pool.filter(x=>!rec.has(x.key)),L=fresh.length?fresh:pool;return L.length?L[Math.floor(Math.random()*L.length)]:gqGen(kind,cfg)};
  const stat=(it,ok)=>{const st=gqStat(kind),x=st[it.type]||[0,0];x[1]++;if(ok)x[0]++;st[it.type]=x;store.set("gq:"+kind+":stat",st)};
  const head=()=>X?`<div class="progress"><div class="row"><span class="count">Egzamin · zadanie ${X.i+1} z ${X.items.length}</span></div><div class="pbar"><i style="width:${X.i/X.items.length*100}%"></i></div></div>`
    :`<p class="lsub oxst"><span><b>${ses.n}</b> ${plural(ses.n,"zadanie","zadania","zadań")}</span><span class="g"><b>${ses.ok}</b> dobrze</span><span><b>${ses.streak}</b> z rzędu</span>${ses.pend.length?`<span><b>${ses.pend.length}</b> do poprawy</span>`:""}</p>`;
  const draw=()=>{cur=pick();done=false;seed++;const K=cur.K,id="gqx";K.m=klik?klModel(id+seed,K,cur.q):null;
    el.innerHTML=`${head()}<div class="ex${klik?" klik":""} gqex" id="${id}">${cur.rep?`<p class="odtag">${icon("reset")}<span>Powtórka błędu</span></p>`:""}${cur.sub?`<p class="gqsub">${esc(cur.sub)}</p>`:""}
      <p class="q" lang="ru">${ruH(cur.q)}</p>${cfg.pl?plVeil(cur.plq||(cur.ai&&/\s/.test(cur.K.pl||"")?cur.K.pl:"")):""}
      ${klik?klHTML(id,K.m):`<input id="in-${id}" class="rukin" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="ru" enterkeyhint="done" placeholder="Wpisz po rosyjsku"${S.exKbd?' inputmode="none"':""}><div class="acts"><button type="button" class="btn primary" id="gqchk">${X?"Dalej":"Sprawdź"}</button>${X?"":`<button type="button" class="btn text" id="gqgive">Nie wiem</button>`}</div>`}
      <div class="fb" id="gqfb" hidden></div></div><div class="acts gqnext" id="gqnx" hidden><button type="button" class="btn primary" id="gqnext">${icon("right")}<span>Następne</span></button></div>`;
    if(!klik){const i=$("#in-"+id);i.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if(done)gonext();else $("#gqchk").click()}};if(DEV!=="phone")setTimeout(()=>i.focus({preventScroll:true}),50)}};
  const answer=(v,give)=>{if(done)return;const K=cur.K,ok=!give&&isRight(norm(v),K);done=true;stat(cur,ok);try{feel(ok);act("c")}catch(e){}buzz(ok?12:20);
    if(X){X.res.push({it:cur,v:give?"—":v,ok});X.i++;if(X.i<X.items.length)draw();else end();return}
    ses.n++;if(ok){ses.ok++;ses.streak++}else{ses.streak=0;ses.pend.push({it:strip(cur),d:ses.n+3+Math.floor(Math.random()*3)})}
    ses.recent=[cur.key,...ses.recent.filter(k=>k!==cur.key)].slice(0,40);store.set("gq:"+kind+":ses",ses);
    const box=$("#gqx"),fb=$("#gqfb");box.classList.add(ok?"ok":"bad");box.querySelectorAll("button.kopt,button.ktile,[data-kchk],[data-kclr],#gqchk,#gqgive").forEach(b=>b.disabled=true);const inp=$("#in-gqx");if(inp)inp.readOnly=true;
    if(klik&&K.m&&K.m.mode!=="tiles")box.querySelectorAll(".kopt").forEach(b=>{if(isRight(norm(b.dataset.kv),K))b.classList.add("right");else if(b.dataset.kv===v)b.classList.add("wrong")});
    const corr=K.m&&K.m.mode==="tiles"||/[a-ząćęłńóśźż]/i.test(K.k)?klMain(K):K.k;
    fb.hidden=false;fb.className="fb "+(ok?"ok":"bad");
    fb.innerHTML=ok?`${icon("check")}<span><b>Dobrze!</b>${K.k&&K.k!==firstAlt(K.a[0])?` <span class="ans" lang="ru">${ruH(K.k)}</span>`:""}${K.pl?`<span class="tr">${esc(K.pl)}</span>`:""}</span>`
      :`${icon("close")}<span>${give?"":`Twoja odpowiedź: <span lang="ru">${esc(v)}</span><br>`}Poprawnie: <span class="ans" lang="ru">${give?ruH(corr):klDiff(v,corr)}</span>${K.pl?`<span class="tr">${esc(K.pl)}</span>`:""}${gqWhy(K)}${aiWhyBtn(give?"":v,corr)}<small class="gqback">Wróci za kilka zadań.</small></span>`;
    $("#gqnx").hidden=false;$("#gqnext").focus({preventScroll:true});
    const sb=el.querySelector(".oxst");if(sb)sb.outerHTML=head()};
  const gonext=()=>{buzz(6);draw();scrollTo(0,0)};
  const end=()=>{const ok=X.res.filter(x=>x.ok).length,n=X.res.length,p=Math.round(ok/n*100),bad=X.res.filter(x=>!x.ok);store.set("gq:"+kind+":exam",{p,d:Date.now()});
    try{if(S.celebrate!==false&&p>=90)confetti(p===100,[p===100?"Отлично":"Зачёт","egzamin · "+p+"%"])}catch(e){}
    el.innerHTML=sechead("Wynik egzaminu")+`<div class="examres"><p class="big"><b>${p}%</b></p><p>${ok} z ${n} dobrze · ocena: <b>${p>=91?"5":p>=81?"4+":p>=71?"4":p>=61?"3+":p>=51?"3":"2"}</b></p></div>`+
      (bad.length?`<h3 class="exbadh">Do poprawy (${bad.length})</h3>`+bad.map(x=>{const K=x.it.K,corr=K.m&&K.m.mode==="tiles"||/[a-ząćęłńóśźż]/i.test(K.k)?klMain(K):K.k;return `<div class="ex bad">${x.it.sub?`<p class="gqsub">${esc(x.it.sub)}</p>`:""}<p class="q" lang="ru">${ruH(x.it.q)}</p>
        <div class="fb bad">${icon("close")}<span>Twoja odpowiedź: <span lang="ru">${esc(x.v)}</span><br>Poprawnie: <span class="ans" lang="ru">${klDiff(x.v,corr)}</span>${K.pl?`<span class="tr">${esc(K.pl)}</span>`:""}${gqWhy(K)}${aiWhyBtn(x.v==="—"?"":x.v,corr)}</span></div></div>`}).join(""):`<p class="note">Bez błędów!</p>`)+
      `<div class="acts examacts"><button type="button" class="btn primary" id="gqagain">${icon("reset")}<span>Nowy egzamin</span></button><button type="button" class="btn" id="gqmenu">Ustawienia gry</button></div>`;
    $("#gqagain").onclick=()=>{X.items=examSet();X.i=0;X.res=[];draw();scrollTo(0,0)};$("#gqmenu").onclick=goBack;scrollTo(0,0)};
  el.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const box=$("#gqx");
    if(b.id==="gqnext"){gonext();return}
    if(done)return;
    if(b.dataset.kv!=null){answer(b.dataset.kv);return}
    if(b.dataset.kt!=null){klTileClick(box,b);return}
    if(b.dataset.kchk){const v=klLine(box);if(!v){toast("Najpierw ułóż odpowiedź z kafelków","info");return}answer(v);return}
    if(b.dataset.kclr){klClear(box);return}
    if(b.id==="gqchk"){const v=$("#in-gqx").value;if(!v.trim()){toast("Wpisz odpowiedź","info");return}answer(v);return}
    if(b.id==="gqgive")answer("",true)};
  el.onkeydown=e=>{if(e.key==="Enter"&&done&&!e.target.matches("input")){const nx=$("#gqnext");if(nx){e.preventDefault();nx.click()}}};
  draw()}
/* ======================================================================
   GRAMATYKA (6.10) – ekran z kafelkami działów zamiast kółek
   ====================================================================== */
const GSEC={"Czasowniki":["ex","#34C759"],"Rzeczowniki":["book","#007AFF"],"Przymiotniki":["star","#FF9500"],"Zaimki":["words","#00A6A0"],"Liczebniki":["calendar","#FF2D55"],"Imiesłowy":["sliders","#30B0C7"]};
const gsec=n=>GSEC[n]||["book","#A2845E"];
function gramView(sub){
  closeOverlays(true);VIEW="gram";T=null;saveLast();
  const subs=subsOf("Gramatyka"),si=sub==null||sub===""?-1:+sub,sn=subs[si];
  const anim=enterClass(si>=0?2:1);document.title="Gramatyka · Slovo";document.body.classList.add("nonav");
  const list=TOPICS.filter(t=>gOf(t)==="Gramatyka"),cnt=n=>`${n} ${plural(n,"temat","tematy","tematów")}`;
  let body;
  if(si>=0&&sn){const [ic,c]=gsec(sn),ts=list.filter(t=>t.sub===sn);
    body=`<div class="ghero" style="--oc:${c}"><span class="gi">${icon(ic)}</span><span><b>${esc(sn)}</b><small>${cnt(ts.length)}</small></span></div>
      <div class="ios-list" style="margin-top:14px">${ts.map((t,i)=>`<button type="button" class="irow hasic" data-t="${esc(t.id)}"><span class="sq" style="background:${c}"><b class="num">${i+1}</b></span><span class="lb">${esc(t.pl)}</span>${icon("chev","chv")}</button>`).join("")}</div>`}
  else{const loose=list.filter(t=>!t.sub);
    body=`<div class="sechead"><h2>Gramatyka</h2></div><p class="lsub">${cnt(list.length)} w ${subs.length} działach</p>
      <div class="ggrid">${subs.map((n,i)=>{const [ic,c]=gsec(n),k=list.filter(t=>t.sub===n).length;return `<button type="button" class="gtile" data-s="${i}" style="--oc:${c}">${icon(ic)}<b>${esc(n)}</b><small>${cnt(k)}</small></button>`}).join("")}</div>
      ${loose.length?`<div class="ios-list" style="margin-top:14px">${loose.map(t=>`<button type="button" class="irow hasic" data-t="${esc(t.id)}">${sq("book","#A2845E")}<span class="lb">${esc(t.pl)}</span>${icon("chev","chv")}</button>`).join("")}</div>`:""}`}
  $("#app").innerHTML=`<div class="screen scr-gram ${anim}">
    <header class="appbar"><div class="appbar-in">
      <button class="backbtn" id="back" aria-label="Wstecz">${icon("back")}<span>${si>=0?"Gramatyka":"Nauka"}</span></button>
      <div class="appbar-title"><b>${esc(si>=0?sn:"Gramatyka")}</b></div></div></header>
    <main class="wrap section" id="gram">${body}</main></div>`;
  $("#back").onclick=()=>{if(!navLocked())goBack()};
  $("#gram").onclick=e=>{const s=e.target.closest("[data-s]");if(s){buzz(6);hpush("gr/"+s.dataset.s);route();return}
    const t=e.target.closest("[data-t]");if(t){buzz(6);TOPIC_FROM=true;hpush(t.dataset.t);route()}};
  scrollTo(0,0)}
/* po północy (aplikacja wraca z tła albo stoi otwarta) – zadania i newsy na nowy dzień */
let LASTDAY=DAY();
function dayTick(){const d=DAY();if(d===LASTDAY)return;LASTDAY=d;try{if(VIEW==="daily"&&DY)dailySub(DY.sub||"");else if(VIEW==="topic"&&T&&T.id==="dz")route();else if(VIEW==="home"&&OL)orbit(OL.lv,OL.gi,OL.si)}catch(e){}}
document.addEventListener("visibilitychange",()=>{if(!document.hidden)dayTick()});setInterval(dayTick,60000);
/* ---------- Router ---------- */
/* Domek pod kółkami: cofa po kolei przez historię aż do ekranu startowego (bez rysowania pośrednich kółek) */
let HOME_RUN=false;
function goHome(){HOME_RUN=true;homeStep()}
function homeStep(){if(location.hash.slice(1)===""){HOME_RUN=false;return true}
  const hs=history.state;if(hs&&typeof hs.up==="string"){history.back();return false}
  HOME_RUN=false;location.replace("#");return false}
/* 7.10: na telefonie ekran fiszek się nie przewija – wszystko mieści się w oknie */
function fzLock(){const on=DEV==="phone"&&VIEW==="topic"&&curTab==="fiszki"&&!!$("#fiszki")&&!$("#fiszki").hidden;document.body.classList.toggle("fzlock",on);if(on)requestAnimationFrame(fzFit)}
function fzFit(){const s=$("#fiszki");if(!s||s.hidden||!document.body.classList.contains("fzlock"))return;scrollTo(0,0);
  const top=s.getBoundingClientRect().top,nav=$(".tabnav"),nb=nav&&getComputedStyle(nav).display!=="none"?nav.getBoundingClientRect().height:0;
  s.style.setProperty("--fzh",Math.max(360,innerHeight-top-nb-14)+"px")}
addEventListener("resize",()=>{if(document.body.classList.contains("fzlock"))fzFit()});
function route(){lgInit();setTimeout(()=>{try{tipize($("#app"))}catch(e){}},60);
  document.body.classList.remove("fzlock");
  if(HOME_RUN&&!homeStep())return;
  const h=decodeURIComponent(location.hash.slice(1)),[id,sub,sub2]=h.split("/");
  if(PIS&&!(id==="pismo"&&sub==="kartka"))PIS.kclose();
  if(!(T&&id===T.id))stopAudio();
  if(id==="ustawienia"){if(sub==="kopia"){if(VIEW!=="settings")settingsView("bk");if(!$(".ovl:not(.closing)"))backupIn();return}const pg=SETPAGES[sub]?sub:"";if(VIEW!=="settings"||SET_PG!==pg){SET_PG=pg;settingsView(pg)}else closeSheet();return}
  if(id==="pisanie"){if(VIEW!=="typing")typingView();syncTyping(sub||null);return}
  if(id==="dyktando"){history.replaceState(null,"","#nadzis");route();return}
  if(id==="pismo"){if(VIEW!=="pismo")pismoView();closeSheet(true);const el=$("#pismo");
    if(sub==="c")pismo().exercise(el);else if(sub==="kartka"){pismo().render(el);pismo().kartka()}else pismo().render(el);const ps=$("#pissub");if(ps)ps.textContent=sub==="c"?"Ćwiczenie":"Pismo ręczne";scrollTo(0,0);return}
  if(id==="nadzis"){if(VIEW!=="daily")dailyView();dailySub(sub||"");return}
  const t=findTopic(id);
  if(id==="o"){if(sub==="S"||sub==="N")return home(2,sub,null);return home(sub===undefined?1:sub2===undefined?3:4,sub===undefined?null:+sub,sub2===undefined?null:+sub2)}
  if(id==="gr"){gramView(sub);return}
  if(id==="odmiana"){odxView(sub);return}
  if(id==="imgra"||id==="rzgra"){gqView(id==="imgra"?"im":"rz",sub);return}
  if(id==="gry"){gryView();return}
  if(id==="rozmowa"){chatView();return}
  if(id==="pliki"){if(VIEW!=="pliki")plikiView(sub);else plikiRender(sub);scrollTo(0,0);return}
  if(!t)return home(0);
  if(!(VIEW==="topic"&&T===t)){topicView(t,sub==="full"?"fiszki":PENDING_TAB||(TOPIC_FROM?"__first":null));PENDING_TAB=null;TOPIC_FROM=false}
  syncOverlay(sub||null);fzLock();
  if(PENDING_FULL&&!sub){PENDING_FULL=false;setTimeout(()=>{if(T===t)openOverlay("full")},60)}
}

window.Rosyjski={
  addTopic(t){TOPICS.push(t)},
  start(){
    addEventListener("hashchange",route);
    const goDay=/[?&]go=nadzis/.test(location.search);
    history.replaceState(null,"",location.pathname);
    if(goDay){home(0);hpush("nadzis");route()}
    else{SPLASH_UNTIL=Date.now()+3600e3;home(0)}
    splash();
    try{localStorage.removeItem("intro:done")}catch(e){}
    ldAfter(()=>setTimeout(()=>{try{ntInit()}catch(e){}},1000));
    ldAfter(()=>setTimeout(loadAcc,30));
    ldAfter(()=>setTimeout(syncAsk,2500));
    try{smInit()}catch(e){}
    ldStep(.08);
    setTimeout(()=>{try{startupDaily(ldStep,()=>LD.end())}catch(e){LD.end()}},60);
  }
};
})();
