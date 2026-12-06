# Wykłady

Nagrywanie wykładów z transkrypcją **na urządzeniu** (Whisper w przeglądarce) i pobieraniem **PDF**. Osobna aplikacja (PWA), niezależna od Slovo.

- Nagrywanie mikrofonu; dźwięk co ~20–28 s cięty w ciszy i rozpoznawany w tle (Web Worker, `worker.js`).
- Język: Wykryj sam (PL / EN / RU, osobno dla każdego fragmentu), albo na stałe polski, angielski lub rosyjski.
- Modele (Hugging Face, `onnx-community/whisper-*`): Szybki = base, Dokładny = small, Najdokładniejszy = large-v3-turbo. WebGPU, jeśli jest; inaczej WASM (q8).
- Wszystko w IndexedDB „wyklady”: wykłady (`lec`), fragmenty czekające na transkrypcję (`chunk` – po ponownym otwarciu transkrypcja kończy się sama), nagranie audio (`audio`).
- Eksport: PDF (jsPDF + PT Sans – polskie i rosyjskie litery), TXT, nagranie audio (webm/m4a). Tekst można poprawiać przed eksportem (kliknij akapit).

## Pliki

- `index.html` – CSS i szkielet, `app.js` – cała aplikacja, `worker.js` – model, `sw.js` – działanie bez internetu
- `lib/` – jsPDF 4.2.1 (MIT), PT Sans (OFL)
- transformers.js 4.3.2 (Apache-2.0) i silnik ONNX (`onnxruntime-web` wasm) pobierają się z jsDelivr, modele z Hugging Face – za pierwszym razem, potem z pamięci przeglądarki.

## Uruchomienie

Wystarczy dowolny serwer statyczny (mikrofon i service worker wymagają HTTPS albo `localhost`):

```sh
cd wyklady && python3 -m http.server 8000   # http://localhost:8000
```

Na GitHub Pages: wrzuć zawartość katalogu do repozytorium i włącz Pages.
