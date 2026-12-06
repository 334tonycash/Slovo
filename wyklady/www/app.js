"use strict";
(() => {
  const A = window.Android;
  const SR = 16000;                // nagranie i Whisper: 16 kHz mono
  const CUT_MIN = 18, CUT_MAX = 28; // fragmenty do modelu (s), cięte w najcichszym miejscu
  const SILENT = 0.004;            // RMS poniżej = cisza, nie transkrybujemy
  const MODELS = {
    base: { id: "onnx-community/whisper-base", name: "Szybki", size: "ok. 100 MB", hint: "Nadąża za wykładem na większości telefonów" },
    small: { id: "onnx-community/whisper-small", name: "Dokładny", size: "ok. 300 MB", hint: "Lepszy po polsku i rosyjsku, wolniejszy – na słabszym telefonie skończy po wykładzie" },
    turbo: { id: "onnx-community/whisper-large-v3-turbo", name: "Najdokładniejszy", size: "ok. 500 MB", big: true, ram: 7000,
      hint: "Najlepszy tekst. Dla telefonów z co najmniej 8 GB RAM. Zwykle kończy po wykładzie" },
  };
  const LANGS = { auto: "Auto", pl: "PL", en: "EN", ru: "RU" };
  const LANG_LONG = { auto: "polski, angielski, rosyjski", pl: "polski", en: "angielski", ru: "rosyjski" };
  const JUNK = ["amara.org", "napisy stworzone", "napisy wykonane", "napisy przygotowa", "subtitles by", "thanks for watching", "thank you for watching",
    "редактор субтитров", "корректор", "субтитры сделал", "субтитры создавал", "продолжение следует", "dziękuję za obejrzenie", "dzięki za obejrzenie"];

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const clock = (s) => {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0");
  };
  const mb = (b) => (b >= 1073741824 ? (b / 1073741824).toFixed(1) + " GB" : Math.round(b / 1048576) + " MB").replace(".", ",");
  const dateStr = (t) => new Date(t).toLocaleString("pl-PL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  // ---------- ustawienia ----------
  const cfg = Object.assign({ model: "base", lang: "auto", gpu: true, mode: "live" }, JSON.parse(localStorage.getItem("wy:cfg") || "{}"));
  if (!MODELS[cfg.model]) cfg.model = "base";
  const saveCfg = () => localStorage.setItem("wy:cfg", JSON.stringify(cfg));

  // ---------- motyw Material You ----------
  // palety tonalne: indeksy odpowiadają tonom 100, 99, 95, 90, 80 … 10, 0 (jak system_accent1_0 … _1000)
  const TONES = [100, 99, 95, 90, 80, 70, 60, 50, 40, 30, 20, 10, 0];
  const FALLBACK = {"a1":["ffffff","f3fff9","b9ffe7","7ef8d5","5fdbb9","3ebf9f","0ba385","00876d","006b56","005140","00382c","002018","000000"],"a2":["ffffff","f3fff9","dcf7eb","cee9dd","b2ccc2","97b1a7","7d968c","637c73","4b635b","344c43","1d352d","072019","000000"],"a3":["ffffff","fbfcff","e3f3ff","c4e7ff","a8cbe2","8db0c6","7395ab","5a7b90","416276","284b5e","0e3446","001e2c","000000"],"n1":["ffffff","fbfdfa","eff1ee","e1e3e0","c4c7c4","a9aca9","8e918f","747875","5c5f5d","444846","2e312f","191c1b","000000"],"n2":["ffffff","f5fff9","e9f3ed","dbe5df","bfc9c3","a3ada8","89938e","6f7975","57605c","3f4945","29322f","141d1a","000000"]};
  const tone = (pal, t) => {
    let k = TONES.findIndex((x) => x <= t);
    if (k <= 0) return "#" + pal[0];
    const hi = TONES[k - 1], lo = TONES[k], f = (t - lo) / (hi - lo);
    const a = parseInt(pal[k], 16), b = parseInt(pal[k - 1], 16);
    const ch = (s) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f);
    return "#" + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, "0")).join("");
  };
  function applyTheme() {
    let t = {};
    try { t = JSON.parse(A.theme()); } catch { /* bez Androida: domyślne */ }
    const dark = t.dark ?? matchMedia("(prefers-color-scheme: dark)").matches;
    const P = t.pal && t.pal.a1 && t.pal.a1[8] !== "000000" ? t.pal : FALLBACK;
    const [a1, a2, a3, n1, n2] = ["a1", "a2", "a3", "n1", "n2"].map((k) => P[k]);
    const L = dark
      ? { p: [a1, 80], "on-p": [a1, 20], pc: [a1, 30], "on-pc": [a1, 90], sc: [a2, 30], "on-sc": [a2, 90], tc: [a3, 30], "on-tc": [a3, 90],
          s: [n1, 6], "s-lo": [n1, 10], "s-c": [n1, 12], "s-hi": [n1, 17], "s-top": [n1, 22], "on-s": [n1, 90], "on-sv": [n2, 80], ol: [n2, 60], olv: [n2, 30],
          "inv-s": [n1, 90], "inv-on-s": [n1, 20], "inv-p": [a1, 40] }
      : { p: [a1, 40], "on-p": [a1, 100], pc: [a1, 90], "on-pc": [a1, 10], sc: [a2, 90], "on-sc": [a2, 10], tc: [a3, 90], "on-tc": [a3, 10],
          s: [n1, 98], "s-lo": [n1, 96], "s-c": [n1, 94], "s-hi": [n1, 92], "s-top": [n1, 90], "on-s": [n1, 10], "on-sv": [n2, 30], ol: [n2, 50], olv: [n2, 80],
          "inv-s": [n1, 20], "inv-on-s": [n1, 95], "inv-p": [a1, 80] };
    const css = Object.entries(L).map(([k, [p, v]]) => `--${k}:${tone(p, v)}`);
    css.push(dark ? "--err:#f2b8b5;--on-err:#601410;--errc:#8c1d18;--on-errc:#f9dedc;--rec:#ff8a80" : "--err:#b3261e;--on-err:#fff;--errc:#f9dedc;--on-errc:#410e0b;--rec:#d93025");
    $("#theme").textContent = `:root{${css.join(";")};color-scheme:${dark ? "dark" : "light"}}`;
    if (t.top != null) insets(t.top, t.bottom);
    if (rec) drawWave();
  }
  function insets(top, bottom) {
    document.documentElement.style.setProperty("--st", top + "px");
    document.documentElement.style.setProperty("--sb", bottom + "px");
  }
  window.__theme = applyTheme;
  window.__insets = insets;

  // ---------- IndexedDB ----------
  let dbp;
  const db = () => dbp || (dbp = new Promise((ok, no) => {
    const r = indexedDB.open("wyklady", 2);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains("lec")) r.result.createObjectStore("lec", { keyPath: "id" }); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
  const tx = async (mode, fn) => {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction("lec", mode);
      const res = fn(t.objectStore("lec"));
      t.oncomplete = () => ok(res && res.result);
      t.onerror = () => no(t.error);
    });
  };
  const lecs = new Map();
  const saveLec = (L) => tx("readwrite", (o) => o.put(L));
  const pendingOf = (L) => L.segs.filter((s) => s.st === "wait").length;

  // ---------- callbacki z Androida ----------
  const cbs = {};
  let cbn = 0;
  const cb = (fn) => { const k = "c" + ++cbn; cbs[k] = fn; return k; };
  window.__cb = (k, v) => { const f = cbs[k]; delete cbs[k]; f && f(v); };

  // ---------- model (Web Worker) ----------
  let worker = null, wState = "off", wDevice = "", wProg = 0, wErr = "", busy = null;
  let noAuto = false; // po awarii: model wczytuje się dopiero na wyraźne polecenie

  function startWorker() {
    if (worker) return;
    worker = new Worker("worker.js", { type: "module" });
    worker.onmessage = onWorker;
    worker.onerror = (e) => { wState = "error"; wErr = e.message || "Nie udało się uruchomić modelu"; refresh(); };
  }
  // czy model zmieści się w pamięci tego telefonu (null = tak, inaczej powód)
  const ramGB = () => Math.round(A.ramMB() / 1024);
  function tooBig(k) {
    const M = MODELS[k];
    if (localStorage.getItem("wy:big:" + k)) return "Nie zmieścił się w pamięci tego telefonu";
    if (M.ram && A.ramMB() < M.ram) return `Za mało pamięci: ten telefon ma ${ramGB()} GB RAM`;
    return null;
  }
  function loadModel() {
    noAuto = false;
    if (wState === "loading" || wState === "ready") return;
    const why = tooBig(cfg.model);
    if (why) { wState = "error"; wErr = why + ". Wybierz mniejszy model w ustawieniach"; return refresh(); }
    startWorker();
    wState = "loading"; wProg = 0; wErr = "";
    // znacznik: jeśli proces strony padnie przy wczytywaniu, po odbudowie wiadomo, który model był za duży
    A.prefSet("loading", cfg.model);
    worker.postMessage({ type: "load", model: MODELS[cfg.model].id, gpu: cfg.gpu, big: !!MODELS[cfg.model].big });
    refresh();
  }
  function resetWorker() { worker?.terminate(); worker = null; wState = "off"; busy = null; }
  function retry() { resetWorker(); loadModel(); }
  function onWorker(e) {
    const m = e.data;
    if (m.type === "progress") { wProg = m.total ? m.loaded / m.total : 0; paintProgress(); }
    else if (m.type === "ready") { A.prefSet("loading", ""); wState = "ready"; wDevice = m.device; localStorage.setItem("wy:ok:" + cfg.model, "1"); refresh(); pump(); }
    else if (m.type === "text") done(m.id, clean(m.text), m.lang);
    else if (m.type === "error") {
      if (m.op === "load") { A.prefSet("loading", ""); wState = "error"; wErr = /fetch|network/i.test(m.message) ? "brak internetu" : m.message; refresh(); }
      else done(m.id, null);
    } else if (m.type === "warn") console.warn(m.message);
  }

  // następny fragment do rozpoznania: od najstarszego wykładu; w trybie „po zakończeniu” pomija trwające nagranie
  function nextJob() {
    const list = [...lecs.values()].sort((a, b) => a.created - b.created);
    for (const L of list) {
      if (L.live && cfg.mode === "after") continue;
      const s = L.segs.find((x) => x.st === "wait");
      if (s) return { L, s };
    }
    return null;
  }

  function pump() {
    const job = busy ? null : nextJob();
    A.keepAwake(!!(busy || job));
    if (!job) return;
    if (wState !== "ready") { if (wState === "off" && !noAuto) loadModel(); return; }
    const { L, s } = job;
    busy = { lec: L.id, i: s.i };
    const pcm = readPcm(L.id, s.s0, s.s1 - s.s0);
    let lang = L.lang, hint = null;
    if (lang === "auto") {
      hint = L.segs.filter((x) => x.i < s.i && x.lang).pop()?.lang || null;
      if (hint && pcm.length < 6 * SR) lang = hint; // krótki fragment – za mało, by pewnie rozpoznać język
    }
    worker.postMessage({ type: "run", id: L.id + "|" + s.i, pcm, lang, hint }, [pcm.buffer]);
  }

  async function done(id, text, lang) {
    const [lid, si] = id.split("|");
    busy = null;
    const L = lecs.get(lid);
    const s = L && L.segs.find((x) => x.i === +si);
    if (s) {
      s.text = text || "";
      s.st = text === null ? "err" : "ok";
      if (lang) s.lang = lang;
      await saveLec(L);
      paintSeg(L, s);
      if (!L.live && !pendingOf(L)) compress(L);
    }
    refreshLight();
    pump();
  }

  // po transkrypcji surowe nagranie → m4a (ok. 7 razy mniej miejsca)
  function compress(L) {
    if (L.audio !== "pcm") return;
    A.compress(L.id, cb((ok) => { if (ok) { L.audio = "m4a"; saveLec(L); } }));
  }

  function readPcm(id, from, n) {
    const bin = atob(A.pcmRead(id, from, n));
    const f = new Float32Array(bin.length >> 1);
    for (let k = 0; k < f.length; k++) {
      let v = bin.charCodeAt(2 * k) | (bin.charCodeAt(2 * k + 1) << 8);
      if (v > 32767) v -= 65536;
      f[k] = v / 32768;
    }
    return f;
  }

  // usuwa typowe „halucynacje” Whispera i zapętlone zdania
  function clean(t) {
    t = (t || "").replace(/\s+/g, " ").trim();
    const low = t.toLowerCase();
    if (t.length < 90 && JUNK.some((j) => low.includes(j))) return "";
    if (!/\p{L}{2}/u.test(t)) return "";
    const out = [];
    for (const p of t.split(/(?<=[.!?…])\s+/)) if (!out.length || out[out.length - 1].toLowerCase() !== p.toLowerCase()) out.push(p);
    return out.join(" ");
  }

  // ---------- nagrywanie (usługa Androida) ----------
  let rec = null, wantStart = false;
  const state = () => { try { return JSON.parse(A.recState()); } catch { return { running: false }; } };

  function startRec() {
    if (rec) return show("lec", rec.L.id);
    if (!A.hasMic()) { wantStart = true; A.askMic(); return; }
    const id = "w" + Date.now().toString(36);
    if (!A.recStart(id)) return snack("Nie udało się uruchomić nagrywania");
    A.vibrate(30);
    const L = { id, title: "Wykład " + new Date().toLocaleDateString("pl-PL", { day: "numeric", month: "long" }), created: Date.now(),
      dur: 0, lang: cfg.lang, model: cfg.model, segs: [], live: true, cut: 0, audio: "pcm" };
    lecs.set(id, L);
    saveLec(L);
    attach(L);
    if (cfg.mode === "live") loadModel();
    show("lec", id);
  }
  window.__perm = (ok) => {
    if (ok && wantStart) startRec();
    else if (!ok) snack("Bez dostępu do mikrofonu nie da się nagrywać");
    wantStart = false;
  };

  // podłącza widok do nagrania (także po ponownym otwarciu aplikacji w trakcie nagrywania)
  function attach(L) {
    rec = { L, buf: new Float32Array(SR * 40), len: 0, wave: [], level: 0, paused: false, last: 0 };
    tick();
  }

  function append(x) {
    const r = rec;
    if (r.len + x.length > r.buf.length) {
      const b = new Float32Array(Math.max(r.buf.length * 2, r.len + x.length));
      b.set(r.buf.subarray(0, r.len)); r.buf = b;
    }
    r.buf.set(x, r.len); r.len += x.length;
  }

  function tick() {
    if (!rec) return;
    const r = rec, L = r.L, st = state();
    const avail = A.pcmSize(L.id);
    let pos = L.cut + r.len;
    while (pos < avail) {
      const x = readPcm(L.id, pos, Math.min(avail - pos, 10 * SR));
      if (!x.length) break;
      append(x); pos += x.length;
    }
    while (r.len >= CUT_MAX * SR) cut(false);
    const live = st.running && st.id === L.id;
    r.level = live ? st.level : 0;
    r.paused = live && st.paused;
    L.dur = (L.cut + r.len) / SR;
    if (!live) return finish(st.error);
    paintLive();
    clearTimeout(r.timer);
    r.timer = setTimeout(tick, document.hidden ? 1000 : 100);
  }

  // tnie bufor w najcichszym miejscu między CUT_MIN a CUT_MAX (albo wszystko na końcu nagrania)
  function cut(final) {
    const r = rec, L = r.L;
    let at = r.len;
    if (!final) {
      const fr = SR / 10, to = Math.min(r.len, CUT_MAX * SR) - fr;
      let best = Infinity;
      for (let s = CUT_MIN * SR; s <= to; s += fr) {
        let e = 0;
        for (let k = s; k < s + fr; k++) e += r.buf[k] * r.buf[k];
        if (e < best) { best = e; at = s + fr / 2; }
      }
    }
    if (at < SR * 0.3) { L.cut += r.len; r.len = 0; return; }
    let e = 0;
    for (let k = 0; k < at; k++) e += r.buf[k] * r.buf[k];
    const quiet = Math.sqrt(e / at) < SILENT;
    const s = { i: L.segs.length, s0: L.cut, s1: L.cut + at, st: quiet ? "ok" : "wait", text: "" };
    L.segs.push(s);
    L.cut += at;
    r.buf.copyWithin(0, at, r.len); r.len -= at;
    saveLec(L);
    if (!quiet) { paintSeg(L, s); pump(); }
  }

  function pauseRec() {
    if (!rec) return;
    A.recPause(!rec.paused);
    A.vibrate(15);
  }
  function stopRec() {
    if (!rec) return;
    A.recStop();
    A.vibrate(30);
  }
  async function finish(error) {
    const r = rec;
    clearTimeout(r.timer);
    if (r.len) cut(true);
    r.L.live = false;
    r.L.dur = r.L.cut / SR;
    rec = null;
    await saveLec(r.L);
    if (error) snack("Nagrywanie przerwane: " + error);
    if (!pendingOf(r.L)) compress(r.L);
    render();
    pump();
  }

  // ---------- eksport ----------
  const RU = "абвгдеёжзийклмнопрстуфхцчшщъыьэюя".split(""), RL = "a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya".split(" ");
  const ascii = (t) => t.replace(/[а-яё]/gi, (c) => { const l = RL[RU.indexOf(c.toLowerCase())]; return c === c.toLowerCase() ? l : l.charAt(0).toUpperCase() + l.slice(1); })
    .replace(/ł/g, "l").replace(/Ł/g, "L").normalize("NFD").replace(/[^\x20-\x7e]/g, "");
  const fileName = (L, ext) => (ascii(L.title || "").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "wyklad") + "." + ext;
  const paragraphs = (L) => L.segs.filter((s) => s.text);
  const toB64 = (u) => { let s = ""; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode.apply(null, u.subarray(k, k + 32768)); return btoa(s); };

  let jspdfP;
  const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const b64url = async (url) => toB64(new Uint8Array(await (await fetch(url)).arrayBuffer()));
  const pdfLib = () => jspdfP || (jspdfP = Promise.all([loadScript("lib/jspdf.umd.min.js"), b64url("lib/PT_Sans-Web-Regular.ttf"), b64url("lib/PT_Sans-Web-Bold.ttf")]).then(([, r, b]) => ({ r, b })));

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
    doc.text(new Date(L.created).toLocaleString("pl-PL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }) + "   ·   " + clock(L.dur) + "   ·   " + LANG_LONG[L.lang || "auto"], M, y); y += 4;
    doc.setDrawColor(200); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 8;
    const ps = paragraphs(L);
    if (!ps.length) { doc.setTextColor(120); doc.setFontSize(11); doc.text("Brak rozpoznanego tekstu.", M, y); }
    for (const s of ps) {
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(s.text, TW);
      if (y + LH > BOTTOM) { doc.addPage(); y = M + 2; }
      doc.setFontSize(8.5); doc.setTextColor(150); doc.text(clock(s.s0 / SR), M, y);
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
      doc.text(L.title.length > 70 ? L.title.slice(0, 68) + "…" : L.title, M, H - 10);
      doc.text(p + " / " + n, W - M, H - 10, { align: "right" });
    }
    return new Uint8Array(doc.output("arraybuffer"));
  }

  const saved = {}; // id|typ → content:// (żeby „Udostępnij” nie zapisywał drugi raz)
  async function savePDF(L, then) {
    const key = L.id + "|pdf|" + L.rev;
    if (!saved[key]) {
      const uri = A.saveFile(fileName(L, "pdf"), "application/pdf", toB64(await makePDF(L)));
      if (!uri) return snack("Nie udało się zapisać PDF");
      saved[key] = uri;
    }
    then(saved[key]);
  }
  function saveTXT(L) {
    const t = L.title + "\n" + dateStr(L.created) + " · " + clock(L.dur) + "\n\n" + paragraphs(L).map((s) => "[" + clock(s.s0 / SR) + "] " + s.text).join("\n\n") + "\n";
    const uri = A.saveFile(fileName(L, "txt"), "text/plain", toB64(new TextEncoder().encode(t)));
    uri ? snack("Zapisano tekst w Pobrane › Wykłady", "Otwórz", () => A.openUri(uri, "text/plain")) : snack("Nie udało się zapisać tekstu");
  }
  function saveAudio(L, btn) {
    btn.disabled = true;
    snack("Zapisuję nagranie…");
    A.exportAudio(L.id, fileName(L, "m4a"), cb((uri) => {
      btn.disabled = false;
      uri ? snack("Zapisano nagranie w Pobrane › Wykłady", "Otwórz", () => A.openUri(uri, "audio/mp4")) : snack("Nie udało się zapisać nagrania");
    }));
  }

  async function removeLec(L) {
    if (!(await ask("Usunąć wykład?", `„${esc(L.title)}” zniknie razem z nagraniem. Zapisane PDF w Pobranych zostaną.`, "Usuń"))) return;
    if (busy && busy.lec === L.id) resetWorker();
    lecs.delete(L.id);
    await tx("readwrite", (o) => o.delete(L.id));
    A.pcmDelete(L.id);
    show("home");
    snack("Usunięto wykład");
    pump();
  }

  // ---------- ikony (jeden zestaw, kreska 1,75) ----------
  const ic = (d, fill) => `<svg viewBox="0 0 24 24" aria-hidden="true"${fill ? ' class="f"' : ""}>${d}</svg>`;
  const I = {
    mic: ic('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'),
    back: ic('<path d="M20 12H5M11 6l-6 6 6 6"/>'),
    gear: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
    pause: ic('<rect x="6.5" y="5" width="3.5" height="14" rx="1"/><rect x="14" y="5" width="3.5" height="14" rx="1"/>', 1),
    play: ic('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>', 1),
    stop: ic('<rect x="6" y="6" width="12" height="12" rx="2.5"/>', 1),
    save: ic('<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'),
    share: ic('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>'),
    more: ic('<circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/>', 1),
    doc: ic('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
    wave: ic('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>'),
    trash: ic('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>'),
    check: ic('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
    cloud: ic('<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.5A3.75 3.75 0 0 1 17.25 18zM12 11v6M9.5 14.5 12 17l2.5-2.5"/>'),
  };

  // ---------- widoki ----------
  const app = $("#app");
  let view = "home", cur = null;

  function show(v, id) {
    view = v; cur = id || null;
    closeMenu();
    render(true);
    scrollTo(0, 0);
  }
  window.__back = () => {
    if ($(".scrim")) { $(".scrim").click(); return true; }
    if ($(".menu")) { closeMenu(); return true; }
    if (view !== "home") { show("home"); return true; }
    return false;
  };

  const refresh = () => render(false);
  // po zmianie w kolejce: nie przebudowuj widoku, który ktoś właśnie edytuje
  function refreshLight() {
    if (view === "home") return render(false);
    if (view === "lec") paintStatus();
  }

  function render(enter) {
    if (view === "lec" && !lecs.get(cur)) view = "home";
    const html = view === "lec" ? lecHTML(lecs.get(cur)) : view === "set" ? setHTML() : homeHTML();
    app.innerHTML = html;
    app.classList.toggle("enter", !!enter);
    if (view === "home") bindHome();
    else if (view === "lec") bindLec(lecs.get(cur));
    else bindSet();
  }

  // --- start ---
  function modelCard() {
    const M = MODELS[cfg.model], has = localStorage.getItem("wy:ok:" + cfg.model);
    if (wState === "off" && noAuto && nextJob()) return `<section class="card note"><div class="ntext"><b>Rozpoznawanie wstrzymane</b><span>Po błędzie model nie wczytuje się sam. Model: „${M.name}”</span></div>
      <button class="btn tonal" id="prep">Wznów</button></section>`;
    if (wState === "ready" || (wState === "off" && has)) return "";
    if (wState === "loading") return `<section class="card note"><div class="ntext"><b>Pobieram model „${M.name}”</b><span id="mprog">${Math.round(wProg * 100)}% z ${M.size}</span></div>
      <div class="lin"><i id="mbar" style="transform:scaleX(${wProg})"></i></div></section>`;
    if (wState === "error") return `<section class="card note err"><div class="ntext"><b>Model się nie wczytał</b><span>${esc(wErr)}</span></div>
      ${tooBig(cfg.model) ? `<button class="btn tonal" id="tomodel">Zmień model</button>` : `<button class="btn tonal" id="retry">Spróbuj ponownie</button>`}</section>`;
    return `<section class="card note"><div class="ntext"><b>Model mowy do pobrania</b><span>Jednorazowo ${M.size}, potem działa bez internetu</span></div>
      <button class="btn tonal" id="prep">${I.cloud}Pobierz</button></section>`;
  }

  function rowHTML(L) {
    const d = new Date(L.created), p = pendingOf(L);
    const trail = L.live ? `<span class="live-tag"><i class="dot"></i>${rec && rec.paused ? "Pauza" : "Nagrywa"}</span>`
      : p ? `<span class="pend" title="Fragmenty czekające na tekst">${p}</span>` : "";
    return `<li><button class="row" data-open="${L.id}">
      <span class="date"><b>${d.getDate()}</b>${d.toLocaleDateString("pl-PL", { month: "short" }).replace(".", "")}</span>
      <span class="rtxt"><span class="rt">${esc(L.title)}</span><span class="rs">${clock(L.dur)} · ${LANGS[L.lang] === "Auto" ? "PL / EN / RU" : LANG_LONG[L.lang]}</span></span>
      ${trail}</button></li>`;
  }

  const EMPTY_ART = `<svg class="art" viewBox="0 0 240 150" aria-hidden="true">
    <rect x="28" y="8" width="184" height="134" rx="14" class="a-page"/>
    <path d="M76 8v134" class="a-margin"/>
    <g class="a-time" text-anchor="end"><text x="68" y="40">0:00</text><text x="68" y="76">0:28</text><text x="68" y="112">0:55</text></g>
    <g class="a-line"><path d="M88 36h104M88 48h84"/><path d="M88 72h96M88 84h104"/><path d="M88 108h56"/></g>
    <rect x="150" y="102" width="2.5" height="12" rx="1" class="a-caret"/></svg>`;

  function homeHTML() {
    const list = [...lecs.values()].sort((a, b) => b.created - a.created);
    return `<header class="bar big"><h1>Wykłady</h1><button class="icb" id="toset" aria-label="Ustawienia">${I.gear}</button></header>
      <main class="page">
      ${modelCard()}
      <section class="langbox"><span class="lbl">Język wykładu</span>
        <div class="segm" role="radiogroup" aria-label="Język wykładu">${Object.entries(LANGS).map(([k, v]) =>
          `<button role="radio" aria-checked="${cfg.lang === k}" data-lang="${k}">${cfg.lang === k ? I.check : ""}${v}</button>`).join("")}</div>
        <span class="hint">${cfg.lang === "auto" ? "Rozpozna polski, angielski i rosyjski, także gdy się mieszają" : "Cały wykład po " + { pl: "polsku", en: "angielsku", ru: "rosyjsku" }[cfg.lang]}</span>
      </section>
      ${list.length ? `<h2 class="sub">Nagrania</h2><ul class="list">${list.map(rowHTML).join("")}</ul>`
        : `<section class="empty">${EMPTY_ART}<h2>Nagraj pierwszy wykład</h2><p>Tekst powstaje na telefonie, bez internetu. Po wykładzie zapiszesz go jako PDF</p></section>`}
      </main>
      <button class="fab ${rec ? "on" : ""}" id="rec">${rec ? `<i class="dot"></i>Wróć do nagrania` : I.mic + "Nagrywaj"}</button>`;
  }
  function bindHome() {
    $("#rec").onclick = startRec;
    $("#toset").onclick = () => show("set");
    $$("[data-lang]").forEach((b) => (b.onclick = () => { cfg.lang = b.dataset.lang; saveCfg(); refresh(); }));
    $$("[data-open]").forEach((b) => (b.onclick = () => show("lec", b.dataset.open)));
    $("#prep") && ($("#prep").onclick = () => { loadModel(); pump(); });
    $("#retry") && ($("#retry").onclick = retry);
    $("#tomodel") && ($("#tomodel").onclick = () => { resetWorker(); show("set"); });
  }

  // --- wykład ---
  function segHTML(s) {
    const body = s.st === "wait" ? `<span class="wait">${queueWord(s)}</span>` : s.st === "err" ? `<span class="wait">nie udało się rozpoznać</span>` : esc(s.text);
    return `<p class="seg" data-i="${s.i}"><time>${clock(s.s0 / SR)}</time><span class="tx"${s.st === "ok" ? ' contenteditable="true" spellcheck="false"' : ""}>${body}</span></p>`;
  }
  function queueWord(s) {
    if (busy && busy.i === s.i && busy.lec === cur) return "rozpoznaję…";
    const L = lecs.get(cur);
    if (L && L.live && cfg.mode === "after") return "tekst po zakończeniu";
    if (wState === "off" && noAuto) return "wstrzymane";
    return wState === "error" ? "czeka na model" : "w kolejce";
  }
  const visibleSegs = (L) => L.segs.filter((s) => s.st !== "ok" || s.text);

  function statusHTML(L) {
    const n = pendingOf(L), total = L.segs.filter((s) => s.st !== "ok" || s.text).length;
    if (!n) return "";
    if (wState === "error") return `<div class="status err">Model się nie wczytał: ${esc(wErr)} ${tooBig(cfg.model) ? "" : `<button class="btn text" id="retry2">Ponów</button>`}</div>`;
    if (wState === "off" && noAuto) return `<div class="status err">Rozpoznawanie wstrzymane po błędzie <button class="btn text" id="resume">Wznów</button></div>`;
    if (wState === "loading") return `<div class="status">Pobieram model… ${Math.round(wProg * 100)}%<div class="lin"><i id="mbar" style="transform:scaleX(${wProg})"></i></div></div>`;
    if (L.live && cfg.mode === "after") return `<div class="status">Tekst powstanie po zakończeniu nagrania</div>`;
    const doneN = total - n;
    return `<div class="status">Rozpoznaję tekst · ${doneN} z ${total}<div class="lin"><i style="transform:scaleX(${total ? doneN / total : 0})"></i></div></div>`;
  }

  function lecHTML(L) {
    const live = rec && rec.L === L, segs = visibleSegs(L);
    const head = `<header class="bar"><button class="icb" id="back" aria-label="Wstecz">${I.back}</button>
      <h1 class="ttl" id="ttl" contenteditable="true" spellcheck="false">${esc(L.title)}</h1>
      ${live ? "" : `<button class="icb" id="more" aria-label="Więcej">${I.more}</button>`}</header>`;
    const sheet = `<section class="sheet" id="sheet">${segs.map(segHTML).join("") ||
      `<p class="sempty">${live ? "Tekst pojawi się tu co około pół minuty" : "Brak rozpoznanego tekstu"}</p>`}</section>`;
    if (live) {
      return head + `<main class="page live">
        <section class="stage">
          <div class="rstate" id="rstate"><i class="dot"></i><span>${rec.paused ? "Pauza" : "Nagrywanie"}</span><span class="sep">·</span>${LANGS[L.lang] === "Auto" ? "PL / EN / RU" : LANG_LONG[L.lang]}</div>
          <div class="clock" id="clk">${clock(L.dur)}</div>
          <canvas class="wave" id="wave" aria-hidden="true"></canvas>
          <p class="safe">Możesz zablokować ekran – nagrywanie trwa dalej</p>
        </section>
        <div id="status">${statusHTML(L)}</div>
        ${sheet}</main>
        <div class="dock"><button class="btn tonal big" id="pause">${rec.paused ? I.play + "Wznów" : I.pause + "Pauza"}</button>
          <button class="btn danger big" id="stop">${I.stop}Zakończ</button></div>`;
    }
    return head + `<main class="page">
      <p class="meta">${dateStr(L.created)} · ${clock(L.dur)} · ${LANG_LONG[L.lang]}</p>
      <div id="status">${statusHTML(L)}</div>
      <div class="acts"><button class="btn filled" id="pdf">${I.save}Zapisz PDF</button><button class="btn tonal" id="share">${I.share}Udostępnij</button></div>
      <div class="chips"><button class="chip" id="txt">${I.doc}Tekst</button>${L.audio ? `<button class="chip" id="aud">${I.wave}Nagranie</button>` : ""}</div>
      ${sheet}</main>`;
  }

  function bindLec(L) {
    $("#back").onclick = () => show("home");
    const ttl = $("#ttl");
    ttl.onblur = () => { const t = ttl.textContent.replace(/\s+/g, " ").trim(); if (t && t !== L.title) { L.title = t; L.rev = (L.rev || 0) + 1; saveLec(L); } else ttl.textContent = L.title; };
    ttl.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); ttl.blur(); } };
    bindSegs(L);
    bindStatus();
    if (rec && rec.L === L) {
      $("#pause").onclick = pauseRec;
      $("#stop").onclick = stopRec;
      paintLive(true);
      return;
    }
    const busyBtn = async (btn, fn) => { btn.disabled = true; try { await fn(); } finally { btn.disabled = false; } };
    $("#pdf").onclick = (e) => busyBtn(e.currentTarget, () => savePDF(L, (uri) => snack("Zapisano PDF w Pobrane › Wykłady", "Otwórz", () => A.openUri(uri, "application/pdf"))));
    $("#share").onclick = (e) => busyBtn(e.currentTarget, () => savePDF(L, (uri) => A.shareUri(uri, "application/pdf", L.title)));
    $("#txt").onclick = () => saveTXT(L);
    $("#aud") && ($("#aud").onclick = (e) => saveAudio(L, e.currentTarget));
    $("#more").onclick = (e) => openMenu(e.currentTarget, [[I.trash + "Usuń wykład", () => removeLec(L), "danger"]]);
  }
  function bindStatus() {
    $("#retry2") && ($("#retry2").onclick = retry);
    $("#resume") && ($("#resume").onclick = () => { loadModel(); pump(); });
  }
  function bindSegs(L) {
    $$(".seg .tx[contenteditable]").forEach((el) => {
      el.onblur = () => {
        const s = L.segs.find((x) => x.i === +el.parentNode.dataset.i);
        const t = el.textContent.replace(/\s+/g, " ").trim();
        if (s && t !== s.text) { s.text = t; L.rev = (L.rev || 0) + 1; saveLec(L); }
      };
    });
  }
  function paintStatus() {
    const L = lecs.get(cur), box = $("#status");
    if (!L || !box) return;
    box.innerHTML = statusHTML(L);
    bindStatus();
    $$(".seg .wait").forEach((w) => { const s = L.segs.find((x) => x.i === +w.closest(".seg").dataset.i); if (s && s.st === "wait") w.textContent = queueWord(s); });
  }
  function paintSeg(L, s) {
    if (view !== "lec" || cur !== L.id) return refreshLight();
    const box = $("#sheet");
    if (!box) return;
    const old = box.querySelector(`.seg[data-i="${s.i}"]`);
    if (s.st === "ok" && !s.text) { old && old.remove(); paintStatus(); return; }
    const tmp = document.createElement("div");
    tmp.innerHTML = segHTML(s);
    const el = tmp.firstChild;
    if (old) { if (!old.contains(document.activeElement)) old.replaceWith(el); }
    else {
      box.querySelector(".sempty")?.remove();
      const atEnd = innerHeight + scrollY >= document.body.scrollHeight - 120;
      box.appendChild(el);
      if (atEnd && rec && rec.L === L) scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    }
    bindSegs(L);
    paintStatus();
  }
  function paintProgress() {
    const b = $("#mbar"), p = $("#mprog");
    if (b) b.style.transform = `scaleX(${wProg})`;
    if (p) p.textContent = `${Math.round(wProg * 100)}% z ${MODELS[cfg.model].size}`;
    if (!b && view === "lec") paintStatus();
  }

  // zegar, stan i fala na żywo
  let lastPaused = null;
  function paintLive(first) {
    if (view !== "lec" || !rec || cur !== rec.L.id) return;
    const r = rec;
    const now = performance.now();
    if (now - r.last >= 90 || first) {
      r.last = now;
      r.wave.push(r.paused ? 0 : r.level);
      if (r.wave.length > 400) r.wave.splice(0, r.wave.length - 400);
    }
    const clk = $("#clk");
    if (clk) clk.textContent = clock(r.L.dur);
    if (lastPaused !== r.paused || first) {
      lastPaused = r.paused;
      const st = $("#rstate");
      if (st) { st.classList.toggle("paused", r.paused); st.children[1].textContent = r.paused ? "Pauza" : "Nagrywanie"; }
      const pb = $("#pause");
      if (pb) pb.innerHTML = r.paused ? I.play + "Wznów" : I.pause + "Pauza";
    }
    if (!document.hidden) drawWave();
  }
  function drawWave() {
    const c = $("#wave");
    if (!c || !rec) return;
    const dpr = devicePixelRatio || 1, w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const g = c.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const cs = getComputedStyle(document.documentElement);
    const on = cs.getPropertyValue("--p").trim(), off = cs.getPropertyValue("--olv").trim();
    const step = 6, bw = 3, n = Math.floor(w / step), data = rec.wave.slice(-n);
    const pad = n - data.length;
    for (let k = 0; k < n; k++) {
      const v = k < pad ? 0 : data[k - pad];
      const bh = Math.max(3, Math.min(h, Math.sqrt(v) * h * 1.1));
      g.fillStyle = k < pad ? off : on;
      g.globalAlpha = k < pad ? 1 : 0.35 + 0.65 * ((k - pad) / Math.max(1, data.length - 1));
      const x = k * step + (step - bw) / 2, y = (h - bh) / 2;
      g.beginPath(); g.roundRect(x, y, bw, bh, bw / 2); g.fill();
    }
    g.globalAlpha = 1;
  }

  // --- ustawienia ---
  function setHTML() {
    const recB = A.recBytes();
    const big = Object.fromEntries(Object.keys(MODELS).map((k) => [k, tooBig(k)]));
    return `<header class="bar"><button class="icb" id="back" aria-label="Wstecz">${I.back}</button><h1>Ustawienia</h1></header>
      <main class="page set">
      <h2 class="sub">Kiedy rozpoznawać tekst</h2>
      <div class="segm wide" role="radiogroup">${[["live", "Na bieżąco"], ["after", "Po zakończeniu"]].map(([k, v]) =>
        `<button role="radio" aria-checked="${cfg.mode === k}" data-mode="${k}">${cfg.mode === k ? I.check : ""}${v}</button>`).join("")}</div>
      <p class="hint">${cfg.mode === "live" ? "Tekst rośnie w trakcie wykładu, także przy zgaszonym ekranie. Zużywa więcej baterii" : "W trakcie wykładu tylko nagrywanie. Tekst powstaje po naciśnięciu Zakończ"}</p>

      <h2 class="sub">Model rozpoznawania mowy</h2>
      <div class="group">${Object.entries(MODELS).map(([k, M]) => `
        <button class="opt" role="radio" aria-checked="${cfg.model === k}" data-model="${k}"${big[k] ? " disabled" : ""}><span class="radio"></span>
          <span class="otxt"><span class="ot">${M.name}<span class="osz">${M.size}${localStorage.getItem("wy:ok:" + k) ? " · pobrany" : ""}</span></span><span class="os">${big[k] || M.hint}</span></span></button>`).join("")}
      </div>

      <h2 class="sub">Wydajność</h2>
      <div class="group"><label class="opt sw"><span class="otxt"><span class="ot">Karta graficzna</span><span class="os">Szybciej, jeśli telefon obsługuje WebGPU. Wyłącz, gdy model się nie wczytuje</span></span>
        <input type="checkbox" id="gpu" ${cfg.gpu ? "checked" : ""}><span class="track"><span class="thumb"></span></span></label></div>
      ${wState === "ready" ? `<p class="hint">Teraz liczy: ${wDevice === "webgpu" ? "karta graficzna" : "procesor"}</p>` : ""}

      <h2 class="sub">Pamięć</h2>
      <div class="group"><div class="opt static"><span class="otxt"><span class="ot">Nagrania</span><span class="os">${mb(recB)}</span></span></div>
        <div class="opt static"><span class="otxt"><span class="ot">Modele mowy</span><span class="os" id="msz">…</span></span>
          <button class="btn text" id="clr">Usuń</button></div></div>
      <p class="hint">Wszystko zostaje na telefonie. Internet jest potrzebny tylko raz, do pobrania modelu</p>
      </main>`;
  }
  function bindSet() {
    $("#back").onclick = () => show("home");
    const busyNow = () => (rec || busy || nextJob()) && (snack("Poczekaj, aż skończy się nagrywanie i rozpoznawanie tekstu"), true);
    $$("[data-mode]").forEach((b) => (b.onclick = () => { cfg.mode = b.dataset.mode; saveCfg(); refresh(); pump(); }));
    $$("[data-model]").forEach((b) => (b.onclick = () => {
      if (cfg.model === b.dataset.model || busyNow()) return;
      cfg.model = b.dataset.model; saveCfg(); resetWorker(); refresh();
    }));
    $("#gpu").onchange = (e) => { cfg.gpu = e.target.checked; saveCfg(); if (!busy && !rec) resetWorker(); };
    caches.keys().then(async (ks) => {
      let s = 0;
      for (const k of ks) if (k.includes("transformers")) for (const r of await (await caches.open(k)).keys()) s += +(await (await caches.open(k)).match(r))?.headers.get("content-length") || 0;
      const el = $("#msz"); if (el) el.textContent = s ? mb(s) : "brak";
    });
    $("#clr").onclick = async () => {
      if (busyNow()) return;
      if (!(await ask("Usunąć pobrane modele?", "Przy następnym nagraniu model pobierze się od nowa (potrzebny internet).", "Usuń"))) return;
      resetWorker();
      for (const k of await caches.keys()) if (k.includes("transformers")) await caches.delete(k);
      Object.keys(MODELS).forEach((k) => { localStorage.removeItem("wy:ok:" + k); localStorage.removeItem("wy:big:" + k); });
      refresh();
    };
  }

  // ---------- menu, okno dialogowe, komunikat ----------
  function openMenu(anchor, items) {
    closeMenu();
    const m = document.createElement("div");
    m.className = "menu";
    m.innerHTML = items.map(([t, , cls], k) => `<button data-k="${k}" class="${cls || ""}">${t}</button>`).join("");
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect();
    m.style.top = r.bottom + 4 + "px";
    m.style.right = innerWidth - r.right + 8 + "px";
    m.onclick = (e) => { const b = e.target.closest("button"); if (b) { closeMenu(); items[+b.dataset.k][1](); } };
    setTimeout(() => addEventListener("click", closeMenu, { once: true }), 0);
  }
  function closeMenu() { $(".menu")?.remove(); }

  function ask(title, text, yes, only) {
    return new Promise((ok) => {
      const s = document.createElement("div");
      s.className = "scrim";
      s.innerHTML = `<div class="dialog" role="alertdialog" aria-modal="true"><h2>${title}</h2><p>${text}</p>
        <div class="dact">${only ? "" : `<button class="btn text" data-v="0">Anuluj</button>`}<button class="btn text${only ? "" : " danger"}" data-v="1">${yes}</button></div></div>`;
      const end = (v) => { s.classList.add("out"); setTimeout(() => s.remove(), 160); ok(v); };
      s.onclick = (e) => { if (e.target === s) end(false); const b = e.target.closest("[data-v]"); if (b) end(b.dataset.v === "1"); };
      document.body.appendChild(s);
    });
  }

  let snackT;
  function snack(text, action, fn) {
    $(".snack")?.remove();
    clearTimeout(snackT);
    const s = document.createElement("div");
    s.className = "snack" + (rec && view === "lec" ? " up" : "");
    s.innerHTML = `<span>${esc(text)}</span>${action ? `<button>${action}</button>` : ""}`;
    if (action) s.querySelector("button").onclick = () => { s.remove(); fn(); };
    document.body.appendChild(s);
    snackT = setTimeout(() => s.remove(), action ? 6000 : 3500);
  }
  window.__toast = snack;

  // ---------- start ----------
  // proces strony padł (Android odbudował widok z ?crash=N, N = awarie w ciągu 3 minut)
  function afterCrash() {
    const m = /[?&]crash=(\d+)/.exec(location.search);
    const k = A.prefGet("loading");
    A.prefSet("loading", "");
    if (!m) return;
    history.replaceState(null, "", location.pathname);
    noAuto = true;
    // który model był za duży: zapisany znacznik, a bez niego – wybrany, jeśli nie jest najmniejszy
    const bad = MODELS[k] ? k : cfg.model !== "base" ? cfg.model : "";
    if (!bad) return snack("Aplikacja wznowiła działanie po błędzie");
    localStorage.setItem("wy:big:" + bad, "1");
    localStorage.removeItem("wy:ok:" + bad);
    if (cfg.model === bad || +m[1] >= 2) { cfg.model = bad === "turbo" && +m[1] < 2 ? "small" : "base"; saveCfg(); }
    ask(`Model „${MODELS[bad].name}” jest za duży`, `Telefonowi zabrakło pamięci przy jego wczytywaniu. Wybrany jest teraz model „${MODELS[cfg.model].name}”. Nagrania i tekst są bezpieczne – rozpoznawanie wznowisz przyciskiem.`, "OK", true);
  }

  // raport błędu z części Androida (z poprzedniego uruchomienia)
  function crashReport() {
    const t = A.crashLog();
    if (!t) return;
    ask("Wcześniej wystąpił błąd", "Skopiuj raport i wklej go w rozmowie z Claude – pomoże znaleźć przyczynę.", "Kopiuj raport", true).then((ok) => {
      if (ok) { A.copyText(t); snack("Skopiowano raport błędu"); }
    });
  }

  // 1.1: duży model w wersji 4-bitowej – usuń pliki poprzedniej (fp16, ponad 1 GB), jeśli zostały
  async function migrate() {
    if (localStorage.getItem("wy:v") === "2") return;
    for (const k of await caches.keys()) {
      if (!k.includes("transformers")) continue;
      const c = await caches.open(k);
      for (const r of await c.keys()) if (r.url.includes("whisper-large-v3-turbo") && !/_q4\.onnx/.test(r.url)) await c.delete(r);
    }
    localStorage.removeItem("wy:ok:turbo");
    localStorage.setItem("wy:v", "2");
  }

  async function init() {
    applyTheme();
    try { afterCrash(); } catch (e) { console.error(e); }
    try { crashReport(); } catch (e) { console.error(e); }
    migrate().catch(() => {});
    for (const L of (await tx("readonly", (o) => o.getAll())) || []) lecs.set(L.id, L);
    const st = state();
    for (const L of lecs.values()) {
      for (const s of L.segs) if (s.st === "err") s.st = "wait"; // ponów nieudane po restarcie
      if (L.live) {
        if (!rec) attach(L); // trwa nagrywanie albo skończyło się przy zamkniętej aplikacji – tick() to rozpozna
        else L.live = false;
      }
    }
    if (st.running && rec) view = "lec", cur = rec.L.id;
    render(true);
    pump();
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && rec) tick(); });
  window.__wy = { lecs, cfg, state: () => ({ wState, wDevice, busy, rec: !!rec }), clean, makePDF };
  init();
})();
