/* Rosyjski – „Pismo ręczne” (5.20): trening rosyjskiego pisma odręcznego rysikiem.
   Wzory: pismo szkolne – krój Marck Script (Denis Masharov), pismo dorosłe – krój Bad Script (The Bad Script Project Authors);
   oba na licencji SIL Open Font License 1.1. Szlaczki są rysowane z własnych krzywych.
   Ocena: ślad rysika porównywany ze wzorem (pokrycie wzoru i dokładność, tolerancja zależna od wysokości liter).
   Animacja kolejności: dla szlaczków dokładna, dla liter wyznaczana automatycznie ze szkieletu wzoru (przybliżona).
   Klucze localStorage: hw:stats, hw:pen. */
window.RosyjskiPismo=function(api){
"use strict";
const {$,esc,store,icon,toast,buzz,sfx,TOPICS}=api,S=()=>api.S(),$$=s=>[...document.querySelectorAll(s)];
const FONT={school:"'Marck Script'",adult:"'Bad Script'"},SLANT={school:.36,adult:.16};
const ABC="абвгдеёжзийклмнопрстуфхцчшщъыьэюя";
const PAIRS=["ла","ля","лю","ли","мл","ма","мя","ам","ол","ом","оя","ов","во","бо","вл","бл","ши","жи","ча","ща","чу","щу","ый","ий","ья","ью","эт","юл","ей","ёж","ся","ть","ую","ых","ого"];
const ELEMS=[
 {id:"kr",t:"Pochyłe kreski",gap:true,f:L=>{const o=[];for(let x=.2;x<L-.2;x+=.55)o.push([[x,1],[x,0]]);return o}},
 {id:"ha",t:"Kreski z haczykiem",gap:true,f:L=>{const o=[];for(let x=.2;x<L-.6;x+=.75){const s=[];for(let i=0;i<=10;i++)s.push([x,1-i*.08]);for(let i=1;i<=10;i++){const a=Math.PI*(1-i/10);s.push([x+.17+.17*Math.cos(a),.2-.2*Math.sin(a)+(i>5?(i-5)*.01:0)])}o.push(s)}return o}},
 {id:"ii",t:"Haczyki połączone (и)",f:L=>wave(L,t=>.45*t/Math.PI+.06*Math.sin(t),t=>1-Math.abs(Math.cos(t/2))**.6)},
 {id:"pg",t:"Pętelki górne",f:L=>param(L,.85,t=>.85*t/(2*Math.PI)+.3*Math.sin(t),t=>1-Math.cos(t))},
 {id:"pd",t:"Pętelki dolne",f:L=>param(L,.85,t=>.85*t/(2*Math.PI)+.3*Math.sin(t),t=>Math.cos(t))},
 {id:"ow",t:"Owale (о)",f:L=>param(L,.62,t=>.62*t/(2*Math.PI)-.3*Math.sin(t),t=>.5+.5*Math.cos(t))},
 {id:"fa",t:"Fale",f:L=>param(L,.9,t=>.9*t/(2*Math.PI),t=>.5+.5*Math.sin(t))},
 {id:"lg",t:"Łuki górne (м, т)",f:L=>param(L,.9,t=>.9*t/(2*Math.PI),t=>Math.abs(Math.sin(t/2)))},
 {id:"ld",t:"Łuki dolne (ш)",f:L=>param(L,.9,t=>.9*t/(2*Math.PI),t=>1-Math.abs(Math.sin(t/2)))}];
function param(L,step,fx,fy){const pts=[],n=Math.max(1,Math.floor((L-.5)/step));for(let i=0;i<=n*60;i++){const t=i/60*2*Math.PI;pts.push([.25+fx(t),fy(t)])}return [pts]}
function wave(L,fx,fy){const pts=[],n=Math.max(1,Math.floor((L-.5)/.9));for(let i=0;i<=n*60;i++){const t=i/60*2*Math.PI;pts.push([.25+fx(t),fy(t)])}return [pts]}

/* ---------- materiał ---------- */
/* godziny w przykładach są zapisane cyframi – w ćwiczeniu pisma pokazujemy je słowami; dopiski gramatyczne w nawiasach znikają */
const TIME_PL={"8:05":"Jest pięć po ósmej.","1:25":"Jest dwadzieścia pięć po pierwszej.","3:30":"Jest wpół do czwartej.","10:30":"Jest wpół do jedenastej.","12:30":"Jest wpół do pierwszej.",
  "9:55":"Jest za pięć dziesiąta.","4:45":"Jest za kwadrans piąta.","11:40":"Jest za dwadzieścia dwunasta.","7:15":"Jest kwadrans po siódmej.","16:50":"Jest za dziesięć piąta."};
const cleanPl=p=>{p=String(p||"").trim();if(TIME_PL[p])return TIME_PL[p];return p.replace(/\s*\([^()]*\)/g,"").replace(/\s+([.,!?])/g,"$1").replace(/\s{2,}/g," ").trim()};
function words(){const out=new Map;
  TOPICS.forEach(t=>{(t.words||[]).forEach(s=>s.groups.forEach(g=>g.items.forEach(([r,p])=>{r=String(r).split(/\s*\/\s*/)[0].replace(/́/g,"").replace(/\([^)]*\)/g,"").trim();const pl=cleanPl(p);
    if(/^[А-Яа-яЁё-]+(?: [А-Яа-яЁё-]+){0,2}$/.test(r)&&r.length>=3&&r.length<=22&&!out.has(r)&&/[a-ząćęłńóśźż]{2}/i.test(pl))out.set(r,pl)})))});return [...out]}
function sentences(){const out=[];(window.ROSYJSKI_DYKT||[]).forEach(([s,p])=>{if(s.length<=70)out.push([s,cleanPl(p)])});
  TOPICS.forEach(t=>(t.theory||[]).forEach(sec=>(sec.blocks||[]).forEach(b=>(b.ex||[]).forEach(([r,p])=>{r=String(r).replace(/́/g,"").replace(/<[^>]+>/g,"").trim();
    if(/^[А-ЯЁ]/.test(r)&&/[.!?]$/.test(r)&&r.length>=12&&r.length<=60&&!/[A-Za-z_{}|\[\]()\/]/.test(r)){const pl=cleanPl(p);if(/[a-ząćęłńóśźż]{2}/i.test(pl)&&!/[→←=+]/.test(pl))out.push([r,pl])}}))));
  const seen=new Set;return out.filter(([s])=>!seen.has(s)&&seen.add(s))}
let WCACHE=null,SCACHE=null;
/* zdania bez końca: najpierw wszystkie z aplikacji i z pobranych newsów w losowej kolejności, bez powtórzeń; gdy się skończą – nowe losowanie */
function allSentences(){const base=sentences(),seen=new Set(base.map(x=>x[0]));
  ((api.news&&api.news.extra&&api.news.extra())||[]).forEach(s=>{s=String(s).trim();if(s.length>=15&&s.length<=110&&!seen.has(s)&&!/[A-Za-z]{3}/.test(s)){seen.add(s);base.push([s,""])}});return base}
function nextSentence(){let q=store.get("hw:zq",null);const all=allSentences(),map=new Map(all);
  if(!q||!Array.isArray(q.l)||q.i>=q.l.length){const prev=q&&q.l?q.l[q.l.length-1]:null;let l=shuf(all.map(x=>x[0]));if(l[0]===prev&&l.length>1)l.push(l.shift());q={l,i:0,n:(q&&q.n||0)+1}}
  let s=null;while(q.i<q.l.length&&!map.has(s=q.l[q.i++]))s=null;
  if(!s){q=null;store.set("hw:zq",null);const z=all[Math.floor(Math.random()*all.length)];return z}
  try{store.set("hw:zq",q)}catch(e){}return [s,map.get(s)||""]}
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- stan ---------- */
let P={mat:"lit",upper:false,item:null,mode:null,strokes:[],checked:false,anim:null};
const stats=()=>{const s=store.get("hw:stats",{});return s&&typeof s==="object"?s:{}};
function saveStat(key,sc){const s=stats(),o=s[key]||{n:0,best:0,avg:0};o.n++;o.best=Math.max(o.best,sc);o.avg=o.n===1?sc:Math.round(o.avg*.6+sc*.4);o.last=sc;o.d=Date.now();s[key]=o;store.set("hw:stats",s)}
const style=()=>S().hwStyle==="adult"?"adult":"school";
const modes=()=>{const m=[];if(S().hwTrace!==false)m.push(["trace","Po wzorze"]);if(S().hwCopy!==false)m.push(["copy","Obok wzoru"]);if(S().hwMem!==false)m.push(["mem","Z pamięci"]);return m.length?m:[["trace","Po wzorze"]]};
const scoreMode=()=>["pct","view","hist"].includes(S().hwScore)?S().hwScore:"hist";
const dot=sc=>sc==null?"":`<i class="hwpct ${sc>=80?"ok":sc>=60?"mid":"low"}">${Math.round(sc)}%</i>`;
const OCS=["var(--c-pis)","var(--c-studia)","var(--c-sluch)","var(--c-dzis)","var(--c-news)","var(--c-nauka)","var(--c-pliki)","var(--c-eur)"];
const oc=i=>OCS[i%OCS.length];
/* podgląd szlaczka jako mały rysunek */
function elemSVG(e){let st=[];try{st=e.f(3.3)}catch(x){}const k=.25,pts=st.map(s=>s.map(([x,y])=>[x+y*k,1-y]));
  const all=pts.flat();if(!all.length)return "";const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),x0=Math.min(...xs)-.12,y0=Math.min(...ys)-.12,w=Math.max(...xs)-x0+.12,h=Math.max(...ys)-y0+.12;
  const d=pts.map(s=>s.map(([x,y],i)=>(i?"L":"M")+x.toFixed(3)+" "+y.toFixed(3)).join("")).join("");
  return `<svg class="pv" viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="${(h*.06).toFixed(3)}" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
const col=v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim()||"#888";

/* ---------- wybór materiału ---------- */
function render(el){if(K.on)kUnmount();P.el=el;P.item=null;stopAnim();
  if(P.mat==="kart")P.mat="lit";
  const MATS=[["elem","Szlaczki"],["lit","Litery"],["pary","Połączenia"],["slowa","Słowa"],["zdania","Zdania"]],st=stats(),hist=scoreMode()==="hist";
  let body="";
  if(P.mat==="kart"){const src=api.news&&api.news.sources?api.news.sources():[],nl=notes();P.srcs=src;
    body=`<div class="acts"><button type="button" class="btn primary" id="knew">${icon("expand")}<span>Pusta kartka na pełnym ekranie</span></button></div>
      <h3 class="hwlab">Przepisz news odręcznie</h3>
      ${src.length?`<div class="hwgrid wide">${src.map((x,i)=>`<button type="button" class="hwtile" data-ks="${i}"><small>${esc(x.src)}</small><b lang="ru" class="ksrc">${esc(x.title)}</b></button>`).join("")}</div>`:`<p class="note">Brak newsów – otwórz „Na dziś”, żeby pobrać Newsy dnia albo Słuchanie dnia.</p>`}
      ${S().hwSave!==false&&nl.length?`<h3 class="hwlab">Moje kartki</h3><div class="knotes">${nl.map(n=>`<div class="knote"><button type="button" class="btn" data-kn="${esc(n.id)}"><span><b>${esc(n.t)}</b><small>${new Date(n.d).toLocaleDateString("pl-PL",{day:"numeric",month:"short"})} · ${n.pages.length} ${n.pages.length===1?"strona":n.pages.length<5?"strony":"stron"}${n.sents&&n.sents.length?` · zdanie ${n.si+1} z ${n.sents.length}`:""}</small></span></button><button type="button" class="say" data-kd="${esc(n.id)}" aria-label="Usuń kartkę">${icon("trash")}</button></div>`).join("")}</div>`:""}`}
  else if(P.mat==="elem")body=`<div class="hwgrid wide">${ELEMS.map((e,i)=>`<button type="button" class="hwtile grad" data-it="E:${e.id}" style="--oc:${oc(i)}">${elemSVG(e)}<b>${esc(e.t)}</b>${hist?dot(st["E:"+e.id]&&st["E:"+e.id].avg):""}</button>`).join("")}</div>`;
  else if(P.mat==="lit"){const ls=[...ABC].map(c=>P.upper?c.toUpperCase():c);
    const weak=hist?ls.filter(c=>st["L:"+c]).sort((a,b)=>st["L:"+a].avg-st["L:"+b].avg).slice(0,6).filter(c=>st["L:"+c].avg<80):[];
    body=`<div class="seg full" id="hwcase"><button type="button" data-v="0" aria-pressed="${!P.upper}">Małe litery</button><button type="button" data-v="1" aria-pressed="${P.upper}">Wielkie litery</button></div>
      ${weak.length?`<p class="hwlab">Najsłabiej idą:</p><div class="hwgrid">${weak.map((c,i)=>tile("L:"+c,c,st,i)).join("")}</div><p class="hwlab">Wszystkie:</p>`:""}
      <div class="hwgrid">${ls.map((c,i)=>tile("L:"+c,c,st,i)).join("")}</div>`}
  else if(P.mat==="pary")body=`<div class="hwgrid">${PAIRS.map((c,i)=>tile("C:"+c,c,st,i)).join("")}</div>`;
  else if(P.mat==="slowa"){WCACHE=WCACHE||shuf(words());const w=WCACHE.slice(0,14);
    body=`<div class="hwgrid wide">${w.map(([r,p],i)=>`<button type="button" class="hwtile" data-it="W:${esc(r)}" data-pl="${esc(p)}" style="--oc:${oc(i)}"><span class="hwcur" style="font-family:${FONT[style()]}">${esc(r)}</span><small>${esc(p)}</small>${hist?dot(st["W:"+r]&&st["W:"+r].avg):""}</button>`).join("")}</div>
      <div class="acts"><button type="button" class="btn" id="hwmore">${icon("reset")}<span>Inne słowa</span></button></div>`}
  else {SCACHE=SCACHE||shuf(sentences());const z=SCACHE.slice(0,10);
    body=`<div class="hwgrid wide">${z.map(([r,p],i)=>`<button type="button" class="hwtile" data-it="Z:${esc(r)}" data-pl="${esc(p)}" style="--oc:${oc(i)}"><span class="hwcur sm" style="font-family:${FONT[style()]}">${esc(r)}</span><small>${esc(p)}</small></button>`).join("")}</div>
      <div class="acts"><button type="button" class="btn" id="hwmore">${icon("reset")}<span>Inne zdania</span></button></div>`}
  el.innerHTML=`<p class="note pintro" hidden>Pisz rysikiem jak w rosyjskim zeszycie do kaligrafii. Wybierz ćwiczenie i pisz po wzorze. Wzór: ${style()==="adult"?"pismo dorosłe":"pismo szkolne (прописи)"} – zmienisz w Ustawieniach → Pisanie → Pismo ręczne.</p>
    <div class="seg full hwmat" id="hwmat" role="group">${MATS.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${P.mat===v}">${l}</button>`).join("")}</div>${body}`;
  el.onclick=e=>{const c=e.target.closest("#hwmat button");if(c){P.mat=c.dataset.v;render(el);return}
    const cs=e.target.closest("#hwcase button");if(cs){P.upper=cs.dataset.v==="1";render(el);return}
    if(e.target.closest("#hwmore")){if(P.mat==="slowa")WCACHE=shuf(WCACHE);else SCACHE=shuf(SCACHE);render(el);return}
    if(e.target.closest("#knew")){startKartka(null);api.go("kartka");return}
    const ks=e.target.closest("[data-ks]");if(ks){startKartka(P.srcs[+ks.dataset.ks]);api.go("kartka");return}
    const kn=e.target.closest("[data-kn]");if(kn){if(openNote(kn.dataset.kn))api.go("kartka");return}
    const kd=e.target.closest("[data-kd]");if(kd){delNote(kd.dataset.kd);toast("Usunięto kartkę");render(el);return}
    const t=e.target.closest("[data-it]");if(t)open(t.dataset.it,t.dataset.pl||"")}}
function tile(key,c,st,i){const s=st[key];return `<button type="button" class="hwtile let" data-it="${esc(key)}" style="--oc:${oc(i||0)}"><span class="hwcur" style="font-family:${FONT[style()]}">${esc(c)}</span><small>${esc(c)}</small>${scoreMode()==="hist"?dot(s&&s.avg):""}</button>`}
function itemFrom(key,pl){const k=key[0],v=key.slice(2);
  if(k==="E"){const e=ELEMS.find(x=>x.id===v);return e&&{key,kind:"elem",elem:e,label:e.t}}
  if(k==="L")return {key,kind:"lit",text:v,label:v.toUpperCase()+v.toLowerCase()===v+v?v:v};
  if(k==="C")return {key,kind:"pary",text:v,label:v};
  if(k==="W")return {key,kind:"slowa",text:v,label:v,pl};
  if(k==="Z")return {key,kind:"zdania",text:v,label:v,pl};return null}
function open(key,pl){const it=itemFrom(key,pl);if(!it)return;P.item=it;P.strokes=[];P.checked=false;const ms=modes().map(m=>m[0]);if(!ms.includes(P.mode))P.mode=ms[0];if(location.hash==="#pismo/c")exercise(P.el);else api.go("c")}
function next(){const it=P.item;if(!it)return;let key=null,pl="";
  if(it.kind==="lit"){const ls=[...ABC].map(c=>/[А-ЯЁ]/.test(it.text)?c.toUpperCase():c);key="L:"+ls[(ls.indexOf(it.text)+1)%ls.length]}
  else if(it.kind==="pary")key="C:"+PAIRS[(PAIRS.indexOf(it.text)+1)%PAIRS.length];
  else if(it.kind==="elem")key="E:"+ELEMS[(ELEMS.indexOf(it.elem)+1)%ELEMS.length].id;
  else if(it.kind==="slowa"){WCACHE=WCACHE||shuf(words());const w=WCACHE[Math.floor(Math.random()*WCACHE.length)];key="W:"+w[0];pl=w[1]}
  else {const z=nextSentence();key="Z:"+z[0];pl=z[1]}
  const n=itemFrom(key,pl);P.item=n;P.strokes=[];P.checked=false;exercise(P.el)}

/* ---------- ćwiczenie ---------- */
function exercise(el){if(K.on)kUnmount();P.el=el;stopAnim();const it=P.item;if(!it){render(el);return}
  const ms=modes(),sm=scoreMode();
  el.innerHTML=`<div class="hwhead"><div class="hwtitle">${it.kind==="elem"?`<b>${esc(it.label)}</b>`:`<b lang="ru" class="hwprint">${esc(it.text)}</b>`}${it.pl?`<small>${esc(it.pl)}</small>`:""}</div>
      ${it.kind!=="elem"&&api.speak?`<button type="button" class="say" id="hwsay" aria-label="Wymowa">${icon("speaker")}</button>`:""}</div>
    ${ms.length>1?`<div class="seg full" id="hwmode">${ms.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${P.mode===v}">${l}</button>`).join("")}</div>`:""}
    <p class="note hwtip" id="hwtip"></p>
    <div class="hwpad" id="hwpad"><canvas id="hwc"></canvas><canvas id="hwa" aria-hidden="true"></canvas></div>
    <div class="hwbar">${S().hwAnim!==false?`<button type="button" class="btn" id="hwshow">${icon("play")}<span>Pokaż, jak pisać</span></button>`:""}
      <button type="button" class="btn" id="hwa4">${icon("expand")}<span>Kartka A4</span></button>
      <button type="button" class="btn" id="hwundo">${icon("undo")}<span>Cofnij</span></button><button type="button" class="btn" id="hwclr">${icon("trash")}<span>Wyczyść</span></button>
      <button type="button" class="btn primary" id="hwchk">${icon("check")}<span>${sm==="view"?"Porównaj":"Sprawdź"}</span></button><button type="button" class="btn" id="hwnext">${icon("right")}<span>Dalej</span></button></div>
    <div class="hwres" id="hwres" aria-live="polite"></div>`;
  el.onclick=e=>{const b=e.target.closest("button");if(!b)return;
    if(b.closest("#hwmode")){P.mode=b.dataset.v;P.strokes=[];P.checked=false;exercise(el);return}
    if(b.id==="hwsay"){api.speak(it.text);return}
    if(b.id==="hwundo"){stopAnim();P.strokes.pop();P.checked=false;$("#hwres").innerHTML="";draw();return}
    if(b.id==="hwclr"){stopAnim();P.strokes=[];P.checked=false;$("#hwres").innerHTML="";draw();return}
    if(b.id==="hwchk"){check();return}
    if(b.id==="hwnext"){next();return}
    if(b.id==="hwa4"){const md=P.mode==="trace"?"trace":"under";
      if(it.kind==="elem"){startKartka(null);K.doc.t=it.label;K.doc.mode=md;K.doc.pages[0].elem=it.elem.id}
      else{const t=it.kind==="lit"||it.kind==="pary"?Array(it.kind==="lit"?30:18).fill(it.text).join(" "):it.text;startKartka({title:it.kind==="elem"?it.label:it.text,src:"Ćwiczenie pisma",text:t},md)}
      api.go("kartka");return}
    if(b.id==="hwshow"){animate();return}};
  const tip={trace:"Prowadź rysik po szarym wzorze.",copy:"Pierwszy wzór jest szary – napisz to samo w pustych miejscach obok i w liniach pod spodem.",mem:"Napisz to pismem odręcznym z pamięci, potem stuknij „Sprawdź”."}[P.mode];
  $("#hwtip").textContent=tip+(penSeen()?"":" Rysuje rysik i palec; gdy aplikacja wykryje rysik, dłoń przestanie rysować.");
  setup();}
const penSeen=()=>!!store.get("hw:pen",false);

/* układ: linie, strefy, wzory */
let LY=null,CTX=null,DPR=1;
function fontStr(H){return `${Math.round(H/LY.xr)}px ${FONT[style()]}`}
function measureFont(){const c=document.createElement("canvas").getContext("2d");c.font=`100px ${FONT[style()]}`;
  const x=c.measureText("ххоо"),cap=c.measureText("БДЙ"),d=c.measureText("руд");
  return {xr:(x.actualBoundingBoxAscent||50)/100,cr:(cap.actualBoundingBoxAscent||75)/100,dr:(d.actualBoundingBoxDescent||25)/100}}
function layout(W){const it=P.item,sz={s:30,m:40,l:54}[S().hwSize]||40,m=measureFont();
  let H=Math.min(sz,W/9);LY={xr:m.xr,cr:m.cr,dr:m.dr};const pad=Math.round(H*.5);
  const c=document.createElement("canvas").getContext("2d");const tw=(t,h)=>{c.font=`${Math.round(h/m.xr)}px ${FONT[style()]}`;return c.measureText(t).width};
  const avail=W-2*pad;let tlines=[];
  if(it.kind==="slowa"||it.kind==="zdania"){
    while(tw(it.text,H)>avail*(it.kind==="slowa"?1:3)&&H>22)H-=2;
    const ws=it.text.split(" ");let cur="";ws.forEach(w=>{const t=cur?cur+" "+w:w;if(tw(t,H)>avail&&cur){tlines.push(cur);cur=w}else cur=t});if(cur)tlines.push(cur);
    while(tlines.some(l=>tw(l,H)>avail)&&H>20)H-=2}
  const asc=Math.max(m.cr/m.xr,1.6)*H+H*.25,desc=Math.max(m.dr/m.xr,.8)*H+H*.25,pitch=Math.round(asc+desc);
  LY=Object.assign(LY,{H,pad,asc,desc,pitch,W,thick:Math.max(2,H*.11)});
  const zones=[],lines=[];const addLine=()=>{const i=lines.length,b=Math.round(pad*.4+asc+i*pitch);lines.push(b);return b};
  const mode=P.mode;
  if(it.kind==="elem"){const L=avail/H;
    if(mode==="trace"){for(let i=0;i<2;i++){const b=addLine();zones.push({x:0,y:b-asc,w:W,h:pitch,tpl:{elem:it.elem,x:pad,b,L},ghost:true,align:false})}}
    else{const b=addLine();zones.push({x:0,y:b-asc,w:W,h:pitch,tpl:{elem:it.elem,x:pad,b,L},ghost:mode==="copy",align:false,model:true});
      for(let i=0;i<2;i++){const b2=addLine();zones.push({x:0,y:b2-asc,w:W,h:pitch,tpl:{elem:it.elem,x:pad,b:b2,L},ghost:false,align:true})}}}
  else if(it.kind==="lit"||it.kind==="pary"){const w=tw(it.text,H),step=Math.max(w+H*.9,H*1.6),n=Math.max(2,Math.floor(avail/step));
    for(let l=0;l<2;l++){const b=addLine();for(let i=0;i<n;i++){const x=pad+i*step+(step-w)/2,model=mode==="copy"&&l===0&&i===0;
      zones.push({x:pad+i*step,y:b-asc,w:step,h:pitch,tpl:{text:it.text,x,b},ghost:mode==="trace"||model,align:mode!=="trace",model,slot:mode!=="trace"&&!model})}}}
  else{tlines.forEach(t=>{const b=addLine();
      if(mode==="trace")zones.push({x:0,y:b-asc,w:W,h:pitch,tpl:{text:t,x:pad,b},ghost:true,align:false});
      else{if(mode==="copy")zones.push({x:0,y:b-asc,w:W,h:pitch,tpl:{text:t,x:pad,b},ghost:true,align:false,model:true});
        const b2=mode==="copy"?addLine():b;zones.push({x:0,y:b2-asc,w:W,h:pitch,tpl:{text:t,x:pad,b:b2},ghost:false,align:true})}});
    if(mode==="trace"&&it.kind==="slowa"&&tlines.length===1){const b=addLine();zones.push({x:0,y:b-asc,w:W,h:pitch,tpl:{text:tlines[0],x:pad,b},ghost:true,align:false})}}
  LY.lines=lines;LY.zones=zones;LY.Hc=Math.round(lines[lines.length-1]+desc+pad*.4)}
function drawTpl(ctx,tpl,color,lw){
  if(tpl.elem){const sl=SLANT[style()],H=LY.H;ctx.strokeStyle=color;ctx.lineWidth=lw||LY.thick;ctx.lineCap=ctx.lineJoin="round";
    tpl.elem.f(tpl.L).forEach(s=>{ctx.beginPath();s.forEach(([u,v],i)=>{const X=tpl.x+(u+v*sl)*H,Y=tpl.b-v*H;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});ctx.stroke()})}
  else{ctx.fillStyle=color;ctx.font=fontStr(LY.H);ctx.textBaseline="alphabetic";ctx.fillText(tpl.text,tpl.x,tpl.b)}}
function elemPaths(tpl){const sl=SLANT[style()],H=LY.H;return tpl.elem.f(tpl.L).map(s=>s.map(([u,v])=>[tpl.x+(u+v*sl)*H,tpl.b-v*H]))}
function setup(){const pad=$("#hwpad"),cv=$("#hwc"),an=$("#hwa");if(!pad)return;
  const go=()=>{const W=Math.max(280,Math.floor(pad.clientWidth));layout(W);DPR=Math.min(2.5,window.devicePixelRatio||1);
    [cv,an].forEach(c=>{c.width=W*DPR;c.height=LY.Hc*DPR;c.style.width=W+"px";c.style.height=LY.Hc+"px"});
    CTX=cv.getContext("2d");CTX.setTransform(DPR,0,0,DPR,0,0);draw();if(P.checked)check(true)};
  const f=`40px ${FONT[style()]}`;(document.fonts&&document.fonts.load?document.fonts.load(f,"абвЖ"):Promise.resolve()).then(go,go);
  bindPen(cv);
  if(!setup.rs){setup.rs=true;let tm=0;addEventListener("resize",()=>{clearTimeout(tm);tm=setTimeout(()=>{if($("#hwpad")&&LY&&Math.abs($("#hwpad").clientWidth-LY.W)>20){P.strokes=[];P.checked=false;const r=$("#hwres");if(r)r.innerHTML="";setup()}},200)})}}
function guides(ctx){const W=LY.W,H=LY.H,ln=col("--line"),fa=col("--faint"),sl=SLANT[style()];
  ctx.clearRect(0,0,W,LY.Hc);
  LY.lines.forEach(b=>{ctx.lineWidth=1;
    ctx.strokeStyle=ln;ctx.setLineDash([]);[b-H*(LY.cr/LY.xr),b+H*(LY.dr/LY.xr)].forEach(y=>{ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()});
    ctx.strokeStyle=fa;[b,b-H].forEach((y,i)=>{ctx.setLineDash(i?[6,5]:[]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()});ctx.setLineDash([]);
    if(S().hwGuides!==false){ctx.strokeStyle=ln;const top=b-H*(LY.cr/LY.xr),bot=b+H*(LY.dr/LY.xr);for(let x=-200;x<W+200;x+=H*.9){ctx.beginPath();ctx.moveTo(x-(b-bot)*sl*-1,bot);ctx.lineTo(x+(b-top)*sl,top);ctx.stroke()}}});
  LY.zones.forEach(z=>{if(z.slot){ctx.fillStyle=fa;ctx.fillRect(z.x+4,z.tpl.b-1,6,3)}})}
function draw(){if(K.on)return kDraw();if(!CTX||!LY)return;const ctx=CTX;guides(ctx);
  const gh=document.documentElement.matches("[data-theme=dark]")||(!document.documentElement.matches("[data-theme=light]")&&matchMedia("(prefers-color-scheme: dark)").matches)?"rgba(255,255,255,.22)":"rgba(20,26,38,.17)";
  LY.zones.forEach(z=>{if(z.ghost)drawTpl(ctx,z.tpl,gh)});
  const ink=col("--ink");P.strokes.forEach(s=>stroke(ctx,s,ink))}
function stroke(ctx,s,c,lw){if(!s.length)return;ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineWidth=lw||LY.thick;ctx.lineCap=ctx.lineJoin="round";
  if(s.length===1){ctx.beginPath();ctx.arc(s[0][0],s[0][1],(lw||LY.thick)/2,0,7);ctx.fill();return}
  ctx.beginPath();ctx.moveTo(s[0][0],s[0][1]);for(let i=1;i<s.length-1;i++){const mx=(s[i][0]+s[i+1][0])/2,my=(s[i][1]+s[i+1][1])/2;ctx.quadraticCurveTo(s[i][0],s[i][1],mx,my)}
  const l=s[s.length-1];ctx.lineTo(l[0],l[1]);ctx.stroke()}

/* rysik: tylko pióro, gdy wykryto rysik (dłoń nie rysuje); szeroki dotyk = dłoń */
function bindPen(cv){let cur=null,pid=null;
  const pos=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  const okType=e=>{if(e.pointerType==="pen"){if(!penSeen()){store.set("hw:pen",true);const t=$("#hwtip");if(t)t.textContent=t.textContent.replace(/ Rysuje rysik.*$/,"")}return true}
    if(e.pointerType==="touch"){const m=S().hwPen||"auto";if(m==="pen")return false;if(m==="auto"&&penSeen())return false;if((e.width||0)>45||(e.height||0)>45)return false}return true};
  cv.onpointerdown=e=>{if(pid!=null||!okType(e))return;e.preventDefault();stopAnim();if(P.checked){P.checked=false;$("#hwres").innerHTML="";draw()}
    pid=e.pointerId;try{cv.setPointerCapture(pid)}catch(x){}cur=[pos(e)];P.strokes.push(cur);draw()};
  cv.onpointermove=e=>{if(e.pointerId!==pid||!cur)return;e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
    const ctx=CTX;evs.forEach(ev=>{const p=pos(ev),l=cur[cur.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])<1.2)return;cur.push(p);
      ctx.strokeStyle=col("--ink");ctx.lineWidth=LY.thick;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(l[0],l[1]);ctx.lineTo(p[0],p[1]);ctx.stroke()})};
  const up=e=>{if(e.pointerId!==pid)return;pid=null;cur=null;draw()};
  cv.onpointerup=up;cv.onpointercancel=up;cv.oncontextmenu=e=>e.preventDefault()}

/* ---------- ocena ---------- */
const G=2;/* piksele na komórkę siatki */
function maskOf(w,h,paint){const c=document.createElement("canvas");c.width=Math.ceil(w/G);c.height=Math.ceil(h/G);const x=c.getContext("2d");x.scale(1/G,1/G);paint(x);
  const d=x.getImageData(0,0,c.width,c.height).data,m=new Uint8Array(c.width*c.height);for(let i=0;i<m.length;i++)m[i]=d[i*4+3]>60?1:0;return {m,w:c.width,h:c.height}}
function dist(M){const {w,h,m}=M,D=new Float32Array(w*h),INF=1e9;for(let i=0;i<m.length;i++)D[i]=m[i]?0:INF;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;let v=D[i];if(x>0)v=Math.min(v,D[i-1]+1);if(y>0){v=Math.min(v,D[i-w]+1);if(x>0)v=Math.min(v,D[i-w-1]+1.414);if(x<w-1)v=Math.min(v,D[i-w+1]+1.414)}D[i]=v}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;let v=D[i];if(x<w-1)v=Math.min(v,D[i+1]+1);if(y<h-1){v=Math.min(v,D[i+w]+1);if(x<w-1)v=Math.min(v,D[i+w+1]+1.414);if(x>0)v=Math.min(v,D[i+w-1]+1.414)}D[i]=v}return D}
function bbox(pts){let a=1e9,b=1e9,c=-1e9,d=-1e9;pts.forEach(([x,y])=>{a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)});return {x:a,y:b,w:c-a,h:d-b,cx:(a+c)/2,cy:(b+d)/2}}
function maskBBox(M){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let y=0;y<M.h;y++)for(let x=0;x<M.w;x++)if(M.m[y*M.w+x]){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}
  return a>c?null:{x:a*G,y:b*G,w:(c-a+1)*G,h:(d-b+1)*G,cx:(a+c+1)/2*G,cy:(b+d+1)/2*G}}
function check(silent){if(!LY)return;stopAnim();if(!silent&&api.act)try{api.act("w")}catch(e){}const sm=scoreMode(),ctx=CTX;
  /* kreski → strefy (strefa z największą liczbą punktów kreski) */
  const zs=LY.zones.filter(z=>!z.model||P.mode==="trace");const per=zs.map(()=>[]);
  P.strokes.forEach(s=>{let best=-1,bn=0;zs.forEach((z,i)=>{const n=s.filter(([x,y])=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<z.y+z.h).length;if(n>bn){bn=n;best=i}});if(best>=0)per[best].push(s)});
  const used=zs.map((z,i)=>({z,s:per[i]})).filter(o=>o.s.length);
  if(!used.length){if(!silent)toast("Najpierw napisz coś rysikiem w liniaturze","info");return}
  draw();const res=[];const okC=col("--ok"),badC=col("--bad"),tplC="rgba(60,110,220,.38)";
  used.forEach(({z,s})=>{
    const T=maskOf(z.w,z.h,x=>{x.translate(-z.x,-z.y);drawTpl(x,z.tpl,"#000")}),tb=maskBBox(T);if(!tb)return;
    let map=p=>p,inv=null;
    if(z.align){const ub=bbox([].concat(...s)),k=Math.min(2,Math.max(.5,(tb.h)/Math.max(8,ub.h+LY.thick)));
      map=([x,y])=>[(x-ub.cx)*k+tb.cx+z.x,(y-ub.cy)*k+tb.cy+z.y];inv={k,ub,tb}}
    const ss=s.map(st=>st.map(map));
    const U=maskOf(z.w,z.h,x=>{x.translate(-z.x,-z.y);ss.forEach(st=>stroke(x,st,"#000",LY.thick*(inv?inv.k:1)))});
    const DT=dist(T),DU=dist(U),tol=(z.align?.2:.12)*LY.H/G;let tp=0,th=0,up=0,uh=0;
    for(let i=0;i<T.m.length;i++){if(T.m[i]){tp++;if(DU[i]<=tol)th++}if(U.m[i]){up++;if(DT[i]<=tol)uh++}}
    const R=tp?th/tp:0,Pp=up?uh/up:0,f1=R+Pp?2*R*Pp/(R+Pp):0,sc=Math.round(100*Math.max(0,Math.min(1,(f1-.3)/.65)));res.push(sc);
    /* rysunek: wzór pod spodem, ślad zielony/czerwony */
    ctx.save();if(inv){const {k,ub,tb:t}=inv;ctx.translate(ub.cx,ub.cy);ctx.scale(1/k,1/k);ctx.translate(-(t.cx+z.x),-(t.cy+z.y))}
    if(!z.ghost)drawTpl(ctx,z.tpl,tplC);ctx.restore();
    if(sm==="view"){s.forEach(st=>stroke(ctx,st,col("--ink")))}
    else s.forEach((st,si)=>{const mp=ss[si];for(let i=0;i<st.length;i++){const q=mp[i],gx=Math.floor((q[0]-z.x)/G),gy=Math.floor((q[1]-z.y)/G),d=(gx>=0&&gy>=0&&gx<T.w&&gy<T.h)?DT[gy*T.w+gx]:1e9;
      const a=st[Math.max(0,i-1)],b=st[i];ctx.strokeStyle=d<=tol?okC:badC;ctx.lineWidth=LY.thick;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0]+.01,b[1]);ctx.stroke()}})});
  P.checked=true;if(!res.length)return;
  const sc=Math.round(res.reduce((a,b)=>a+b,0)/res.length);
  if(sm==="view"){$("#hwres").innerHTML=`<p class="note">Niebieski – wzór pod Twoim pismem. Porównaj kształt, pochylenie i wysokość liter.</p>`;return}
  const msg=sc>=85?"Świetnie – prawie jak we wzorze!":sc>=70?"Dobrze. Popraw miejsca na czerwono.":sc>=50?"Nieźle, ale kształt jeszcze odbiega od wzoru.":"Spróbuj jeszcze raz – wolniej, po wzorze.";
  if(!silent){buzz(sc>=70?12:20);if(sm==="hist"&&P.item)saveStat(P.item.key,sc)}
  const st=sm==="hist"&&P.item?stats()[P.item.key]:null;
  $("#hwres").innerHTML=`<div class="hwscore ${sc>=80?"ok":sc>=60?"mid":"low"}"><b>${sc}%</b><span>${msg}${res.length>1?` <small>(średnio z ${res.length} prób w linii)</small>`:""}</span></div>
    <p class="note">Zielone – zgodne ze wzorem, czerwone – poza linią wzoru, niebieskie – wzór.${st?` Najlepszy wynik: ${st.best}% · średnio: ${st.avg}% · prób: ${st.n}.`:""}</p>`}


/* ---------- Kartka A4 na pełnym ekranie (5.21): swobodne pisanie i przepisywanie newsów ---------- */
let K={on:false,doc:null,pi:0,s:0,ox:0,undo:[],redo:[],er:false,tool:"pen",z:{k:1,x:0,y:0}};
const PAPERS=[["propisi","Прописи"],["lines","W linie"],["grid","W kratkę"],["blank","Czysta"]];
const NMODES=[["trace","Po wzorze"],["under","Pod tekstem"],["free","Swobodnie"]];
const paperOf=p=>PAPERS.some(x=>x[0]===(p&&p.paper))?p.paper:(PAPERS.some(x=>x[0]===S().hwPaper)?S().hwPaper:"lines");
const newPage=()=>{const l=K.doc.pages[K.doc.pages.length-1];return {st:[],bl:[],next:0,paper:K.doc.paper,elem:l&&l.elem||undefined}};
const nmode=()=>NMODES.some(m=>m[0]===S().hwNewsMode)?S().hwNewsMode:"under";
const splitSent=t=>String(t||"").replace(/\s+/g," ").split(/(?<=[.!?…])\s+(?=[«„"А-ЯЁ0-9—–-])/).map(s=>s.trim()).filter(s=>(s.match(/[А-Яа-яЁё]/g)||[]).length>=3);
function newDoc(src){return {id:Date.now().toString(36),t:src?src.title:"Kartka",src:src?src.src||"":"",sents:src?splitSent(src.text).slice(0,120):[],si:0,
  pages:[{st:[],bl:[],next:0,paper:S().hwPaper||"lines"}],paper:S().hwPaper||"lines",mode:src?nmode():"free",d:Date.now()}}
function notes(){const n=store.get("hw:notes",[]);return Array.isArray(n)?n:[]}
let saveT=0,saveWarn=false;
function saveDoc(now){if(!K.doc||S().hwSave===false&&!K.doc.sl)return;clearTimeout(saveT);const go=()=>{const d=K.doc;d.d=Date.now();
    const q=x=>Math.round(x*2500)/2500,pack=Object.assign({},d,{pages:d.pages.map(p=>Object.assign({},p,{st:p.st.map(s=>s.map(([x,y])=>[q(x),q(y)]))}))});
    /* 8.55: notatka ze Słuchania dnia – tusz wraca do Słuchania (historia dnia), nie do „Kartek A4” */
    if(d.sl){if(api.slInk)api.slInk(d.sl,pack.pages.map(p=>p.sm&&p.sm.some(m=>m!=="k2")?{st:p.st,sm:p.sm.slice(0,p.st.length),paper:p.paper}:{st:p.st,paper:p.paper}));return}
    if(!d.pages.some(p=>p.st.length)&&!notes().some(n=>n.id===d.id))return;
    const l=notes().filter(n=>n.id!==d.id);l.unshift(pack);
    for(let k=l.length;k>=1;k--){try{store.set("hw:notes",l.slice(0,Math.min(k,30)));if(store.get("hw:notes",[]).length)return}catch(e){}}
    if(!saveWarn){saveWarn=true;toast("Brak miejsca na zapis kartek – usuń stare w „Kartki A4”","alert")}};
  now?go():(saveT=setTimeout(go,700))}
/* geometria strony: wszystko w jednostkach szerokości strony (1 = szerokość), wysokość A4 = 1.4142 */
function kGeo(pg){const d=K.doc,m=measureFont(),H={s:.02,m:.025,l:.031}[S().hwKSize||S().hwSize]||.025,pp=paperOf(pg||d.pages[K.pi]);
  const asc=Math.max(m.cr/m.xr,1.5)*H+H*.2,desc=Math.max(m.dr/m.xr,.8)*H+H*.2;
  const pitch=pp==="propisi"?asc+desc:pp==="grid"?Math.ceil((asc+desc)/(H*.75))*H*.75:asc+desc,top=.07,mar=.07;
  const lines=[];let b=pp==="grid"?Math.ceil((top+asc)/(H*.75))*H*.75:top+asc;while(b+desc<1.4142-.05){lines.push(b);b+=pitch}
  return {H,m,asc,desc,pitch,mar,lines,pp}}
function kLY(pg){const g=kGeo(pg),s=K.s;LY={H:g.H*s,xr:g.m.xr,cr:g.m.cr,dr:g.m.dr,thick:Math.max(1.6,g.H*s*.11),W:s,Hc:1.4142*s,lines:[],zones:[]};return g}
function wrapText(t,H,maxW){const c=document.createElement("canvas").getContext("2d");c.font=`${Math.round(H/LY.xr)}px ${FONT[style()]}`;
  const out=[];let cur="";t.split(" ").forEach(w=>{const n=cur?cur+" "+w:w;if(c.measureText(n).width>maxW&&cur){out.push(cur);cur=w}else cur=n});if(cur)out.push(cur);return out}
function blockFor(si){const d=K.doc;for(let pi=0;pi<d.pages.length;pi++){const b=d.pages[pi].bl.find(x=>x.si===si);if(b)return {pi,b}}return null}
function ensureBlock(){const d=K.doc;if(!d.sents.length)return null;let f=blockFor(d.si);if(f)return f;
  let pi=d.pages.length-1,p=d.pages[pi],g=kLY(p),tl=wrapText(d.sents[d.si],g.H*K.s,(1-2*g.mar)*K.s);
  if(p.next+tl.length>g.lines.length){d.pages.push(newPage());pi++;p=d.pages[pi];g=kLY(p);tl=wrapText(d.sents[d.si],g.H*K.s,(1-2*g.mar)*K.s)}
  const b={si:d.si,mode:d.mode,tl,l0:p.next};p.bl.push(b);p.next+=tl.length;return {pi,b}}
function kZones(b,g){/* strefy linii bloku */const s=K.s;return b.tl.map((t,i)=>{const base=g.lines[b.l0+i]*s;return {x:0,y:base-g.asc*s,w:s,h:g.pitch*s,tpl:{text:t,x:g.mar*s,b:base},ghost:b.mode==="trace",align:b.mode==="under"}})}
function kPaper(ctx,g,s,forImg){const pp=g.pp,W=s,Hh=1.4142*s;ctx.fillStyle="#FDFCF8";ctx.fillRect(0,0,W,Hh);
  const ln="#D9DEE8",fa="#A9B1C2";ctx.lineWidth=1;
  if(pp==="grid"){ctx.strokeStyle=ln;const c=g.H*.75*s;for(let x=c;x<W;x+=c){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,Hh);ctx.stroke()}for(let y=c;y<Hh;y+=c){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}}
  g.lines.forEach(b0=>{const b=b0*s,H=g.H*s;
    if(pp==="lines"){ctx.strokeStyle=fa;ctx.beginPath();ctx.moveTo(0,b);ctx.lineTo(W,b);ctx.stroke()}
    if(pp==="propisi"){ctx.strokeStyle=ln;[b-H*(g.m.cr/g.m.xr),b+H*(g.m.dr/g.m.xr)].forEach(y=>{ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()});
      ctx.strokeStyle=fa;[b,b-H].forEach((y,i)=>{ctx.setLineDash(i?[6,5]:[]);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()});ctx.setLineDash([]);
      if(S().hwGuides!==false){ctx.strokeStyle=ln;const sl=SLANT[style()],t=b-H*(g.m.cr/g.m.xr),bo=b+H*(g.m.dr/g.m.xr);for(let x=-200;x<W+200;x+=H*.9){ctx.beginPath();ctx.moveTo(x-(bo-b)*sl,bo);ctx.lineTo(x+(b-t)*sl,t);ctx.stroke()}}}});
  if(pp!=="blank"&&pp!=="grid"){ctx.strokeStyle="rgba(198,42,31,.35)";ctx.beginPath();ctx.moveTo(g.mar*s*.6,0);ctx.lineTo(g.mar*s*.6,Hh);ctx.stroke()}}
function kDraw(){if(!K.on||!K.ctx)return;const p=K.doc.pages[K.pi],g=kLY(p),ctx=K.ctx,s=K.s;
  ctx.clearRect(0,0,s,1.4142*s);kPaper(ctx,g,s,true);
  p.bl.forEach(b=>{if(b.mode==="trace")kZones(b,g).forEach(z=>drawTpl(ctx,z.tpl,"rgba(20,26,38,.16)"))});
  if(p.elem)eZones(p,g).forEach(z=>{if(z.ghost)drawTpl(ctx,z.tpl,"rgba(20,26,38,.16)")});
  kInk(ctx,p,s,LY.thick)}
/* szlaczki na kartce: „Po wzorze” – wzór w każdej linii; „Obok wzoru” – wzór w co drugiej linii, piszesz w linii pod nim */
const isElemDoc=()=>!!(K.doc&&K.doc.pages.some(p=>p.elem));
function eZones(p,g){const s=K.s,e=ELEMS.find(x=>x.id===p.elem);if(!e)return [];const tr=K.doc.mode==="trace";
  return g.lines.map((b0,i)=>{const b=b0*s;return {x:0,y:b-g.asc*s,w:s,h:g.pitch*s,tpl:{elem:e,x:g.mar*s,b,L:(1-2*g.mar)/g.H},ghost:tr||i%2===0,align:false,model:!tr&&i%2===0}})}
function eStrip(){const el=$("#kstrip");if(!el)return;const d=K.doc,p=d.pages[K.pi],e=ELEMS.find(x=>x.id===p.elem)||ELEMS[0];el.classList.toggle("min",!!K.min);
  el.innerHTML=K.min?`<div class="kminrow"><button type="button" class="kmini" id="kunfold">${esc(e.t)}</button><button type="button" class="kb" id="kchk" aria-label="Sprawdź">${icon("check")}</button><button type="button" class="kb" id="ken" aria-label="Następny szlaczek">${icon("right")}</button></div><div class="hwres kres" id="hwres"></div>`
   :`<div class="khead"><span class="ks">Szlaczek: <b>${esc(e.t)}</b></span><div class="seg" id="kmode">${[["trace","Po wzorze"],["under","Obok wzoru"]].map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${d.mode===v}">${l}</button>`).join("")}</div></div>
    <div class="kacts"><button type="button" class="btn small" id="kchk">${icon("check")}<span>${scoreMode()==="view"?"Porównaj":"Sprawdź"}</span></button><button type="button" class="btn primary small" id="ken"><span>Następny szlaczek</span>${icon("right")}</button></div>
    <div class="hwres kres" id="hwres" aria-live="polite"></div>`}
/* 8.67: kartka jak w aplikacji do pisania na tablecie – jasny papier, pływający pasek narzędzi (pióro z kolorem i grubością, zakreślacz, gumka, cofnij, ponów), odtwarzacz jako kapsuła, powiększanie dwoma palcami */
const PENC=[["k","#1C1A17","Czarny"],["b","#1F4FA8","Niebieski"],["r","#C62A1F","Czerwony"],["g","#2C7A4B","Zielony"]],PENW=[[1,.7,"Cienko"],[2,1,"Średnio"],[3,1.6,"Grubo"]];
const penC=()=>PENC.some(x=>x[0]===store.get("hw:pc","k"))?store.get("hw:pc","k"):"k",penW=()=>[1,2,3].includes(+store.get("hw:pw",2))?+store.get("hw:pw",2):2;
const kTool=()=>K.er?"er":K.tool==="hl"?"hl":"pen";
function kToolsHTML(){const t=kTool();return `<div class="ktools" id="ktools" role="toolbar" aria-label="Narzędzia">
    <button type="button" class="kt1${t==="pen"?" on":""}" id="kpen" data-tool="pen" aria-label="Pióro" aria-pressed="${t==="pen"}">${icon("pen")}<i class="kdot" style="--c:${PENC.find(x=>x[0]===penC())[1]}"></i></button>
    <button type="button" class="kt1${t==="hl"?" on":""}" id="khl" data-tool="hl" aria-label="Zakreślacz" aria-pressed="${t==="hl"}">${icon("marker")}</button>
    <button type="button" class="kt1 ker${t==="er"?" on":""}" id="ker" aria-label="Gumka" aria-pressed="${t==="er"}" data-m="${erMode()}">${icon("eraser")}</button>
    <span class="kpens" id="kpens"><span class="ksep"></span>${PENC.map(([k,c,l])=>`<button type="button" class="kc${penC()===k?" on":""}" data-pc="${k}" style="--c:${c}" aria-label="${l}" aria-pressed="${penC()===k}"><i></i></button>`).join("")}
      <span class="ksep"></span>${PENW.map(([w,m,l])=>`<button type="button" class="kwd${penW()===w?" on":""}" data-pw="${w}" aria-label="${l}" aria-pressed="${penW()===w}"><i style="--w:${[0,6,10,15][w]}px"></i></button>`).join("")}</span>
    <span class="ksep"></span>
    <button type="button" class="kt1" id="kundo" aria-label="Cofnij">${icon("undo")}</button>
    <button type="button" class="kt1" id="kredo" aria-label="Ponów">${icon("redo")}</button></div>`}
function kToolsSync(){const tb=$("#ktools");if(!tb)return;const t=kTool();
  [["kpen","pen"],["khl","hl"],["ker","er"]].forEach(([id,v])=>{const b=$("#"+id);b.classList.toggle("on",t===v);b.setAttribute("aria-pressed",t===v)});$("#ker").dataset.m=erMode();
  $$("#ktools [data-pc]").forEach(b=>{const on=b.dataset.pc===penC();b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
  $$("#ktools [data-pw]").forEach(b=>{const on=+b.dataset.pw===penW();b.classList.toggle("on",on);b.setAttribute("aria-pressed",on)});
  $("#kpen .kdot").style.setProperty("--c",PENC.find(x=>x[0]===penC())[1]);
  const pg=K.doc&&K.doc.pages[K.pi];$("#kundo").disabled=!K.undo.some(u=>u.pi===K.pi)&&!(pg&&pg.st.length);$("#kredo").disabled=!K.redo.some(u=>u.pi===K.pi)}
/* 9.0: kartka na cały ekran – na Androidzie chowa paski systemu, w przeglądarce tryb pełnoekranowy (iPhone: bez zmian) */
function kFull(on){if(S().hwKFull===false&&on)return;try{const A=window.AndroidApp;if(A&&A.immersive){A.immersive(!!on);return}
  const de=document.documentElement;if(on){if(!document.fullscreenElement&&de.requestFullscreen&&!navigator.webdriver)de.requestFullscreen({navigationUI:"hide"}).catch(()=>{})}else if(document.fullscreenElement&&document.exitFullscreen)document.exitFullscreen().catch(()=>{})}catch(e){}}
/* ochrona przed przypadkowym dotknięciem: gdy rysik jest przy ekranie (pisze albo przed chwilą pisał), przyciski nie reagują na dłoń i palce */
let PEN_T=0,PEN_DOWN=false;
const kGuardOn=()=>S().hwKGuard!==false;
function kGuard(o){const near=()=>PEN_DOWN||Date.now()-PEN_T<900;let blk=false;
  o.addEventListener("pointermove",e=>{if(e.pointerType==="pen")PEN_T=Date.now()},true);
  o.addEventListener("pointerdown",e=>{if(e.pointerType==="pen"){PEN_T=Date.now();return}blk=false;if(!kGuardOn()||e.target.closest("#kcv"))return;
    if(e.pointerType==="touch"&&e.target.closest("button")&&(near()||(e.width||0)>60||(e.height||0)>60)){blk=true;e.preventDefault();e.stopPropagation()}},true);
  o.addEventListener("click",e=>{if(blk){blk=false;e.preventDefault();e.stopPropagation()}},true);
  o.addEventListener("contextmenu",e=>e.preventDefault())}
function kMount(){kUnmount();K.on=true;K.min=!!store.get("hw:kmin",false);K.z={k:1,x:0,y:0};const d=K.doc;if(K.pi>=d.pages.length)K.pi=d.pages.length-1;
  const o=document.createElement("div");o.className="kart";o.id="kart";document.body.appendChild(o);document.body.classList.add("locked");kGuard(o);kFull(true);
  const fold=d.sents.length||d.pages.some(p=>p.elem);
  o.innerHTML=`<div class="kbar">
      <button type="button" class="kb kr" id="kx" aria-label="Zamknij kartkę">${icon("close")}</button>
      <span class="kt">${esc(d.t)}</span>
      <span class="kpager" id="kpager"><button type="button" class="kb" id="kprev" aria-label="Poprzednia strona">${icon("left")}</button><span class="kpn" id="kpn"></span><button type="button" class="kb" id="knext" aria-label="Następna strona">${icon("right")}</button><button type="button" class="kb" id="kadd2" aria-label="Nowa strona">${icon("plus")}</button></span>
      ${fold?`<button type="button" class="kb kr kfold${K.min?" on":""}" id="kfold" aria-label="${K.min?"Pokaż tekst":"Schowaj tekst"}">${icon("chev")}</button>`:""}
      <button type="button" class="kb kr" id="kmore" aria-label="Więcej">${icon("more")}</button>
      <div class="kextra" id="kextra" role="menu"><button type="button" class="kmi" id="kadd"><span>Nowa strona</span>${icon("plus")}</button>
        <button type="button" class="kmi" id="kset"><span>Rodzaj kartki</span>${icon("sliders")}</button>
        <button type="button" class="kmi" id="kimg"><span>Zapisz jako obrazek</span>${icon("download")}</button>
        <button type="button" class="kmi red" id="kclr"><span>Wyczyść stronę</span>${icon("trash")}</button></div></div>
    <div class="kset" id="ksetp" hidden><div class="seg" id="kpaper">${PAPERS.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${paperOf(d.pages[K.pi])===v}">${l}</button>`).join("")}</div></div>
    ${d.say&&api.sayLong?`<div class="kply" id="kply"><button type="button" class="kb" id="kp0" aria-label="Od początku">${icon("reset")}</button><button type="button" class="kb" id="kpb" aria-label="Poprzednie zdanie">${icon("left")}</button><button type="button" class="kb kpp" id="kpp" aria-label="Odsłuchaj">${icon("play")}</button><button type="button" class="kb" id="kpf" aria-label="Następne zdanie">${icon("right")}</button><span class="kpn" id="kpi"></span></div>`:""}
    ${d.sents.length||d.pages.some(p=>p.elem)?`<div class="kstrip" id="kstrip"></div>`:""}
    <div class="kpage" id="kpage"><canvas id="kcv"></canvas><button type="button" class="kzoom" id="kzoom" hidden aria-label="Pokaż całą stronę"></button></div>
    ${kToolsHTML()}
    <div class="kscroll" id="kscroll" hidden><button type="button" class="kb" id="kup" aria-label="Przewiń w górę">${icon("up")}</button><button type="button" class="kb" id="kdown" aria-label="Przewiń w dół">${icon("down")}</button></div>`;
  if(d.say&&api.sayLong){const ss=String(d.say).split(/(?<=[.!?…])\s+/).filter(Boolean);if(KP.sents.join(" ")!==ss.join(" ")){KP.sents=ss;KP.i=0;KP.on=false}kPlayLbl()}
  o.onclick=e=>{const b=e.target.closest("button");if(!b)return;
    if(b.id==="kmore"){o.classList.toggle("more");return}
    if(/^kp[0bpf]$/.test(b.id)){kPlay(b.id);return}
    if(b.closest("#ktools")){kToolClick(b);return}
    if(b.id==="kzoom"){kZoom(1,0,0,true);return}
    if(b.id==="kadd2"){d.pages.push(newPage());K.pi=d.pages.length-1;kSize();saveDoc();return}
    if(b.closest("#kextra"))setTimeout(()=>o.classList.remove("more"),0);else if(b.id!=="kmore")o.classList.remove("more");
    if(b.id==="kup"||b.id==="kdown"){const pg=$("#kpage");pg.scrollBy({top:(b.id==="kup"?-1:1)*pg.clientHeight*.7,behavior:"smooth"});return}
    if(b.id==="kx"){api.back();return}
    if(b.id==="kprev"&&K.pi>0){K.pi--;kZoom(1,0,0);kSize();return}
    if(b.id==="knext"&&K.pi<d.pages.length-1){K.pi++;kZoom(1,0,0);kSize();return}
    if(b.id==="kadd"){d.pages.push(newPage());K.pi=d.pages.length-1;kSize();saveDoc();return}
    if(b.id==="kclr"){kSnap();const pg=d.pages[K.pi];pg.st=[];pg.sm=[];kDraw();kRes("");saveDoc();kToolsSync();return}
    if(b.id==="kimg"){kImage();return}
    if(b.id==="kfold"||b.id==="kunfold"){K.min=!K.min;store.set("hw:kmin",K.min);const f=$("#kfold");if(f){f.classList.toggle("on",K.min);f.setAttribute("aria-label",K.min?"Pokaż tekst newsa":"Schowaj tekst newsa")}kStrip();kSize();return}
    if(b.id==="kset"){const p=$("#ksetp");p.hidden=!p.hidden;kSize();return}
    if(b.closest("#kpaper")){d.paper=b.dataset.v;$$("#kpaper button").forEach(x=>x.setAttribute("aria-pressed",x===b));const pg=d.pages[K.pi];
      if(!pg.st.length&&!pg.bl.length)pg.paper=d.paper;else{toast("Nowy rodzaj kartki – na nowej stronie","info");d.pages.push(newPage());K.pi=d.pages.length-1}
      kSize();saveDoc();return}
    kStripClick(e,b)};
  const eb=$("#ker");let et=0;eb.onpointerdown=()=>{clearTimeout(et);et=setTimeout(()=>{erHeld=true;const m=erMode()==="stroke"?"part":"stroke";store.set("hw:erm",m);K.er=true;kToolsSync();buzz(12);toast(m==="stroke"?"Gumka: cała kreska":"Gumka: fragment pod gumką","info")},500)};
  eb.onpointerup=eb.onpointerleave=eb.onpointercancel=()=>clearTimeout(et);
  K.cv=$("#kcv");bindK(K.cv);kToolsSync();if(isElemDoc())eStrip();if(d.sents.length){kStrip();if(api.news&&api.news.load)api.news.load(()=>{if(K.on)kStrip()})}
  if(!kMount.rs){kMount.rs=true;addEventListener("resize",()=>{if(K.on)kSize()})}
  requestAnimationFrame(kSize)}
function kToolClick(b){const o=$("#kart");
  if(b.id==="ker"){if(erHeld){erHeld=false;return}K.er=!K.er;o.classList.remove("opts");kToolsSync();buzz(6);return}
  if(b.dataset.tool){const t=b.dataset.tool,was=kTool();K.er=false;K.tool=t;if(t==="pen"&&was==="pen")o.classList.toggle("opts");else o.classList.remove("opts");kToolsSync();buzz(6);return}
  if(b.dataset.pc){store.set("hw:pc",b.dataset.pc);K.er=false;K.tool="pen";kToolsSync();buzz(6);return}
  if(b.dataset.pw){store.set("hw:pw",+b.dataset.pw);K.er=false;K.tool="pen";kToolsSync();buzz(6);return}
  if(b.id==="kundo"){kUndo();kDraw();kRes("");saveDoc();kToolsSync();buzz(6);return}
  if(b.id==="kredo"){kRedo();kDraw();saveDoc();kToolsSync();buzz(6)}}
/* 8.58: odtwarzacz na kartce (od 8.61 czyta jednym ciągiem): start/pauza, od początku, zdanie wstecz/dalej; słuchasz, ile chcesz */
const KP={i:0,on:false,tok:0,sents:[]};
function kPlayLbl(){const p=$("#kpp"),n=$("#kpi");if(!p)return;p.innerHTML=icon(KP.on?"pause":"play");p.setAttribute("aria-label",KP.on?"Pauza":"Odsłuchaj");p.classList.toggle("on",KP.on);
  if(n)n.textContent=KP.sents.length?`${Math.min(KP.i+1,KP.sents.length)} / ${KP.sents.length}`:""}
function kPlayGo(){const tok=++KP.tok;KP.on=true;kPlayLbl();
  api.sayLong(KP.sents,KP.i,i=>{if(tok!==KP.tok)return;if(!$("#kply")){kPlayStop();return}KP.i=i;kPlayLbl()},()=>{if(tok!==KP.tok||!KP.on)return;KP.on=false;KP.i=0;kPlayLbl()})}
function kPlayStop(){KP.on=false;KP.tok++;if(api.stopSay)api.stopSay()}
function kPlay(id){const d=K.doc;if(!d||!d.say)return;const ss=String(d.say).split(/(?<=[.!?…])\s+/).filter(Boolean);if(KP.sents.join(" ")!==ss.join(" ")){kPlayStop();KP.sents=ss;KP.i=0}
  if(id==="kpp"){if(KP.on){kPlayStop();kPlayLbl()}else kPlayGo();return}
  const was=KP.on;kPlayStop();if(id==="kp0")KP.i=0;else if(id==="kpb")KP.i=Math.max(0,KP.i-1);else KP.i=Math.min(KP.sents.length-1,KP.i+1);
  if(buzz)buzz(6);if(was||id!=="kp0")kPlayGo();else kPlayLbl()}
function kUnmount(){if(KP.on)kPlayStop();const o=$("#kart");if(o){o.remove();document.body.classList.remove("locked");kFull(false)}K.on=false;K.ctx=null;if(K.doc)saveDoc(true)}
function kSize(cb){if(!K.on)return;const pg=$("#kpage");if(!pg)return;const r=pg.getBoundingClientRect(),full=S().hwKFull!==false;let aw=r.width-24;const ah=window.innerHeight-r.top-84;
  const fingersOff=(S().hwPen||"auto")==="pen"||((S().hwPen||"auto")==="auto"&&penSeen());
  /* tablet poziomo albo pisanie rysikiem na całym ekranie: strona na szerokość ekranu, przewijana palcem */
  const wide=aw>ah/1.4142*1.3||(full&&fingersOff);pg.classList.toggle("wide",wide);pg.classList.toggle("kfull",wide&&full);if(wide&&full)aw=r.width-8;
  const s=Math.floor(Math.max(260,wide?Math.min(aw,1400):Math.min(aw,ah/1.4142)));
  K.cv.style.touchAction=wide&&fingersOff?"pan-y":"none";const ks=$("#kscroll");if(ks)ks.hidden=!wide||fingersOff;K.s=s;const cv=K.cv;DPR=Math.min(2.5,window.devicePixelRatio||1);
  cv.width=s*DPR;cv.height=Math.round(1.4142*s)*DPR;cv.style.width=s+"px";cv.style.height=Math.round(1.4142*s)+"px";K.ctx=cv.getContext("2d");K.ctx.setTransform(DPR,0,0,DPR,0,0);CTX=K.ctx;
  const d=K.doc;if(isElemDoc()&&!K.checked)eStrip();$("#kpn").textContent=`${K.pi+1} / ${d.pages.length}`;$("#kprev").disabled=K.pi===0;$("#knext").disabled=K.pi>=d.pages.length-1;
  const go=()=>{if(d.sents.length&&!blockFor(d.si)){const f=ensureBlock();if(f&&f.pi!==K.pi){K.pi=f.pi;kSize(typeof cb==="function"?cb:null);return}}kDraw();if(typeof cb==="function")cb()};
  const f=`40px ${FONT[style()]}`;(document.fonts&&document.fonts.load?document.fonts.load(f,"абв"):Promise.resolve()).then(go,go)}
/* gumka – stuknięcie włącza/wyłącza, przytrzymanie zmienia tryb: cała kreska albo tylko fragment pod gumką */
let erHeld=false;
const erMode=()=>store.get("hw:erm","stroke")==="part"?"part":"stroke";
/* styl kreski (równoległa tablica sm): "k2" = kolor + grubość pióra, "h" = zakreślacz; brak = czarne pióro */
const smOf=(p,i)=>(p.sm&&p.sm[i])||"k2";
const isHl=(p,i)=>smOf(p,i)==="h";
const inkSt=p=>(p.st||[]).filter((s,i)=>!(p.sm&&p.sm[i]==="h"));
function kInk(ctx,p,sc,base){const hl=[],pen=[];(p.st||[]).forEach((s,i)=>(isHl(p,i)?hl:pen).push([s,smOf(p,i)]));
  ctx.save();ctx.globalCompositeOperation="multiply";hl.forEach(([s])=>stroke(ctx,s.map(([x,y])=>[x*sc,y*sc]),"rgba(255,206,0,.42)",base*6));ctx.restore();
  pen.forEach(([s,m])=>{const c=(PENC.find(x=>x[0]===m[0])||PENC[0])[1],w=(PENW.find(x=>x[0]===+m[1])||PENW[1])[1];stroke(ctx,s.map(([x,y])=>[x*sc,y*sc]),c,base*w)})}
function kSnap(){const p=K.doc.pages[K.pi];K.undo.push({pi:K.pi,st:p.st.slice(),sm:(p.sm||[]).slice()});K.redo=[]}
function kSwap(from,to){const pg=K.doc.pages[K.pi];for(let i=from.length-1;i>=0;i--){const u=from[i];if(u.pi!==K.pi)continue;from.splice(i,1);to.push({pi:K.pi,st:pg.st.slice(),sm:(pg.sm||[]).slice()});pg.st=u.st;pg.sm=u.sm;return true}return false}
function kUndo(){if(!kSwap(K.undo,K.redo)){const pg=K.doc.pages[K.pi];if(pg.st.length){K.redo.push({pi:K.pi,st:pg.st.slice(),sm:(pg.sm||[]).slice()});pg.st.pop();if(pg.sm)pg.sm.length=Math.min(pg.sm.length,pg.st.length)}}}
function kRedo(){kSwap(K.redo,K.undo)}
const segD=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=Math.max(0,Math.min(1,t));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
function erAt(a,b){const pg=K.doc.pages[K.pi],zk=(K.z&&K.z.k)||1,r=14/(K.s*zk),part=erMode()==="part",near=q=>segD(q,a,b)<r;let hit=false;const out=[],om=[];
  pg.st.forEach((s,i)=>{const m=smOf(pg,i);if(!s.some(near)&&!(s.length>1&&s.some((q,j)=>j&&segD(a,s[j-1],q)<r))){out.push(s);om.push(m);return}hit=true;if(!part)return;
    let run=[];s.forEach(q=>{if(near(q)){if(run.length>1){out.push(run);om.push(m)}run=[]}else run.push(q)});if(run.length>1){out.push(run);om.push(m)}});
  if(hit){pg.st=out;pg.sm=om;const u=K.undo[K.undo.length-1];if(u&&u.er){if(!u.hit){sfx&&sfx("swipe");buzz(5)}u.hit=1}}
  kDraw();const c=K.ctx;if(c){c.save();c.strokeStyle="rgba(28,26,23,.55)";c.lineWidth=1.2/zk;c.setLineDash([3/zk,3/zk]);c.beginPath();c.arc(b[0]*K.s,b[1]*K.s,14/zk,0,7);c.stroke();c.restore()}}
/* powiększenie: transformacja płótna (k = 1…4), przesunięcie w pikselach ekranu */
function kZoom(k,x,y,anim){const cv=K.cv;if(!cv)return;K.z={k,x,y};cv.style.transition=anim?"transform .25s cubic-bezier(.22,1,.36,1)":"";cv.style.transform=k===1&&!x&&!y?"":`translate(${x}px,${y}px) scale(${k})`;
  const z=$("#kzoom");if(z){z.hidden=k<=1.02;z.textContent=Math.round(k*100)+"%"}}
function bindK(cv){let cur=null,pid=null,erase=false,erLast=null,G=null,pan=null;const tp=new Map();
  const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.width]};
  const okType=e=>{if(e.pointerType==="pen"){store.set("hw:pen",true);return true}
    if(e.pointerType==="touch"){const m=S().hwPen||"auto";if(m==="pen")return false;if(m==="auto"&&penSeen())return false;if((e.width||0)>45||(e.height||0)>45)return false}return true};
  const cancelStroke=()=>{if(pid==null)return;if(cur){kUndo();K.redo.pop()}else if(erase){const u=K.undo[K.undo.length-1];if(u&&u.er&&u.hit){kUndo();K.redo.pop()}else if(u&&u.er)K.undo.pop()}pid=null;cur=null;erase=false;kDraw()};
  const gStart=()=>{const [a,b]=[...tp.values()],r=cv.getBoundingClientRect(),z=K.z;G={d0:Math.hypot(a.x-b.x,a.y-b.y)||1,m0:{x:(a.x+b.x)/2,y:(a.y+b.y)/2},z0:Object.assign({},z),bx:r.left-z.x,by:r.top-z.y}};
  cv.onpointerdown=e=>{if(e.pointerType==="touch"){tp.set(e.pointerId,{x:e.clientX,y:e.clientY});if(tp.size===2){if(pid!=null&&cur)cancelStroke();else if(pid!=null)cancelStroke();pan=null;gStart();e.preventDefault();return}}
    if(pid!=null||G)return;
    if(!okType(e)){if(e.pointerType==="touch"&&K.z.k>1.02){pan={id:e.pointerId,x:e.clientX,y:e.clientY,z:Object.assign({},K.z)};e.preventDefault()}return}
    e.preventDefault();pid=e.pointerId;if(e.pointerType==="pen"){PEN_DOWN=true;PEN_T=Date.now()}try{cv.setPointerCapture(pid)}catch(x){}if(K.checked){K.checked=false;kDraw()}$("#kart").classList.remove("opts");
    erase=!!K.er||e.button===5||(e.buttons&32)===32;
    if(erase){kSnap();K.undo[K.undo.length-1].er=1;erLast=pos(e);erAt(erLast,erLast);return}
    kSnap();const pg=K.doc.pages[K.pi];if(!pg.sm)pg.sm=pg.st.map(()=>"k2");cur=[pos(e)];pg.st.push(cur);pg.sm.push(kTool()==="hl"?"h":penC()+penW())};
  cv.onpointermove=e=>{if(tp.has(e.pointerId))tp.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(G&&tp.size>=2){e.preventDefault();const [a,b]=[...tp.values()],d=Math.hypot(a.x-b.x,a.y-b.y),m={x:(a.x+b.x)/2,y:(a.y+b.y)/2},k=Math.max(1,Math.min(4,G.z0.k*d/G.d0));
      const px=(G.m0.x-G.bx-G.z0.x)/G.z0.k,py=(G.m0.y-G.by-G.z0.y)/G.z0.k;kZoom(k,m.x-G.bx-px*k,m.y-G.by-py*k);return}
    if(pan&&e.pointerId===pan.id){e.preventDefault();kZoom(K.z.k,pan.z.x+e.clientX-pan.x,pan.z.y+e.clientY-pan.y);return}
    if(e.pointerId!==pid)return;
    if(erase){e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];evs.forEach(ev=>{const p=pos(ev);erAt(erLast,p);erLast=p});return}
    if(!cur)return;e.preventDefault();const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e],ctx=K.ctx,s=K.s,pg=K.doc.pages[K.pi],m=pg.sm[pg.sm.length-1],hl=m==="h",zk=K.z.k;
    evs.forEach(ev=>{const p=pos(ev),l=cur[cur.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])*s*zk<1.2)return;cur.push(p);
      if(hl)return;const c=(PENC.find(x=>x[0]===m[0])||PENC[0])[1],w=(PENW.find(x=>x[0]===+m[1])||PENW[1])[1];
      ctx.strokeStyle=c;ctx.lineWidth=LY.thick*w;ctx.lineCap="round";ctx.beginPath();ctx.moveTo(l[0]*s,l[1]*s);ctx.lineTo(p[0]*s,p[1]*s);ctx.stroke()});if(hl)kDraw()};
  const up=e=>{if(tp.delete(e.pointerId)&&G&&tp.size<2){G=null;if(K.z.k<1.05)kZoom(1,0,0,true)}if(pan&&e.pointerId===pan.id)pan=null;
    if(e.pointerType==="pen"){PEN_DOWN=false;PEN_T=Date.now()}if(e.pointerId!==pid)return;pid=null;cur=null;if(erase){erase=false;erLast=null;const u=K.undo[K.undo.length-1];if(u&&u.er&&!u.hit)K.undo.pop()}kDraw();saveDoc();kToolsSync()};
  cv.onpointerup=up;cv.onpointercancel=up;cv.oncontextmenu=e=>e.preventDefault()}
function kRes(h){const r=$("#hwres");if(r)r.innerHTML=h}
/* pasek z tekstem newsa: nowe słowa wyróżnione, z tłumaczeniem; stuknięte słowo → tłumaczenie i „Do fiszek” */
function newWords(sent){const N=api.news;if(!N)return [];const seen=new Set,out=[];
  const first=(sent.match(/[А-Яа-яЁё]+/)||[""])[0];
  (sent.match(/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g)||[]).forEach(w=>{const k=w.toLowerCase();if(seen.has(k)||k.length<4)return;seen.add(k);if(/^[А-ЯЁ]/.test(w)&&w!==first)return;
    if(!N.known(w)){let r=N.lookup(w);if(r){const pl=String(r.pl).replace(/\([^)]*\)/g,"").split(/[;]/).map(x=>x.trim()).filter(x=>x&&!/←|→|zob\.|forma/.test(x))[0];r=pl?{ru:r.ru,pl}:null}out.push({w,r})}});return out}
function kStrip(){if(isElemDoc())return eStrip();const el=$("#kstrip");if(!el)return;const d0=K.doc;el.classList.toggle("min",!!K.min);
  if(K.min){el.innerHTML=`<div class="kminrow"><button type="button" class="kmini" id="kunfold" lang="ru"><span class="ks">${d0.si+1}/${d0.sents.length}</span> ${esc(d0.sents[d0.si]||"")}</button>
      ${d0.mode!=="free"?`<button type="button" class="kb" id="kchk" aria-label="Sprawdź">${icon("check")}</button>`:""}<button type="button" class="kb" id="ksn" aria-label="Następne zdanie">${icon("right")}</button></div>
    <div class="hwres kres" id="hwres" aria-live="polite"></div>`;return}
  const d=K.doc,sent=d.sents[d.si]||"",nw=S().hwNewHi!==false?newWords(sent):[],nm=new Map(nw.map(x=>[x.w.toLowerCase(),x]));
  const body=esc(sent).replace(/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g,w=>{const x=nm.get(w.toLowerCase());
    return x?`<span class="kw new" data-w="${esc(w)}">${x.r?`<small>${esc(x.r.pl.split(/[;,]/)[0].slice(0,28))}</small>`:""}${esc(w)}</span>`:`<span class="kw" data-w="${esc(w)}">${esc(w)}</span>`});
  el.innerHTML=`<div class="khead"><span class="ks">${esc(d.src||"News")} · zdanie ${d.si+1} z ${d.sents.length}</span>
      <div class="seg" id="kmode">${NMODES.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${d.mode===v}">${l}</button>`).join("")}</div></div>
    <p class="ktext" lang="ru">${body}</p>
    <div class="kacts"><button type="button" class="btn small" id="ksp">${icon("left")}<span>Poprzednie</span></button>
      ${d.mode!=="free"?`<button type="button" class="btn small" id="kchk">${icon("check")}<span>${scoreMode()==="view"?"Porównaj":"Sprawdź"}</span></button>`:""}
      <button type="button" class="btn primary small" id="ksn"><span>Następne zdanie</span>${icon("right")}</button></div>
    <div class="hwres kres" id="hwres" aria-live="polite"></div>`;
  $("#ksp").disabled=d.si===0}
function kStripClick(e,b){const d=K.doc;
  if(isElemDoc()){if(b.closest("#kmode")){d.mode=b.dataset.v;kRes("");eStrip();kDraw();saveDoc();return}
    if(b.id==="ken"){const cur=d.pages[K.pi].elem,i=ELEMS.findIndex(x=>x.id===cur),n=ELEMS[(i+1)%ELEMS.length];const pg=newPage();pg.elem=n.id;d.pages.push(pg);K.pi=d.pages.length-1;d.t=n.t;$(".kbar .kt").textContent=n.t;kRes("");eStrip();kSize();saveDoc();return}
    if(b.id==="kchk"){const p=d.pages[K.pi];if(!p.elem)return;const g=kLY(p),sc=K.s;LY.zones=eZones(p,g);P.strokes=inkSt(p).map(st=>st.map(([x,y])=>[x*sc,y*sc]));P.item=null;P.mode="copy";check(false);K.checked=true;return}
    return}
  if(b.closest("#kmode")){d.mode=b.dataset.v;const f=blockFor(d.si);if(f)f.b.mode=d.mode;kRes("");kStrip();kDraw();saveDoc();return}
  if(b.id==="ksp"&&d.si>0){d.si--;goBlock();return}
  if(b.id==="ksn"){if(S().hwQuiz!==false&&!K.quizDone){const q=newWords(d.sents[d.si]).filter(x=>x.r);if(q.length){quiz(q.slice(0,3));return}}K.quizDone=false;
    if(d.si<d.sents.length-1){d.si++;goBlock()}else{const z=nextSentence();if(z){d.sents.push(z[0]);if(d.si===d.sents.length-2&&!d.more){d.more=1;toast(d.src&&/News|Słuchanie|Moje/.test(d.src)?"Koniec newsa – dalej kolejne zdania":"Kolejne zdanie","info")}d.si++;goBlock();return}}if(0)toast("To było ostatnie zdanie tego newsa","info");return}
  if(b.id==="kchk"){kCheck();return}
  if(b.id==="kqadd"){api.news.add((K.qwords||[]).map(x=>({ru:x.r.ru,pl:x.r.pl,s:d.sents[d.si],t:d.src})));toast("Dodano do fiszek – są w „Moich plikach”");b.disabled=true;return}
  if(b.id==="kqnext"){K.quizDone=true;kStrip();$("#ksn").click();return}
  if(b.dataset.qa!=null){const q=K.quiz[+b.dataset.qi],ok=b.dataset.qa===q.ok;b.classList.add(ok?"okp":"badp");
    b.parentNode.querySelectorAll("button").forEach(x=>{x.disabled=true;if(x.dataset.qa===q.ok)x.classList.add("okp")});buzz(ok?10:20);
    K.qleft--;if(!K.qleft)$("#kqend").hidden=false;return}}
function kWordTap(e){const w=e.target.closest(".kw");if(!w||S().hwTapWord===false||!api.news)return false;api.news.pop(w.dataset.w,K.doc.sents[K.doc.si],{src:K.doc.src});return true}
document.addEventListener("click",e=>{if(K.on&&e.target.closest("#kstrip .kw"))kWordTap(e)});
function goBlock(){const f=blockFor(K.doc.si);if(f)K.pi=f.pi;else K.pi=K.doc.pages.length-1;kRes("");kStrip();kSize();saveDoc()}
function quiz(words){if(K.min){K.min=false;const f=$("#kfold");if(f)f.classList.remove("on")}const el=$("#kstrip");el.classList.remove("min");const pool=api.news.distract(30);K.quiz=words.map(x=>{const ok=x.r.pl.split(/[;]/)[0].slice(0,40);
    const opts=shuf([ok,...shuf(pool.filter(p=>p!==ok)).slice(0,3)]);return {w:x.w,ok,opts}});K.qleft=K.quiz.length;K.qwords=words;
  el.innerHTML=`<div class="khead"><span class="ks">Szybki test – nowe słowa z tego zdania</span></div>
    ${K.quiz.map((q,i)=>`<div class="kq"><b lang="ru">${esc(q.w)}</b><div class="kqo">${q.opts.map(o=>`<button type="button" class="btn small" data-qi="${i}" data-qa="${esc(o)}">${esc(o)}</button>`).join("")}</div></div>`).join("")}
    <div class="kacts" id="kqend" hidden><button type="button" class="btn small" id="kqadd">${icon("plus")}<span>Dodaj te słowa do fiszek</span></button><button type="button" class="btn primary small" id="kqnext"><span>Dalej</span>${icon("right")}</button></div>`;
  kSize()}
function kCheck(){const d=K.doc,f=blockFor(d.si);if(!f)return;
  const run=()=>{const g=kLY(d.pages[f.pi]),sc=K.s;LY.zones=kZones(f.b,g);P.strokes=inkSt(d.pages[K.pi]).map(st=>st.map(([x,y])=>[x*sc,y*sc]));P.item=null;P.mode=f.b.mode;check(false);K.checked=true};
  if(f.pi!==K.pi){K.pi=f.pi;kSize(run)}else run()}
function kImage(){const d=K.doc,p=d.pages[K.pi],W=1240,c=document.createElement("canvas");c.width=W;c.height=Math.round(W*1.4142);const x=c.getContext("2d");
  const keep=K.s;K.s=W;const g=kLY(p);kPaper(x,g,W,true);p.bl.forEach(b=>{if(b.mode==="trace")kZones(b,g).forEach(z=>drawTpl(x,z.tpl,"rgba(20,26,38,.13)"))});
  kInk(x,p,W,Math.max(2,g.H*W*.1));K.s=keep;kLY(p);
  const name=`Slovo-kartka-${new Date().toISOString().slice(0,10)}-${K.pi+1}.png`,url=c.toDataURL("image/png");
  try{if(window.AndroidApp&&AndroidApp.saveImage){if(AndroidApp.saveImage(url.split(",")[1],name))toast("Zapisano w galerii (Obrazy › Slovo)");else toast("Nie udało się zapisać obrazka","alert");return}}catch(e){}
  c.toBlob(bl=>{try{const f=new File([bl],name,{type:"image/png"});if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f],title:name}).catch(()=>{});return}}catch(e){}
    const a=document.createElement("a");a.href=URL.createObjectURL(bl);a.download=name;document.body.appendChild(a);a.click();a.remove();toast("Zapisano obrazek")},"image/png")}
function kartka(){if(!K.doc)K.doc=newDoc(null);if(!K.on)kMount()}
function startKartka(src,mode,opt){K.doc=newDoc(src);if(mode)K.doc.mode=mode;if(opt){if(opt.t)K.doc.t=opt.t;if(opt.say)K.doc.say=opt.say;if(opt.src)K.doc.src=opt.src;
    if(opt.sl){K.doc.sl=opt.sl;if(Array.isArray(opt.ink)&&opt.ink.length)K.doc.pages=opt.ink.map(p=>({st:p.st.map(x=>x.slice()),sm:Array.isArray(p.sm)?p.sm.slice():undefined,bl:[],next:0,paper:p.paper||K.doc.paper}))}}K.pi=0;K.quizDone=false;K.undo=[];K.redo=[]}
/* 8.55: tusz kartki do rozpoznawania pisma – obrazy stron (przycięte do zapisanego miejsca) i linie kresek */
const inkBox=st=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;st.forEach(s=>s.forEach(([x,y])=>{if(x<a)a=x;if(y<b)b=y;if(x>c)c=x;if(y>d)d=y}));return {x0:a,y0:b,x1:c,y1:d}};
function inkImages(pages,w){return (pages||[]).map(p=>({st:inkSt(p)})).filter(p=>p.st.length).map(p=>{const B=inkBox(p.st),m=.03,x0=Math.max(0,B.x0-m),y0=Math.max(0,B.y0-m),x1=Math.min(1,B.x1+m),y1=Math.min(1.4142,B.y1+m),
    W=w||1200,sc=W/(x1-x0),c=document.createElement("canvas");c.width=W;c.height=Math.max(60,Math.round((y1-y0)*sc));const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);
    p.st.forEach(st=>stroke(x,st.map(([a,b])=>[(a-x0)*sc,(b-y0)*sc]),"#14306e",Math.max(2,W/420)));return c.toDataURL("image/jpeg",.86)})}
function inkLines(pages){const out=[];(pages||[]).forEach(p0=>{const p=Object.assign({},p0,{st:inkSt(p0)});if(!p.st.length)return;const g=kGeo(p),per=g.lines.map(()=>[]);
    p.st.forEach(st=>{const ys=st.map(q=>q[1]).sort((a,b)=>a-b),my=ys[ys.length>>1];let bi=0,bd=1e9;g.lines.forEach((b,i)=>{const dd=Math.abs(b-g.H/2-my);if(dd<bd){bd=dd;bi=i}});per[bi].push(st)});
    per.forEach(L=>{if(!L.length)return;const B=inkBox(L),sc=1000;out.push({w:Math.round((B.x1-B.x0)*sc)+20,h:Math.round((B.y1-B.y0)*sc)+20,ink:L.map(st=>[st.map(q=>Math.round((q[0]-B.x0)*sc)+10),st.map(q=>Math.round((q[1]-B.y0)*sc)+10)])})})});
  return out}
function openNote(id){const n=notes().find(x=>x.id===id);if(!n)return false;K.doc=JSON.parse(JSON.stringify(n));K.pi=0;return true}
function delNote(id){store.set("hw:notes",notes().filter(n=>n.id!==id))}

/* ---------- animacja kolejności ---------- */
function stopAnim(){if(P.anim){cancelAnimationFrame(P.anim);P.anim=null}const a=$("#hwa");if(a){const c=a.getContext("2d");c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,a.width,a.height)}}
function animate(){if(!LY)return;stopAnim();const z=LY.zones.find(z=>z.ghost)||LY.zones[0];if(!z)return;
  let paths=z.tpl.elem?elemPaths(z.tpl):skeletonPaths(z.tpl);if(!paths.length)return;
  const segs=[];paths.forEach((p,pi)=>{for(let i=1;i<p.length;i++)segs.push({a:p[i-1],b:p[i],l:Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]),jump:false});if(pi<paths.length-1){const l=p[p.length-1],n=paths[pi+1][0];segs.push({a:l,b:n,l:Math.hypot(n[0]-l[0],n[1]-l[1])*.3,jump:true})}});
  const tot=segs.reduce((s,x)=>s+x.l,0),dur=Math.min(9000,Math.max(2200,tot/LY.H*420));
  const a=$("#hwa"),c=a.getContext("2d");c.setTransform(DPR,0,0,DPR,0,0);const acc=col("--accent");let t0=null,si=0,pos=0;
  if(!z.ghost){/* wzór niewidoczny w tym trybie – pokaż go blado na czas animacji */c.globalAlpha=.25;drawTpl(c,z.tpl,acc);c.globalAlpha=1}
  const step=ts=>{if(t0==null)t0=ts;const target=Math.min(1,(ts-t0)/dur)*tot;
    c.strokeStyle=acc;c.lineWidth=LY.thick*1.05;c.lineCap="round";
    while(si<segs.length&&pos+segs[si].l<=target){const s=segs[si];if(!s.jump){c.beginPath();c.moveTo(s.a[0],s.a[1]);c.lineTo(s.b[0],s.b[1]);c.stroke()}pos+=s.l;si++}
    if(si<segs.length){P.anim=requestAnimationFrame(step)}else{P.anim=null;setTimeout(()=>{if(!P.anim)stopAnim()},1800)}};
  P.anim=requestAnimationFrame(step)}
/* Kolejność kreśleń: dla każdej litery punkty kontrolne (x,y w skali 0–10 obrysu litery, „|” = oderwanie pióra).
   Ścieżka biegnie po szkielecie wzoru (Zhang–Suen) najkrótszą drogą między kolejnymi punktami, więc kształt jest dokładnie kształtem kroju. */
const WP={school:{
а:"8,.5 3,1 .5,6 2.5,10 5.5,7|9,2.5 8,8 9,10 10,7.8",б:"9.5,.2 4,.5 6.2,5 5.5,9 2.5,10 .3,8 2.5,5.2",в:"0,6.2 4,5.3 9.5,1.5 7,0 4,3 2.5,8 3.5,10 6.5,9.3 7,7 4.5,6.3",
г:"1.5,2.5 6,0 9.5,1 4,6 .5,10 3,9.3 6,7.5",д:"7,.8 3,.5 .5,3.5 3,4.5 6,2.5 8.7,1 7,6 5,9 1,10 .3,8.5 5,5.5 10,4.6",е:"2.5,6.7 8,4.5 9.6,1.3 6.5,0 2,2.5 .3,7 3,10 8,7.5",
ж:"2.2,.3 4.5,5.5 0,10|6.3,.2 4.8,10|10,1 5.5,5.7 9.5,9.5",з:"2,2 5,.3 9.5,1 7,4 4,5 8,6.5 6,10 0,9",и:"3.5,.3 .5,8 2.5,10 6,6 9.5,.2 7,8 8,10 10,7",
й:"3.5,3 .5,8.5 2.5,10 6,7 9.5,2.7 7,8.5 8,10 10,7.5|3.5,1 5.5,2 8,.3",к:"3,0 .3,10|8,.5 3.5,5.5 6.5,9 8,10 10,7.8",л:"0,7.8 2,9.5 5,7 8,.5 9,.3 7,8 8,10 10,7.5",
м:"0,7.8 1.5,9.5 4,6 6.2,.2 4.2,9 5.5,10 8,6 9.8,.2 8,8.5 9,10 10,7.8",н:"4.5,.2 1.5,10|0,6.3 6.5,5.2|9.5,.2 6.5,9",о:"6,.3 3,1.5 .3,6 2.5,10 6.5,8.5 8.5,3.5 7,2",
п:"3.5,.2 .5,10 2,5 5.5,.5 7.5,2 6.5,8 8,10 10,7.5",р:"4.2,.3 2.5,5 .5,10 2.5,5 3.5,2.5 7,.3 10,2 7.5,5 4.5,5.3",с:"9.5,.3 5,.5 .3,6 3,10 7.5,7.5",
т:"2.5,.5 .5,10 1.8,5.5 4,.3 5.7,1.5 3.8,10 4.8,6 7.5,.3 9.2,2 7.5,8 8.8,10 10,7.5",у:"2,.3 .5,4 2,5.5 5,4.5 8.8,.3 6,6.5 4,9.5 1,10 .3,8 5,6.5 10,4.6",
ф:"5.5,2.5 1,4.5 .5,7 4,8|7,.2 5,10|8.5,3.5 9.8,5 8.5,7 5.5,7.8",х:"3.5,.3 5.5,5.5 8.2,10|0,9.8 4.5,5.5 10,.5",ц:"3.5,.3 .5,8 2.5,10 6,5.8 8.5,.3 6.5,8 8,9 9.8,5.5 8.3,10",
ч:"1,.5 .5,3 2,5 6,4 9.5,.3 6.5,8 8,10 10,7.8",ш:"2.7,.3 .5,8.5 2,10 4.5,7 6.3,.3 4.3,8.5 5.5,10 8,7 10,.3 7.8,8.5 9,10 10,7.8",
щ:"2.5,.3 .3,8.5 1.8,10 4,7 6,.3 3.9,8.5 5.2,10 7.3,7 9,.3 7,7.5 8,8.5 10,6 8.6,10",ъ:"0,1.5 2.5,0 4.5,.3 2.5,9 4.5,10 8,8.5 9.5,5.5 6,5 4,6.5",
ы:"3,.3 .3,8 2,10 6,7 6,5 2,5.5|10,.3 7.5,10",ь:"3.5,.3 .5,8.5 2,10 7,8 9.5,5.5 6,5 3,6.5",э:"0,2.8 4,.2 8,.5 9.5,4 7.5,8 0,10|1.5,5.3 9.5,5",
ю:"4.5,.2 1.5,10|0,6.3 4,5.5 6,2 8,.3 5.5,3 4.8,7 7,10 9.8,5 9.3,2.5",я:"7,.5 3,.3 .5,2.5 3,5.3 6.5,5.5 3,9.5 .3,8.5|10,.3 7.5,10",
А:"4,6 1.5,7.3 .2,9.2 2,10 4.5,7.5 7.5,2 10,.3 8.5,4 8,9|4.5,5.6 10,5.3",Б:"3.5,2.8 1,3.8 0,2 2,.3 6,.8 10,.2|5.5,.8 3.5,6 1.5,9.5 .5,9.8 1,8 4,4.5 7.5,3.5 9.5,5 9,8 6,9.6 2.5,9.5",
В:"4.5,.8 2,5 .5,7.5 1,8 2.5,5.5 5,2 8.5,.2 9.5,1.5 5,4.3 8.5,5.5 9.5,6.5 5,7.5 .5,9 2.5,10 7,9 10,6",Г:"3,3.3 .5,2.5 2,.5 6,.5 10,.2|7,.6 4,7 2,10 .3,9.5",
Д:"5,2.5 2.5,10 6,10 9.5,7.5 9.5,3 5,0 1,.5 0,2.5 3,4.7 6.5,4.8",Е:"4.5,3 8,2.5 10,.8 7,0 3.5,2 4.2,4 5.5,4.5 1,6.5 .3,8.5 3,10 7,9.5 9,7 6,6.3 2,9 .3,10",
Ж:"0,4 1.5,.8 4,1.5 3.5,6 1.5,8 0,9.5 1,10 3.5,8|6,0 4.2,10|7.2,3.8 9.5,2 10,.8 8,.5 5.8,4 6.5,8.5 9.5,7",З:"2.5,2 7.5,0 9.5,1 7,4 4.5,5 8.5,6 9.5,7.5 6,9.2 1,10 0,8.5 3,7 10,7",
И:"6,0 2,4 .3,8 2,9.8 4.5,8.5 6.5,6.5 9,3 9.8,1 9,0 7.5,1.5 6,5 5.8,8 7,10 8.5,9 9,8.5",Й:"5.5,1.5 2,5 .3,8.5 2,9.8 4.5,8.7 6.5,7 9,4 9.8,2.3 9,1.5 7.5,2.8 6,6 5.8,8.3 7,10 8.5,9.2 9,8.7|7,.2 8.5,1 10,.2",
К:"3,5 1.5,3.3 4,1 7,.2 5.5,3.5 3.5,8 1.5,9 0,8.2 1.8,5.5|10,.5 6,4.6 7.5,8 8,10",Л:"0,9 3,6.5 5,3 6.5,.5 7.5,.3 7.8,4 7.5,8 8.5,9.8 10,10",
М:"0,9 2,7 4,3.5 5.5,.5 6,1 5.5,5 5.3,8.5 6,8.5 8.5,3 9,.5 9.5,.5 9,4 9,8.5 10,10",Н:"3.5,4.6 2.3,3 4,1 8,.2 6,4 4,8 1.5,10 0,8.8 3,6.5 9.5,5|10,0 7.6,8",
О:"6,0 3,2 .5,6 2,10 5,8.5 8,4 6.5,1.5 4,1.5 3,3 5,4 8,3.5 10,2.5",П:"3,3.5 1,3.5 0,2 2,.5 6,.8 10,.2|5.5,.8 3.5,5.5 1.5,9.5 0,10|8,.8 6.3,6 6.2,9 7.8,10",
Р:"5.3,.2 3,6.5 .5,10 3,6.5 4.5,3.5 6,1 9,.3 10,2 8.5,5.5 5.5,7.5 2.2,6.5",С:"0,2.8 2.5,4 6,1.5 9,.2 10,1.5 7,4 3,4.5 .5,7 3,10 7,9.3 8,6.5",
Т:"2.8,4 .5,3.5 0,2 2,.8 6,.8 10,.2|5.5,1 3.5,6 2,9 .3,10|7.7,1 5.5,7 4,10|9.5,1 7.5,6.5 7.8,9.5 9,10",У:"6,0 4,2.5 2.3,6 3.5,7 6,5.5 8,3 9.5,1 9,.5 7.5,4.5 6,8.5 3.5,10 .5,9.5 1,8 5,6.8 8.5,7",
Ф:"4.5,5.3 2,5 .3,4 2,2 6,1.3 9,1.5 10,3 9,6 6,8.2 3.5,8.5 2.5,6.5 4,3|7.3,.2 5,7 4.8,10",Х:"3,.3 4.5,5 7,10|10,0 6,4.5 0,9.5",
Ц:"6,0 2,4 .3,8 2,8.7 4.5,7.8 7,5.5 9,2.5 9.8,.8 8.5,.3 6.5,4 6,7.5 7,8.7 8.5,7.8 10,6.8 9.5,8.5 8.3,10",Ч:"2.3,.2 .5,2.5 .5,4.5 2,5 4,4.5 7,2 9.5,.2 9,1.5 6.5,4.5 4.5,7 4.5,9.5 5.5,10 7,8.8",
Ш:"4.5,.2 1.5,4 .3,8 2,9.8 5,8 7.3,3 7.2,.8 6.3,1.5 5.5,5.5 6.3,9 7.5,9.8 9,7.5 10,1.5 9.3,4.5 9.2,9 10,9.5",Щ:"4,.2 1.5,4 .3,7.5 1.8,8.7 4,7.5 6.3,3 6.2,.8 5.5,1.5 4.8,5 5.5,8 6.8,8.8 8,7 9,1.3 8.5,4 8.3,7.8 9,8.5 10,6.5 9.8,8.5 9.3,10",
Ъ:"1,3.5 .2,2 1.5,.6 5,.2 6,.2 4.3,4 3.8,7.5 3,10|4,8 6,5.5 9,5 10,6.5 8.5,8.6 5,9.2 4,8.6",Ы:"0,4.5 2,2.5 3,.3 3.2,.5 2,4 2,7.5 1.5,9.5 1,10|2,8 4,6 7,5 7.5,6.5 5,8.8 2.2,9|8.5,.3 8,5 8,9 9.5,9.8",
Ь:"0,4.5 2.5,2.5 4,.3 4.2,.5 2.8,4 2.8,7.5 2,9.5 1.5,10|2.8,8 5,6 9,5 10,6.5 8,8.8 4,9.2 3,8.6",Э:"3.5,1.3 5,.2 7.5,.8 8.2,4 6,7.5 3,9.8 .5,9.3 .8,6.5|4.5,3.8 7,3.6 10,2.5",
Ю:"3.2,3.8 2.4,2.5 4,1 7,.2 6,3 3.5,8 1.2,10 0,8.8 2,7 5,5.6 7.5,5.2|9.5,.2 7,1.5 5,6 6.5,10 9,8 10,3.5 9.5,1 7.3,2.5",Я:"8.5,.3 5.5,.5 3.3,2.5 3.8,4.5 6,5 4,7.5 1.5,9.5 0,10|9.8,.8 7.5,4 6.5,7.5 7,9.8 8,9.3"},adult:{
а:"9,1 5,0 1,6 .5,9.5 2,10 5,7 9.5,1.5 8,6 8.5,9.5 9,10",б:"4.5,6.5 3,5 .7,7 .5,9.5 2.5,10 4.5,8.5 5,6 4,4 2.5,2 3.5,.5 6,.5 8,.8 10,.2",
в:"1,7 3,6.5 6.5,3 8,.5 7,0 5,1.5 3,6 2.5,9.5 4,10 6.5,8.5 8,6 6,5.5 3.5,6.5",г:"1.2,2.5 4,.3 8,.5 6,3 3,6 .5,9.5 2,10 6,7.5",
д:"9,.3 6,0 3,2 2,5 3.5,5.5 6,3.5 9.5,.5 8.5,4 6,9 3,10 .3,9 4,6 10,4.3",е:"1.5,6 6,4 9.5,1.5 6,0 2,3 .5,7 2,10 9,8",
ж:"2,1.3 3.5,0 4.8,2 6,4.5|0,8 1.5,10 3.5,8.5 6,4.5|6.5,3 5.2,10|10,2 9,.3 7,1.5 6,4.5 7,9 8.5,10 10,8.3",з:"1.5,1 5,0 7.5,.8 7,3 4,4 2,4 6,3.5 7.3,5 6.5,8.5 4,10 1.5,9.8 .5,8 4,6.5 10,4.5",
и:"3,.3 .5,8 2,10 5,7.5 9,.2 8,4 7.5,9.5 8,10",й:"3,4.2 .5,8.2 1,9.7 2.5,10 5,8.8 8,4.2 7,8 6.5,9.6 7,10|3.2,.5 4,2 6.5,1.8 10,.3",
к:"2.5,.3 .3,10|9.5,1.5 8,.2 5,2 2,4.5 5,7 7,9.8 9,10 10,8.5",л:"0,8 1,10 3.5,9.5 6,6 9,.3 8,5 7.5,9 8.5,10 10,9",м:"0,10 2,5 4,.5 5,6 7.5,3 10,.5 9,5 7.5,10",
н:"2,.3 .3,10|1,5.5 5,5.8 8,4.5|9.5,0 8,8 8.5,10",о:"8,.6 5,0 2,3 .3,7.5 2.5,10 6,8 9,3 8.5,.3",п:"2.5,.5 .5,10 1.5,4 4,1 7,0 8.5,1.5 8,6 7,9.8",
р:"5,.3 3,4.5 .3,10 3,4.5 4.5,1.5 7,.2 9.3,1 8.5,4 6,5.7 3.5,5",с:"9.5,1.2 8.5,.3 6,0 2.5,2.5 .5,6.5 1.5,9.8 4,10 8.5,7.5",т:"0,.8 4,.2 8,.2 10,.5|5.5,1.8 4.5,4 3,10",
у:"4,.3 2,3 2.5,5.5 4,5.8 6.5,4 9.5,0 8,5 6.5,9 4.5,10 .5,9.8 1,8 5,6 10,4.3",ф:"5,3.8 3,3 .5,4 .2,6 2,7 4,6.3 5,4.5|7,0 4.5,6 2.5,10|5,5 7,3.2 9.5,3.5 9.5,6 7.5,7 5.5,6.5",
х:"2.5,.3 5,4.5 8,9.8|10,.5 6,4 .3,9.8",ц:"3,.2 .5,6 1.5,8 3,7.5 9,.3 7.5,5 7,7 8.5,7.5 10,5 9,8.5 6,10 3,9.5 2.5,8.3",ч:".7,3.5 1,1 3,.3 4,2 6,1.5 9.5,.2 7,3 5,7 5,9.5 6,10 8,7.5",
ш:"1.5,.3 .3,9 1.5,10 3.5,7.5 5.5,.3 4.5,7 5,9.8 6.5,9 9,4 10,.3 8.5,6 8.3,9.6 9,10 10,9",щ:"2,.3 .3,6.5 1,7.8 2.5,7 5.5,.3 4.5,5.5 5,7.5 6.5,7 9,2 10,.3 8.5,4.5 7.5,6.5 9,7 10,8 9,9.5 5,9.7 4.5,9.3",
ъ:"0,3.5 1.5,1.5 3,1.5 6,.2 5,3 3.5,7 4.5,10 7.5,9.5 10,6.5 8.5,4.5 5.5,5 4,6.5",ы:"2.5,.3 .5,5 .5,9 2,10 4,9 5,6.5 3,4.5 1.5,4.8|9.5,.2 8,5 7.5,9 8.5,10 10,8.8",
ь:"2.5,.3 .5,6 .7,9 2.5,10 5,9 6.5,6.5 5.5,5 3.5,5.2 2.5,6",э:"1.5,1.5 4,.2 7,.3 9,2.5 9.5,6 7,9.5 4,10 1,9.5 .3,7.5|1.5,6 5,5.5 9.5,5",
ю:"2,.3 .2,10|1,5 4,5.2 6,5|8.5,.3 6,1.5 5,5 5.5,9 7.5,10 9.5,7.5 9.8,3 9,.5",я:"9,1 7,.2 4.5,1.5 4,4 5.5,5.5 7.5,4.8 5,6.5 2.5,9.2 .5,10 0,9.3|9.5,.8 8,5.5 6.5,10",
А:"0,10 3,8.5 6,4.5 9.5,.2 9,4 9,8 9.5,10|2,7 6,7 10,7.2",Б:"4.5,0 3.5,5 2.5,10|3.5,.4 7,.3 10,.4|3.5,5 8,5.3 10,7 8,9.5 4,10 1,9 .3,8",
В:"6,.2 4.5,5 3,10|4.5,.8 6.5,.2 9,1 10,3 8,4.8 3.5,5 8,5.3 10,7.5 8,9.5 4,9.8 0,9.2",Г:"4,.2 2.5,5 .5,10|1,.5 5,.5 10,.4",
Д:"4.5,0 3,5 1.5,9.5 .5,10 .2,8.5 2,7.8 4,8.8 6,10 8.5,9 10,5 8,1.5 4,.3 .3,3",Е:"9.5,1.8 7.5,0 4.5,.5 3,2.5 4,4.5 7,4.8 5.5,4.3 3,5 .5,8 2.5,10 6,9.8 8,8 8.2,7.3",
Ж:"3,.3 5,4 5.8,5.8|0,9.5 2,10 4,8.5 6,5.5|7,.2 5.8,6 5,10|10,.3 6.5,4.5 6,5.8 7,8.5 9,10 10,9.5",З:"3.5,.8 6,0 8.5,.5 9.5,2 8,4 3.5,4.5 6,4.3 9,5.5 9.5,8 7,10 3,10 .3,6.5",
И:"3.5,.3 2,5 .3,10 4,6 8,2 10,.2 9,2 7.5,6 7.5,9.8 8.5,9.5 10,8",Й:"3,1.5 2,6 .3,10 4,6.5 8,2.7 10,1.5 9,3.5 7.5,6.5 7.5,9.8 8.5,9.5 10,8.5|4,0 5,.7 8,0",
К:"3.5,.3 2,5 .3,10|10,.3 6,4.5 3.5,5.5 4.5,8 7,10 8.5,9.8 9.5,9",Л:"0,10 1,9.8 3,7 6,3 9.5,.2 9,4 9,8 9.3,10",М:"0,10 1.5,5 3,.3 4,5 5,8.5 7.5,4.5 10,.3 9.5,5 9,10",
Н:"4,.3 2.5,6 1.5,10|8,.3 6.5,6 6,10|0,7 2,5.5 5.5,4.5 10,4.3",О:"8.5,1.2 6.5,.8 3.5,2 .5,7 1.5,10 4,10 7,7 9,4 9,1 7,.2",П:"2,.3 1,5 .2,10|.3,.2 5,.3 10,.3|9,.4 7.5,5 6,10",
Р:"4.5,0 2.5,5 .5,10|2,1.2 4,.2 7,.3 9.5,2 9,4.5 6,6 3,5.8 .3,5.3",С:"10,2 9,.5 7,0 4,1.5 1.5,5 .5,8 2,9.8 4,10 8,8.3",Т:"0,.7 5,.5 10,.4|5,0 3.5,5 1.5,10",
У:"5,.2 3.5,3 3.5,6 5,6.5 8,4.5 9.5,1 9.8,.2 9,1 8,4 7.5,7 5.5,9.5 3,10 .5,7.5",Ф:"7,0 5,6 3.5,10|5.5,2 3,2.6 .5,5 1,6.8 3.5,7.2 7,6.3 9.5,4 10,2.5 8.5,2 5.5,2",
Х:"3.5,.3 5,4.5 7.5,10|10,.3 5,4.5 0,9.8",Ц:"3.5,.2 1.5,4 1.5,6.5 2.5,7 5,5 8,.3 6.5,5 6,7 7,6.3 8.5,6.8 9,8.5 7.5,10|0,10 2,9 4,8.6",
Ч:"2.5,.3 .5,4 .5,6 1.5,6.8 4,6 6,3.5|8.5,.2 7,5 5.5,10",Ш:"2,.2 .5,5 .7,9 1.5,10 3,9.5 5.5,5 6.2,.2 5,4 4.6,8 5.5,10 7,9.5 9,6 10,.2 8.5,5 7.8,10",
Щ:"2,.2 .5,5.5 1,7 2,7 4,4 5.5,.2 4.5,4 4.5,6 5.5,7 7,6 9.5,.3 8,5 7,7 8,7 9,8 8.5,9.5 6,10 3,9.5 3,9",
Ъ:"1,3.5 .3,1.5 1.5,1.5 4,2 7,1.8 8.5,1.5 9.5,.8 7.5,.3 6,1 4,3 3,6 2.5,9 4,10 6,9 8.5,7 8,5.5 6,5.5 3,6.5",Ы:"2.5,.2 1,5 .3,9 1.5,10 4,9 5,6.5 4.5,5 3,4.8 6,5 8,4 9.5,1.5 9.8,0 9,1 8,5 7.5,8.5 8,10 9,9.5 10,8.8",
Ь:"5.5,.2 3,5 1,8.5 1.5,10 4,9.7 7,8 9,6.5 7.5,5 4.5,5.5 .3,6.2",Э:"3,1.2 5.5,.2 8,.2 9.5,2 9.5,5 8,7.5 6,9.5 3,10 .3,8.5|1.5,5 4,4.8 6,5.5 9,5.3",
Ю:"2.5,.3 1.5,5 .3,10|1.5,5 3.5,4.8 5,4.6|9,.2 6.5,1.5 4.5,5 4,8.5 5.5,10 8,8.5 9.5,4.5 9.5,1 8.5,.5",Я:"9.5,1.2 8,.2 6,.3 4,1.5 4.5,4.5 6,5 8,4.5|7.5,4.5 4.5,6 2,8.5 0,10|9,.5 7.5,6 7,8.5"}};
const WP_ALIAS={ё:"е",Ё:"Е"};
const wpOf=ch=>{const t=(WP[style()]||{})[WP_ALIAS[ch]||ch];return t?t.split("|").map(s=>s.trim().split(/\s+/).map(p=>p.split(",").map(Number))):null};
function skeletonPaths(tpl){const K=2,H=LY.H,pad=Math.ceil(H*.4),c=document.createElement("canvas");
  const mc=document.createElement("canvas").getContext("2d");mc.font=fontStr(H);const tw=mc.measureText(tpl.text).width;
  const x0=tpl.x-pad,y0=tpl.b-H*(LY.cr/LY.xr)-pad,W=Math.ceil((tw+2*pad)*K),Hh=Math.ceil((H*(LY.cr/LY.xr+LY.dr/LY.xr)+2*pad)*K);
  c.width=W;c.height=Hh;const x=c.getContext("2d");x.scale(K,K);x.translate(-x0,-y0);drawTpl(x,tpl,"#000");
  const d=x.getImageData(0,0,W,Hh).data,m=new Uint8Array(W*Hh);for(let i=0;i<m.length;i++)m[i]=d[i*4+3]>110?1:0;
  const N=i=>[m[i-W],m[i-W+1],m[i+1],m[i+W+1],m[i+W],m[i+W-1],m[i-1],m[i-W-1]];
  let ch=true,guard=0;while(ch&&guard++<80){ch=false;for(const pass of [0,1]){const del=[];
    for(let y=1;y<Hh-1;y++)for(let xx=1;xx<W-1;xx++){const i=y*W+xx;if(!m[i])continue;const n=N(i),B=n.reduce((a,b)=>a+b,0);if(B<2||B>6)continue;
      let A=0;for(let k=0;k<8;k++)if(!n[k]&&n[(k+1)%8])A++;if(A!==1)continue;
      if(pass===0){if(n[0]*n[2]*n[4]||n[2]*n[4]*n[6])continue}else{if(n[0]*n[2]*n[6]||n[0]*n[4]*n[6])continue}del.push(i)}
    if(del.length){ch=true;del.forEach(i=>m[i]=0)}}}
  const toPt=i=>[x0+(i%W)/K,y0+Math.floor(i/W)/K];
  /* obrys każdej litery osobno */
  const one=document.createElement("canvas");one.width=Math.ceil(H*4*K);one.height=Hh;const ox=one.getContext("2d");
  const bbOf=(chr,cx)=>{ox.setTransform(1,0,0,1,0,0);ox.clearRect(0,0,one.width,one.height);ox.scale(K,K);ox.translate(-(cx-H),-y0);ox.font=fontStr(H);ox.fillStyle="#000";ox.fillText(chr,cx,tpl.b);
    const dd=ox.getImageData(0,0,one.width,one.height).data;let a=1e9,b=1e9,e=-1,f=-1;for(let y=0;y<one.height;y++)for(let xx=0;xx<one.width;xx++)if(dd[(y*one.width+xx)*4+3]>110){a=Math.min(a,xx);b=Math.min(b,y);e=Math.max(e,xx);f=Math.max(f,y)}
    if(e<0)return null;const gx=Math.round((cx-H-x0)*K);return {x1:a+gx,y1:b,x2:e+gx,y2:f}};
  const boxes=[...tpl.text].map((chr,i)=>{const cx=tpl.x+mc.measureText(tpl.text.slice(0,i)).width;if(!/\S/.test(chr))return null;
    const bb=bbOf(chr,cx);if(!bb)return null;bb.ch=chr;bb.wb=WP_ALIAS[chr]?bbOf(WP_ALIAS[chr],cx):null;return bb});
  const nb=(i,ok)=>{const o=[];for(const dy of [-1,0,1])for(const dx of [-1,0,1]){if(!dx&&!dy)continue;const j=i+dy*W+dx;if(j>=0&&j<m.length&&m[j]&&(!ok||ok(j)))o.push(j)}return o};
  const paths=[];
  boxes.forEach(bx=>{if(!bx)return;const mg=Math.ceil(H*K*.12),inB=j=>{const xx=j%W,yy=Math.floor(j/W);return xx>=bx.x1-mg&&xx<=bx.x2+mg&&yy>=bx.y1-mg&&yy<=bx.y2+mg};
    const wp=wpOf(bx.ch),wb=bx.wb||bx,bw=wb.x2-wb.x1,bh=wb.y2-wb.y1;
    const snap=([u,v])=>{const tx=wb.x1+u/10*bw,ty=wb.y1+v/10*bh;let best=-1,bd=1e18;for(let yy=Math.max(0,Math.floor(bx.y1-mg));yy<=Math.min(Hh-1,bx.y2+mg);yy++)for(let xx=Math.max(0,bx.x1-mg);xx<=Math.min(W-1,bx.x2+mg);xx++){const i=yy*W+xx;if(!m[i])continue;const dd=(xx-tx)**2+(yy-ty)**2;if(dd<bd){bd=dd;best=i}}return best};
    const route=(a,b)=>{if(a===b)return [a];const prev=new Map([[a,-1]]),q=[a];let h=0;while(h<q.length){const p=q[h++];if(p===b)break;nb(p,inB).forEach(j=>{if(!prev.has(j)){prev.set(j,p);q.push(j)}})}
      if(!prev.has(b))return null;const o=[];for(let p=b;p!==-1;p=prev.get(p))o.push(p);return o.reverse()};
    if(wp){wp.forEach(seg=>{const pts=seg.map(snap).filter(i=>i>=0);let cur=[];
        for(let k=0;k<pts.length;k++){if(!cur.length){cur=[pts[k]];continue}const r=route(cur[cur.length-1],pts[k]);
          if(r)cur.push(...r.slice(1));else{if(cur.length>2)paths.push(cur);cur=[pts[k]]}}
        if(cur.length>2)paths.push(cur)});if(!bx.wb)return}
    /* bez punktów kontrolnych (np. znaki interpunkcyjne) albo kropki nad ё: od lewej do prawej */
    const px=[];for(let yy=bx.y1;yy<=(bx.wb?bx.wb.y1-2:bx.y2);yy++)for(let xx=bx.x1;xx<=bx.x2;xx++){const i=yy*W+xx;if(m[i])px.push(i)}
    const seen=new Set;px.sort((a,b)=>a%W-b%W).forEach(s=>{if(seen.has(s))return;const p=[s];seen.add(s);let cur=s;for(;;){const n=nb(cur,inB).filter(j=>!seen.has(j));if(!n.length)break;cur=n[0];seen.add(cur);p.push(cur)}if(p.length>(bx.wb?0:2))paths.push(p.length===1?[p[0],p[0]]:p)})});
  return paths.map(p=>p.filter((_,i)=>i%2===0||i===p.length-1).map(toPt))}

return {render,exercise,open,kartka,startKartka,inkImages,inkLines,notes,openNote,delNote,kclose(){if(K.on)kUnmount()},reset(){P.item=null},_dbg:{kdoc:()=>K.doc,sk:()=>LY.zones.map(z=>z.tpl.elem?elemPaths(z.tpl):skeletonPaths(z.tpl)),put:st=>{P.strokes=st;draw()},check:()=>check(true),ly:()=>LY}};
};
