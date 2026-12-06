"use strict";
(() => {
  const SR = 16000;             // Whisper pracuje na 16 kHz
  const CUT_MIN = 18, CUT_MAX = 28; // fragmenty do modelu (s), cięte w ciszy
  const SILENT = 0.004;         // RMS poniżej = cisza, nie transkrybujemy
  const MODELS = {
    base: { id: "onnx-community/whisper-base", name: "Szybki", size: "ok. 100 MB", hint: "Dobry na telefon. Słabszy przy niewyraźnej mowie." },
    small: { id: "onnx-community/whisper-small", name: "Dokładny", size: "ok. 300 MB", hint: "Wyraźnie lepszy po polsku i rosyjsku. Na telefonie może zostawać w tyle i kończyć po wykładzie." },
    turbo: { id: "onnx-community/whisper-large-v3-turbo", name: "Najdokładniejszy", size: "ok. 1 GB", hint: "Tylko na komputer z dobrą kartą graficzną (WebGPU)." },
  };
  const LANGS = { auto: "Wykryj sam", pl: "Polski", en: "Angielski", ru: "Rosyjski" };
  const LANG_SHORT = { auto: "PL / EN / RU", pl: "polski", en: "angielski", ru: "rosyjski" };
  const JUNK = ["amara.org", "napisy stworzone", "napisy wykonane", "napisy przygotowa", "subtitles by", "thanks for watching", "thank you for watching",
    "редактор субтитров", "корректор", "субтитры сделал", "субтитры создавал", "продолжение следует", "dziękuję za obejrzenie", "dzięki za obejrzenie"];

  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const clock = (s) => {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
  };
  const mb = (b) => (b / 1048576).toFixed(b < 10485760 ? 1 : 0).replace(".", ",") + " MB";
  const dateStr = (t) => new Date(t).toLocaleString("pl-PL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  // ---------- ustawienia ----------
  const cfg = Object.assign({ model: "base", lang: "auto", gpu: true }, JSON.parse(localStorage.getItem("wy:cfg") || "{}"));
  if (!MODELS[cfg.model]) cfg.model = "base";
  const saveCfg = () => localStorage.setItem("wy:cfg", JSON.stringify(cfg));

  // ---------- IndexedDB ----------
  let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open("wyklady", 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore("lec", { keyPath: "id" });
      d.createObjectStore("chunk", { keyPath: ["lec", "i"] });
      d.createObjectStore("audio", { keyPath: ["lec", "n"] });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
  const tx = async (store, mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction(store, mode);
      const res = fn(t.objectStore(store));
      t.oncomplete = () => ok(res && "result" in res ? res.result : undefined);
      t.onerror = () => no(t.error);
      t.onabort = () => no(t.error);
    });
  };
  const put = (s, v) => tx(s, "readwrite", (o) => o.put(v));
  const get = (s, k) => tx(s, "readonly", (o) => o.get(k));
  const all = (s, range) => tx(s, "readonly", (o) => o.getAll(range));
  const range = (id) => IDBKeyRange.bound([id, -Infinity], [id, Infinity]);
  const delRange = (s, id) => tx(s, "readwrite", (o) => o.delete(range(id)));

  // wykłady trzymamy też w pamięci, zapis po każdej zmianie
  const lecs = new Map();
  const saveLec = (L) => put("lec", L);

  // ---------- model (Web Worker) ----------
  let worker = null, wState = "off", wDevice = "", wProg = 0, wErr = "", busy = null;
  const queue = [];   // [{lec, i}]

  function startWorker() {
    if (worker) return;
    worker = new Worker("worker.js", { type: "module" });
    worker.onmessage = onWorker;
    worker.onerror = (e) => { wState = "error"; wErr = e.message || "Nie udało się uruchomić modelu."; render(); };
  }
  function loadModel() {
    startWorker();
    if (wState === "loading" || wState === "ready") return;
    wState = "loading"; wProg = 0; wErr = "";
    worker.postMessage({ type: "load", model: MODELS[cfg.model].id, gpu: cfg.gpu });
    render();
  }
  function onWorker(e) {
    const m = e.data;
    if (m.type === "progress") {
      wProg = m.total ? m.loaded / m.total : 0;
      paintModel();
    } else if (m.type === "ready") {
      wState = "ready"; wDevice = m.device; localStorage.setItem("wy:ok:" + cfg.model, "1");
      render(); pump();
    } else if (m.type === "text") {
      done(m.id, clean(m.text), m.lang);
    } else if (m.type === "error") {
      if (m.op === "load") { wState = "error"; wErr = m.message; render(); }
      else done(m.id, null);
    } else if (m.type === "warn") console.warn(m.message);
  }

  async function pump() {
    if (busy || wState !== "ready" || !queue.length) return;
    busy = queue.shift();
    const c = await get("chunk", [busy.lec, busy.i]);
    if (!c) { busy = null; return pump(); }
    const f = new Float32Array(c.pcm.length);
    for (let k = 0; k < f.length; k++) f[k] = c.pcm[k] / 32768;
    const L = lecs.get(busy.lec);
    let lang = (L && L.lang) || cfg.lang, hint = null;
    if (lang === "auto" && L) {
      hint = L.segs.filter((x) => x.i < busy.i && x.lang).pop()?.lang || null;
      // krótka końcówka (< 6 s) – za mało, by pewnie rozpoznać język
      if (hint && f.length < 6 * SR) lang = hint;
    }
    worker.postMessage({ type: "run", id: busy.lec + "|" + busy.i, pcm: f, lang, hint }, [f.buffer]);
    paintQueue();
  }
  async function done(id, text, lang) {
    const [lid, si] = id.split("|");
    const i = +si;
    busy = null;
    const L = lecs.get(lid);
    if (L) {
      const s = L.segs.find((x) => x.i === i);
      if (s) { s.text = text === null ? "" : text; s.st = text === null ? "err" : "ok"; if (lang) s.lang = lang; }
      await saveLec(L);
      paintSeg(L, s);
    }
    await tx("chunk", "readwrite", (o) => o.delete([lid, i]));
    paintQueue();
    pump();
  }
  function enqueue(lec, i) {
    queue.push({ lec, i });
    if (wState === "ready") pump(); else if (wState !== "error") loadModel();
    paintQueue();
  }
  function retry() { wState = "off"; worker?.terminate(); worker = null; loadModel(); }
  const pendingOf = (L) => L.segs.filter((s) => s.st === "wait").length;

  // usuwa typowe „halucynacje” Whispera i zapętlone zdania
  function clean(t) {
    t = (t || "").replace(/\s+/g, " ").trim();
    const low = t.toLowerCase();
    if (t.length < 90 && JUNK.some((j) => low.includes(j))) return "";
    if (!/\p{L}{2}/u.test(t)) return "";
    const parts = t.split(/(?<=[.!?…])\s+/);
    const out = [];
    for (const p of parts) if (!out.length || out[out.length - 1].toLowerCase() !== p.toLowerCase()) out.push(p);
    return out.join(" ");
  }

  // ---------- nagrywanie ----------
  let rec = null; // aktywne nagranie
  const WORKLET = `class P extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(4096);this.n=0}
process(i){const c=i[0]&&i[0][0];if(c){for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===4096){this.port.postMessage(this.b);this.b=new Float32Array(4096);this.n=0}}}return true}}
registerProcessor("tap",P);`;

  async function startRec() {
    if (rec) return;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (err) {
      return alertBox("Brak dostępu do mikrofonu", "Zezwól stronie na użycie mikrofonu w ustawieniach przeglądarki i spróbuj jeszcze raz.");
    }
    navigator.storage?.persist?.();
    const ctx = new AudioContext();
    await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" })));
    const src = ctx.createMediaStreamSource(stream);
    const tap = new AudioWorkletNode(ctx, "tap");
    const mute = ctx.createGain(); mute.gain.value = 0;
    src.connect(tap); tap.connect(mute); mute.connect(ctx.destination);

    const id = "w" + Date.now().toString(36);
    const L = { id, title: "Wykład " + new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long" }), created: Date.now(), dur: 0, lang: cfg.lang, model: cfg.model, segs: [], live: true };
    lecs.set(id, L);
    await saveLec(L);

    const mime = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
    let mr = null, part = 0;
    if (mime) {
      mr = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 32000 });
      mr.ondataavailable = (e) => { if (e.data.size) put("audio", { lec: id, n: part++, blob: e.data }); };
      mr.start(10000);
      L.audio = mime.split(";")[0];
    }

    rec = { L, ctx, stream, mr, paused: false, ratio: ctx.sampleRate / SR, pos: 0, carry: new Float32Array(0),
      buf: new Float32Array(SR * 31), len: 0, t0: 0, idx: 0, level: 0, lock: null };
    tap.port.onmessage = (e) => { if (!rec.paused) feed(e.data); };
    wakeLock();
    loadModel();
    show("lec", id);
  }

  // zmiana częstotliwości (uśrednianie) → bufor 16 kHz
  function feed(x) {
    const r = rec;
    let peak = 0;
    for (let k = 0; k < x.length; k++) { const a = Math.abs(x[k]); if (a > peak) peak = a; }
    r.level = Math.max(peak, r.level * 0.85);
    const src = new Float32Array(r.carry.length + x.length);
    src.set(r.carry); src.set(x, r.carry.length);
    let p = r.pos;
    while (p + r.ratio <= src.length) {
      const a = Math.floor(p), b = Math.floor(p + r.ratio);
      let s = 0;
      for (let k = a; k < b; k++) s += src[k];
      r.buf[r.len++] = b > a ? s / (b - a) : src[a];
      p += r.ratio;
    }
    const keep = Math.floor(p);
    r.carry = src.slice(keep); r.pos = p - keep;
    if (r.len >= CUT_MAX * SR) cut(false);
  }

  // tnie bufor w najcichszym miejscu między CUT_MIN a CUT_MAX
  function cut(final) {
    const r = rec;
    let at = r.len;
    if (!final) {
      const fr = SR / 10, from = CUT_MIN * SR, to = Math.min(r.len, CUT_MAX * SR) - fr;
      let best = Infinity;
      for (let s = from; s <= to; s += fr) {
        let e = 0;
        for (let k = s; k < s + fr; k++) e += r.buf[k] * r.buf[k];
        if (e < best) { best = e; at = s + fr / 2; }
      }
    }
    if (at < SR * 0.3) { r.len = 0; return; }
    const pcm = r.buf.slice(0, at);
    r.buf.copyWithin(0, at, r.len); r.len -= at;
    let e = 0;
    for (let k = 0; k < pcm.length; k++) e += pcm[k] * pcm[k];
    const quiet = Math.sqrt(e / pcm.length) < SILENT;
    const i = r.idx++, t0 = r.t0, t1 = t0 + pcm.length / SR;
    r.t0 = t1;
    const L = r.L;
    const seg = { i, t0, t1, text: "", st: quiet ? "ok" : "wait" };
    L.segs.push(seg);
    L.dur = t1;
    saveLec(L);
    if (quiet) return;
    const q = new Int16Array(pcm.length);
    for (let k = 0; k < q.length; k++) q[k] = Math.max(-32768, Math.min(32767, Math.round(pcm[k] * 32767)));
    put("chunk", { lec: L.id, i, pcm: q }).then(() => enqueue(L.id, i));
    paintSeg(L, seg);
  }

  function pauseRec() {
    if (!rec) return;
    rec.paused = !rec.paused;
    if (rec.mr && rec.mr.state !== "inactive") rec.paused ? rec.mr.pause() : rec.mr.resume();
    render();
  }
  async function stopRec() {
    if (!rec) return;
    const r = rec;
    r.paused = true;
    cut(true);
    if (r.mr && r.mr.state !== "inactive") await new Promise((ok) => { r.mr.onstop = ok; r.mr.stop(); });
    r.stream.getTracks().forEach((t) => t.stop());
    r.ctx.close();
    r.lock?.release?.();
    r.L.live = false;
    await saveLec(r.L);
    rec = null;
    render();
  }
  async function wakeLock() {
    try { if (rec && navigator.wakeLock) rec.lock = await navigator.wakeLock.request("screen"); } catch { /* brak zgody – trudno */ }
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && rec) wakeLock(); });
  addEventListener("beforeunload", (e) => { if (rec) { e.preventDefault(); e.returnValue = ""; } });

  // ---------- eksport ----------
  // nazwa pliku tylko z ASCII – część przeglądarek odrzuca polskie i rosyjskie litery w nazwie pobieranego pliku
  const RU = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя".split(""), RL = "a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya".split(" ");
  const ascii = (t) => t.replace(/[а-яё]/gi, (c) => { const l = RL[RU.indexOf(c.toLowerCase())]; return c === c.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1); })
    .replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[^\x20-\x7e]/g, "");
  const fileName = (L, ext) => (ascii(L.title || "").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "wyklad") + "." + ext;
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 60000);
  }
  const paragraphs = (L) => L.segs.filter((s) => s.text);

  let jspdfP;
  const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const b64 = async (url) => {
    const u = new Uint8Array(await (await fetch(url)).arrayBuffer());
    let s = "";
    for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768));
    return btoa(s);
  };
  async function pdfLib() {
    if (!jspdfP) jspdfP = Promise.all([loadScript("lib/jspdf.umd.min.js"), b64("lib/PT_Sans-Web-Regular.ttf"), b64("lib/PT_Sans-Web-Bold.ttf")]).then(([, r, b]) => ({ r, b }));
    return jspdfP;
  }

  async function makePDF(L) {
    const fonts = await pdfLib();
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    doc.addFileToVFS("PTSans-R.ttf", fonts.r); doc.addFont("PTSans-R.ttf", "PT", "normal");
    doc.addFileToVFS("PTSans-B.ttf", fonts.b); doc.addFont("PTSans-B.ttf", "PT", "bold");
    doc.setProperties({ title: L.title, creator: "Wykłady" });
    const W = 210, H = 297, M = 20, X = M + 16, TW = W - X - M, LH = 5.4, BOTTOM = H - 18;
    let y = M + 4;
    doc.setFont("PT", "bold"); doc.setFontSize(19); doc.setTextColor(20);
    for (const ln of doc.splitTextToSize(L.title, W - 2 * M)) { doc.text(ln, M, y); y += 8; }
    doc.setFont("PT", "normal"); doc.setFontSize(10); doc.setTextColor(110);
    doc.text(dateStr(L.created) + "   ·   " + clock(L.dur) + "   ·   " + LANG_SHORT[L.lang || "auto"], M, y); y += 4;
    doc.setDrawColor(200); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 8;
    const ps = paragraphs(L);
    if (!ps.length) { doc.setTextColor(120); doc.setFontSize(11); doc.text("Brak rozpoznanego tekstu.", M, y); }
    for (const s of ps) {
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(s.text, TW);
      if (y + LH > BOTTOM) { doc.addPage(); y = M + 2; }
      doc.setFontSize(8.5); doc.setTextColor(150); doc.text(clock(s.t0), M, y);
      doc.setFontSize(11); doc.setTextColor(25);
      for (const ln of lines) {
        if (y > BOTTOM) { doc.addPage(); y = M + 2; }
        doc.text(ln, X, y); y += LH;
      }
      y += 2.6;
    }
    const n = doc.getNumberOfPages();
    doc.setFontSize(8.5); doc.setTextColor(150);
    for (let p = 1; p <= n; p++) {
      doc.setPage(p);
      const short = L.title.length > 70 ? L.title.slice(0, 68) + "…" : L.title;
      doc.text(short, M, H - 10);
      doc.text(p + " / " + n, W - M, H - 10, { align: "right" });
    }
    return doc.output("blob");
  }
  async function exportPDF(L, btn) {
    btn && (btn.disabled = true);
    try { download(await makePDF(L), fileName(L, "pdf")); }
    catch (err) { alertBox("Nie udało się zrobić PDF", String(err.message || err)); }
    btn && (btn.disabled = false);
  }
  function exportTXT(L) {
    const t = L.title + "\n" + dateStr(L.created) + " · " + clock(L.dur) + "\n\n" + paragraphs(L).map((s) => "[" + clock(s.t0) + "] " + s.text).join("\n\n") + "\n";
    download(new Blob([t], { type: "text/plain;charset=utf-8" }), fileName(L, "txt"));
  }
  async function exportAudio(L) {
    const parts = (await all("audio", range(L.id))).sort((a, b) => a.n - b.n).map((p) => p.blob);
    if (!parts.length) return alertBox("Brak nagrania", "To nagranie nie ma zapisanego dźwięku.");
    const type = L.audio || parts[0].type;
    download(new Blob(parts, { type }), fileName(L, type.includes("mp4") ? "m4a" : "webm"));
  }
  async function removeLec(L) {
    if (!confirm("Usunąć „" + L.title + "” razem z nagraniem?")) return;
    for (let k = queue.length - 1; k >= 0; k--) if (queue[k].lec === L.id) queue.splice(k, 1);
    lecs.delete(L.id);
    await tx("lec", "readwrite", (o) => o.delete(L.id));
    await delRange("chunk", L.id); await delRange("audio", L.id);
    show("home");
  }

  // ---------- widoki ----------
  const ICON = {
    mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    pause: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
    play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>',
    stop: '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
    pdf: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 11v6M9.5 14.5 12 17l2.5-2.5"/></svg>',
  };
  const app = $("#app");
  let view = "home", cur = null, tick = null;

  function show(v, id) {
    view = v; cur = id || null;
    history.replaceState(null, "", v === "lec" ? "#" + id : v === "set" ? "#ustawienia" : location.pathname);
    render();
    scrollTo(0, 0);
  }

  function modelLine() {
    const M = MODELS[cfg.model];
    if (wState === "loading") return `<span class="dot load"></span>Pobieram model „${M.name}”… <b id="mprog">${Math.round(wProg * 100)}%</b>`;
    if (wState === "ready") return `<span class="dot ok"></span>Model „${M.name}” gotowy · ${wDevice === "webgpu" ? "karta graficzna" : "procesor"}`;
    if (wState === "error") return `<span class="dot err"></span>Model się nie wczytał: ${esc(wErr)}`;
    return localStorage.getItem("wy:ok:" + cfg.model)
      ? `<span class="dot"></span>Model „${M.name}” pobrany, wczyta się przy nagrywaniu`
      : `<span class="dot"></span>Model „${M.name}” (${M.size}) pobierze się przy pierwszym nagraniu`;
  }

  function render() {
    clearInterval(tick);
    if (view === "lec" && lecs.get(cur)) return renderLec(lecs.get(cur));
    if (view === "set") return renderSet();
    view = "home";
    const list = [...lecs.values()].sort((a, b) => b.created - a.created);
    app.innerHTML = `
      <header class="top"><h1>Wykłady</h1><button class="ib" id="toset" aria-label="Ustawienia">${ICON.gear}</button></header>
      <section class="hero">
        <button class="recbig" id="rec">${rec ? ICON.stop : ICON.mic}<span>${rec ? "Wróć do nagrania" : "Nagrywaj wykład"}</span></button>
        <div class="langs" role="radiogroup" aria-label="Język wykładu">${Object.entries(LANGS).map(([k, v]) => `<button role="radio" aria-checked="${cfg.lang === k}" data-lang="${k}">${v}</button>`).join("")}</div>
        <p class="mline" id="mline">${modelLine()}</p>
        ${wState === "off" && !localStorage.getItem("wy:ok:" + cfg.model) ? `<button class="link" id="prep">Pobierz model teraz (przez Wi-Fi)</button>` : ""}
        ${wState === "error" ? `<button class="link" id="retry">Spróbuj ponownie</button>` : ""}
      </section>
      <section class="list">
        ${list.length ? `<h2>Nagrania</h2>` : `<p class="empty">Tu pojawią się Twoje nagrania. Transkrypcja robi się w trakcie, na Twoim urządzeniu – nic nie jest wysyłane do internetu.</p>`}
        ${list.map((L) => {
          const p = pendingOf(L);
          return `<button class="item" data-open="${L.id}"><span class="it">${esc(L.title)}</span>
            <span class="im">${dateStr(L.created)} · ${clock(L.dur)}${L.live ? ` · <b class="red">nagrywa</b>` : p ? ` · transkrypcja ${p} ${p === 1 ? "fragmentu" : "fragmentów"}` : ""}</span></button>`;
        }).join("")}
      </section>`;
    $("#rec").onclick = () => (rec ? show("lec", rec.L.id) : startRec());
    $("#toset").onclick = () => show("set");
    app.querySelectorAll("[data-lang]").forEach((b) => (b.onclick = () => { cfg.lang = b.dataset.lang; saveCfg(); render(); }));
    app.querySelectorAll("[data-open]").forEach((b) => (b.onclick = () => show("lec", b.dataset.open)));
    $("#prep") && ($("#prep").onclick = loadModel);
    $("#retry") && ($("#retry").onclick = retry);
  }

  function segHTML(s) {
    const body = s.st === "wait" ? `<span class="wait">${wState === "error" ? "czeka na model" : "rozpoznaję…"}</span>` : s.st === "err" ? `<span class="wait">nie udało się rozpoznać</span>` : esc(s.text);
    return `<p class="seg" data-i="${s.i}"><time>${clock(s.t0)}</time><span class="tx" ${s.st === "ok" ? 'contenteditable="true" spellcheck="false"' : ""}>${body}</span></p>`;
  }

  function renderLec(L) {
    const live = rec && rec.L === L;
    const segs = L.segs.filter((s) => s.st !== "ok" || s.text);
    app.innerHTML = `
      <header class="top"><button class="ib" id="back" aria-label="Wstecz">${ICON.back}</button>
        <h1 class="ttl" id="ttl" contenteditable="true" spellcheck="false">${esc(L.title)}</h1></header>
      <p class="meta">${dateStr(L.created)} · ${LANG_SHORT[L.lang || "auto"]} · model ${MODELS[L.model]?.name || ""}</p>
      ${live ? `<section class="recbar">
          <div class="clock" id="clk">${clock(L.dur)}</div><div class="meter"><i id="lvl"></i></div>
          <div class="rbtns"><button class="rb" id="pause">${rec.paused ? ICON.play : ICON.pause}<span>${rec.paused ? "Wznów" : "Pauza"}</span></button>
          <button class="rb stop" id="stop">${ICON.stop}<span>Zakończ</span></button></div>
          <p class="note">${rec.paused ? "Pauza – nic nie jest nagrywane." : "Nagrywam. Zostaw ekran włączony – po zablokowaniu telefonu przeglądarka może przerwać nagrywanie."}</p>
        </section>` : `<section class="acts">
          <button class="btn main" id="pdf">${ICON.pdf}Pobierz PDF</button>
          <button class="btn" id="txt">Tekst (.txt)</button>
          ${L.audio ? `<button class="btn" id="aud">Nagranie audio</button>` : ""}
          <button class="btn del" id="del">Usuń</button>
        </section>`}
      <p class="qline" id="qline"></p>
      <article class="trans" id="trans">${segs.map(segHTML).join("") || `<p class="empty">${live ? "Tekst pojawi się tu co około pół minuty." : "Brak tekstu."}</p>`}</article>`;
    $("#back").onclick = () => show("home");
    const ttl = $("#ttl");
    ttl.onblur = () => { const t = ttl.textContent.replace(/\s+/g, " ").trim(); if (t && t !== L.title) { L.title = t; saveLec(L); } else ttl.textContent = L.title; };
    ttl.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); ttl.blur(); } };
    bindSegs(L);
    if (live) {
      $("#pause").onclick = pauseRec;
      $("#stop").onclick = stopRec;
      tick = setInterval(() => {
        if (!rec) return;
        const t = rec.t0 + rec.len / SR;
        $("#clk").textContent = clock(t);
        $("#lvl").style.transform = `scaleX(${Math.min(1, rec.level * 2.5).toFixed(3)})`;
      }, 200);
    } else {
      $("#pdf").onclick = (e) => exportPDF(L, e.currentTarget);
      $("#txt").onclick = () => exportTXT(L);
      $("#aud") && ($("#aud").onclick = () => exportAudio(L));
      $("#del").onclick = () => removeLec(L);
    }
    paintQueue();
  }

  function bindSegs(L) {
    app.querySelectorAll(".seg .tx[contenteditable]").forEach((el) => {
      el.onblur = () => {
        const s = L.segs.find((x) => x.i === +el.parentNode.dataset.i);
        const t = el.textContent.replace(/\s+/g, " ").trim();
        if (s && t !== s.text) { s.text = t; saveLec(L); }
      };
    });
  }

  function paintSeg(L, s) {
    if (view !== "lec" || cur !== L.id || !s) return;
    const box = $("#trans");
    if (!box) return;
    const old = box.querySelector(`.seg[data-i="${s.i}"]`);
    if (s.st === "ok" && !s.text) { old && old.remove(); return; }
    const tmp = document.createElement("div");
    tmp.innerHTML = segHTML(s);
    const el = tmp.firstChild;
    if (old) { if (document.activeElement && old.contains(document.activeElement)) return; old.replaceWith(el); }
    else {
      box.querySelector(".empty")?.remove();
      const atEnd = innerHeight + scrollY >= document.body.scrollHeight - 80;
      box.appendChild(el);
      if (atEnd && rec && rec.L === L) scrollTo(0, document.body.scrollHeight);
    }
    bindSegs(L);
  }

  function paintQueue() {
    const q = $("#qline");
    if (q && cur) {
      const L = lecs.get(cur);
      const n = L ? pendingOf(L) : 0;
      q.innerHTML = !n ? "" : wState === "ready" ? `Transkrypcja w toku: ${n} ${n === 1 ? "fragment" : n < 5 ? "fragmenty" : "fragmentów"} w kolejce`
        : modelLine() + (wState === "error" ? ` <button class="link" id="retry2">Spróbuj ponownie</button>` : "");
      $("#retry2") && ($("#retry2").onclick = retry);
    }
    if (view === "home") $("#mline") && ($("#mline").innerHTML = modelLine());
  }
  function paintModel() {
    const p = $("#mprog");
    if (p) p.textContent = Math.round(wProg * 100) + "%";
    else paintQueue();
  }

  async function renderSet() {
    const est = (await navigator.storage?.estimate?.()) || {};
    app.innerHTML = `
      <header class="top"><button class="ib" id="back" aria-label="Wstecz">${ICON.back}</button><h1>Ustawienia</h1></header>
      <h2>Model rozpoznawania mowy</h2>
      <div class="opts">${Object.entries(MODELS).map(([k, M]) => `
        <button class="opt" role="radio" aria-checked="${cfg.model === k}" data-model="${k}">
          <b>${M.name}</b> <span class="sz">${M.size}${localStorage.getItem("wy:ok:" + k) ? " · pobrany" : ""}</span><small>${M.hint}</small></button>`).join("")}
      </div>
      <h2>Wydajność</h2>
      <label class="sw"><input type="checkbox" id="gpu" ${cfg.gpu ? "checked" : ""}><span>Używaj karty graficznej (WebGPU), jeśli jest dostępna<small>Wielokrotnie szybciej. Wyłącz, gdy model się nie wczytuje.</small></span></label>
      <h2>Pamięć</h2>
      <p class="meta">Zajęte przez aplikację: ${est.usage ? mb(est.usage) : "—"}</p>
      <button class="btn" id="clr">Usuń pobrane modele</button>
      <ul class="info">
        <li>Mowa jest rozpoznawana na Twoim urządzeniu (Whisper). Nagrania i tekst zostają w tej przeglądarce.</li>
        <li>„Wykryj sam” rozpoznaje język co około pół minuty – dobre, gdy wykład miesza polski, angielski i rosyjski.</li>
        <li>Gdy wykład jest w jednym języku, wybierz go – tekst będzie pewniejszy.</li>
      </ul>`;
    $("#back").onclick = () => show("home");
    app.querySelectorAll("[data-model]").forEach((b) => (b.onclick = () => {
      if (rec || busy) return alertBox("Chwilę", "Model zmienisz po zakończeniu nagrania i transkrypcji.");
      cfg.model = b.dataset.model; saveCfg();
      if (worker) { worker.terminate(); worker = null; wState = "off"; }
      renderSet();
    }));
    $("#gpu").onchange = (e) => { cfg.gpu = e.target.checked; saveCfg(); if (worker && !rec && !busy) { worker.terminate(); worker = null; wState = "off"; } };
    $("#clr").onclick = async () => {
      if (rec || busy) return alertBox("Chwilę", "Najpierw zakończ nagrywanie i poczekaj na transkrypcję.");
      if (!confirm("Usunąć pobrane modele? Przy następnym nagraniu pobiorą się od nowa.")) return;
      worker?.terminate(); worker = null; wState = "off";
      for (const k of await caches.keys()) if (k.includes("transformers")) await caches.delete(k);
      Object.keys(MODELS).forEach((k) => localStorage.removeItem("wy:ok:" + k));
      renderSet();
    };
  }

  function alertBox(t, m) { alert(t + "\n\n" + m); }

  // ---------- start ----------
  async function init() {
    for (const L of await all("lec")) {
      if (L.live) L.live = false; // nagranie przerwane zamknięciem strony
      lecs.set(L.id, L);
    }
    // dokończ transkrypcję po ponownym otwarciu
    const chunks = await tx("chunk", "readonly", (o) => o.getAllKeys());
    for (const [lec, i] of chunks.sort((a, b) => (a[0] > b[0] ? 1 : a[0] < b[0] ? -1 : a[1] - b[1]))) {
      const L = lecs.get(lec);
      if (!L) continue;
      const s = L.segs.find((x) => x.i === i);
      if (s) { s.st = "wait"; queue.push({ lec, i }); }
    }
    for (const L of lecs.values()) for (const s of L.segs) if (s.st === "wait" && !queue.some((q) => q.lec === L.id && q.i === s.i)) s.st = "err";
    const h = decodeURIComponent(location.hash.slice(1));
    if (h === "ustawienia") view = "set"; else if (lecs.has(h)) { view = "lec"; cur = h; }
    render();
    if (queue.length) loadModel();
    if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  window.__wy = { lecs, queue, cfg, state: () => ({ wState, wDevice, busy, rec: !!rec }), clean, makePDF };
  init();
})();
