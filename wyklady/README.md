# Wykłady (Android)

Nagrywanie wykładów z transkrypcją **na telefonie** (Whisper, bez internetu po pobraniu modelu) i zapisem tekstu do **PDF**. Tylko Android (10+).

- Nagrywa usługa Androida (`RecService`): mikrofon 16 kHz mono → plik PCM, także przy zablokowanym ekranie (powiadomienie z Pauzą i Zakończ).
- Strona (`www/`) w WebView czyta nagranie przez most `window.Android`, tnie je w ciszy na fragmenty ~20–28 s i rozpoznaje w Web Workerze (`worker.js`, transformers.js + ONNX Runtime z wątkami WASM; WebGPU, jeśli jest).
- Tryb transkrypcji (Ustawienia): **na bieżąco** albo **po zakończeniu**.
- Język: Auto (PL / EN / RU, osobno dla każdego fragmentu, z bezwładnością) albo jeden na stałe.
- Modele `onnx-community/whisper-{base,small,large-v3-turbo}` pobierają się raz z Hugging Face.
- Po transkrypcji nagranie jest kompresowane do m4a (AAC 32 kb/s). Eksport: PDF, TXT, m4a → `Pobrane/Wykłady` (MediaStore), Udostępnij.
- Wygląd: Material 3 / Material You – kolory z tapety (`Bridge.theme()`, Android 12+; starsze – zapasowa paleta), jasny/ciemny jak system.

## Pliki

- `www/` – `index.html` (CSS), `app.js`, `worker.js`, `lib/` (jsPDF, PT Sans do PDF)
- `java/pl/oskar/wyklady/` – `MainActivity` (WebView, zasoby pod `https://appassets.androidplatform.net/` z nagłówkami COOP/COEP), `Bridge` (most JS), `RecService` (nagrywanie)
- `android/` – manifest, zasoby, `apktool.yml` (wersja: `versionName`/`versionCode`)
- `build.sh` – buduje `build/Wyklady-Android-X.Y.apk`

## Budowanie

```sh
./build.sh
```

Bez Android SDK: apktool (zasoby, aapt2), klasy Androida 15 z Robolectric `android-all` do kompilacji, `dx` (dex), uber-apk-signer. transformers.js i ONNX Runtime pobierają się z npm przy budowaniu.

**Klucz podpisu NIE jest w repozytorium**: `signing/wyklady.jks` (alias `wyklady`) i hasło w `signing/HASLO.txt` (`haslo: …`). Każda kolejna wersja musi być podpisana tym samym kluczem, inaczej nie zainstaluje się jako aktualizacja.
