# Slovo – aplikacja do nauki rosyjskiego

Aplikacja Oskara Samusia (student UJ: rosjoznawstwo, studia eurazjatyckie) do nauki rosyjskiego z materiałów z zajęć.
Działa jako **APK na Androida** (pakiet `pl.oskar.rosyjski`) i jako **PWA na GitHub Pages** (repozytorium `334tonycash/Slovo`, płaska struktura plików).
Historia zmian: `BUILD.md` (jedna linia na wersję).

## Zasady pracy (obowiązują zawsze)

- Rozmawiamy **po polsku**.
- Każda dostawa = **nowa wersja**: `VERSION` w `www/app.js`, `versionName` i `versionCode` (+1) w `android/apktool.yml`, linia w `BUILD.md`.
- Dostarczamy **tylko dwa pliki**: `build/Slovo-Android-X.Y.apk` i `build/Slovo-GitHub.zip`.
- **Po każdej zmianie**: przetestuj aplikację (to, co zmienione, i czy nic się nie zepsuło), przejrzyj kod – usuń nieużywane fragmenty, popraw źle napisane, trzymaj kod zoptymalizowany.
- Gdy dodajesz funkcję, Oskar lubi najpierw odpowiedzieć na **pytania** (warianty do wyboru).
- Tłumaczenia, ćwiczenia, zdania i wyjaśnienia napisane przez Claude – **mówimy wprost, że są nasze**.
- **Nie dołączamy** tekstów chronionych prawem autorskim (np. artykułów prasowych) do aplikacji.
- Źródła newsów i ciekawostek: **tylko niezależne** – nigdy media sponsorowane przez Moskwę ani nieobiektywne (żadnych TASS, RIA, Interfax). Obecnie: Meduza, Radio Swoboda.
- Bez **automatycznego SRS** (Oskar sam decyduje, co powtarza).
- **Klikanie zamiast pisania** tam, gdzie się da (z opcją wpisywania).
- Podpowiedzi w ustawieniach: pod ikoną ⓘ jako krótkie punkty (`hi:` w grupach `SETPAGES`), nigdy luźny tekst.
- Ustawienia ogólne – tylko spod ikony koła zębatego.
- **GitHub – tylko najnowsza wersja:** każdą nową wersję wysyłamy **prosto na `main`** (bez PR, bez innych gałęzi). Na `main` zostają wyłącznie pliki najnowszej wersji: katalog główny = zawartość `build/pwa` (stare pliki PWA usuwamy), `src/` = źródła. Historia gita zostaje. Robocze gałęzie po scaleniu usuwamy.
- Wersja z GitHuba ma działać także na **iPhonie** (Safari → „Do ekranu początkowego”): bez mostków `window.Android*` wszystko musi mieć ścieżkę webową.
- Żadnych „meta” komentarzy w aplikacji (np. o materiałach, o tym co dodano) – takie uwagi tylko w rozmowie.

## Struktura

- `www/` – cała aplikacja webowa (wspólna dla Androida i PWA)
  - `app.js` – jeden IIFE; ustawienia w `SETPAGES`/`DEFAULTS`, `S` = scalone ustawienia, `store.get/set/del` (localStorage; `set/del` wołają `SYNC_HOOK` – synchronizacja z Google Drive)
  - `index.html` – cały CSS (jedna reguła na linię) + kolejność skryptów
  - `topics/*.js` – tematy (`Rosyjski.addTopic({...})`: `theory`, `words`, `exsets`, `drill`); Gramatyka: `gramatyka.js`, `imieslowy.js`, `krotka.js`, `rozkazujacy.js`…
  - `data/` – słownik, powiadomienia (`powiadomienia.js`), itp.
- `android/` – zdekompilowane APK (apktool + smali); `AndroidManifest.xml`, `res/`, `smali/`
- `native/src/pl/oskar/rosyjski/*.java` – mostki JS↔Android (`AndroidPick`, `AndroidNotif`, `AndroidSync`, `AndroidApp`, `AndroidHz`); kompilowane do smali (niżej)
- `pwa/` – ikony, strony prawne (polityka prywatności, warunki), szablon service workera
- `tools/` – `setup.sh` (narzędzia), `lint.sh`, `minify.js`, `eslintrc.json`
- `tests/` – testy Playwright (`tests/run.sh`)

## Budowanie

```sh
tools/setup.sh          # raz: apktool 2.12.1, uber-apk-signer 1.3.0, r8, terser, eslint, playwright → .tools/
./build.sh              # APK → build/Slovo-Android-X.Y.apk (wymaga signing/ – patrz niżej)
./build-pwa.sh          # PWA → build/Slovo-GitHub.zip
tools/lint.sh           # lint
tests/run.sh            # m_func.js + m_feat.js (albo: tests/run.sh gq.js v849.js …)
```

- **Klucz podpisu NIE jest w repozytorium.** Umieść go w `signing/slovo-release.jks` (alias `slovo`), a hasło w `signing/HASLO.txt` w linii `hasło (magazyn i klucz): …`. Zawsze podpisuj tym samym kluczem – inaczej aktualizacja na telefonie się nie zainstaluje (i wraca problem z Play Protect).
- targetSdk 35; `android:windowOptOutEdgeToEdgeEnforcement` w obu `styles.xml`. Bez uprawnień do dokładnych alarmów (przez nie Play Protect blokował aplikację).
- Kod natywny: `javac -source 8 -target 8 -cp <stubs.jar> -sourcepath native/stubs …` → `java -cp .tools/r8.jar com.android.tools.r8.D8 --min-api 21` → `apktool d` → skopiuj potrzebne pliki `.smali` do `android/smali/pl/oskar/rosyjski/`.
- Testy: serwery na porcie 8790 (`www/`) i 8771 (`android/assets/www/` – po `build.sh`). Zrzuty ekranu w `$QA_OUT` (domyślnie `/tmp/slovo-qa`).

## Ważne mechanizmy (skrót)

- Synchronizacja (Google Drive, `appDataFolder`, plik `slovo-sync.json`): `SYNC_CFG` w `app.js`. Gdy ustawiony klient „TVs and Limited Input devices” (`SYNC_CFG.tv`/`tvSecret`, 8.58) – wszędzie logowanie kodem (`devLogin`: google.com/device, `devToken` z `sync:rt`). Bez niego: Android – `Sync.java` (OAuth z PKCE, serwer pętli zwrotnej 127.0.0.1, `syncRelink`), web – Google Identity Services (token w `sync:tok`). Pierwsza synchronizacja urządzenia (brak `sync:last`) – przy zwykłych kluczach wygrywa chmura. Scalanie: ostatni zapis wygrywa + reguły dla wybranych kluczy.
- Treści dnia są deterministyczne (te same na telefonie, tablecie i w PWA): `klRng`, `ndStable` (newsy z poprzedniego dnia).
- Gry (Nauka → Gry): Cyrylica, Odmiana, Imiesłowy, Rozkaz; generator zadań: `pDecl`, `genPtSent`, `genPtForm`, `genRzForm`, `genRzSent`, `gqGen`; wyjaśnienia krok po kroku `K.why`.
- Asystent AI (8.54, Gemini od 8.57, tylko Gemini od 8.59): klucz użytkownika z Google AI Studio w `ai:cfg` (`{gkey}`, synchronizuje się); natywne API `generateContent` (nagłówek `x-goog-api-key`, modele `GEM_MODELS` z zapasowymi przy 404, wiadomości w stylu OpenAI → `gemBody`, obrazy → `inlineData`). `aiCfg`/`aiOn`/`aiAsk` w `app.js`. Tłumaczenia (`aiTranslate` w `netTranslate`), `aiWhyBtn` (Wyjaśnij), zadania od AI w grach (`aiqFill`/`aiqTake`, `gq:<kind>:aiq`), Rozmowa (`chatView`, `ai:chat`), odczyt pisma (`hwAI`). Bez klucza nic się nie zmienia. Test: `tests/ai.js` (atrapa Gemini).
- Naturalny głos (8.55): `www/lektor.js` (`window.SlovoLektor`) – Piper: onnxruntime-web 1.17.3 (wasm, 1 wątek) + `@diffusionstudio/piper-wasm` 1.0.0 (espeak-ng) w Web Workerze z blob URL (działa też z file:// na Androidzie); pliki z jsDelivr i Hugging Face (`rhasspy/piper-voices`, ru_RU-*-medium) do IndexedDB „slovo-glos”, lista pobranych w `glos:ok`. Tekst przed syntezą przez `clean` (8.62: myślniki → przecinki, łacinka → cyrylica `latRu`, bez linków – inaczej espeak-wasm pada „Aborted(OOM)”); po awarii workera `synth0` uruchamia go od nowa i ponawia (`kill("restart")`). W `app.js`: `lkOn`/`lkSay` w `speak`/`sayRaw`/`stopSpeak`; ustawienia `S.voice` (piper|sys), `S.pvoice`. Test: `tests/glos.js` (pliki silnika i głosu w `GLOS_DIR`).
- Słuchanie dnia – rysik (8.55): `S.slMode==='pen'`; kartka z `pismo().startKartka(…,{sl,ink})`, tusz przez `api.slInk` → `sl:ink` → historia dnia; `inkImages`/`inkLines` w `pismo.js`; `slRecognize` = AI (obraz) → Google Input Tools (kreski).
- Ustawienia (8.57): strona główna = działy (`SETPAGES[""]`), wyszukiwarka `setIndex`/`setSearch` przechodzi po wszystkich `go:` (opcje `s`, `r` bez nagłówka, nagłówki grup z opcjami i `hi`; pozycje `html` tylko z `l:`), `SET_HL` + `setHilite` podświetla znalezioną opcję. Nowa opcja = wpis w `SETPAGES` – wyszukiwarka znajdzie ją sama.
- Słuchanie dnia: cały news (`slText`; `S.slCut` = krótsze; pełna treść ze strony artykułu, skrócone dociąga `slUpgrade`, 8.60; przy starcie wszystkie naraz – `slUpgradeAll` w `startupDaily`, 8.62), tekst ukryty do „Pokaż tekst newsa”, news otwiera się w zwykłym widoku (kartka A4 z przycisku). Czytanie jednym ciągiem (8.61): `sayLong` – Naturalny głos z nagrań przygotowanych przy starcie (`slPreload` → `SlovoLektor.preload`, fragmenty ustawione jeden za drugim w Web Audio), głos telefonu dużymi blokami (`sysLong`); ten sam odtwarzacz na kartce (`kPlay` w `pismo.js`, `api.sayLong`/`api.stopSay`). Prośba o synchronizację przy starcie: `syncAsk` (raz, `sync:ask`; pomijana gdy `navigator.webdriver`).
- Wygląd „Zeszyt” (10.0, zastąpił „Awangardę” z 8.66–9.1; klasa `<html class="av">` zostaje jako znacznik jedynego stylu, bez `S.design`, akcent `S.accentC` – domyślny `av` = „Atrament” – w Ustawienia → Zaawansowane): cały CSS w bloku `html.av …` na końcu `index.html`. Kroje: „AV Sans” = Onest (treść), „ZS Serif” = PT Serif (tytuły, `--disp`), `--hand` = Marck Script (słowo dnia, „Начать”, ocena po ukończeniu). Zmienne: `--accent` atrament (jasny #2747B8, ciemny #8EA6FF), `--margin`/`--red` czerwień marginesu (tylko znak, akcenty wymowy, błędy), `--rule` liniatura; `--wedge` = `--accent` (bez klinów i `clip-path`). Znak: odręczne С (ścieżka z Marck Script) + linia marginesu – `.avlogo` (ścieżki `.c` i `.m`), ikony `android/res/mipmap-*`, `pwa/icons`, `res/drawable/ic_notif.xml`; kolor powiadomień `0xFF2747B8`. Efekty `avStamp` (ocena czerwonym atramentem) / `avConf` w `confetti(gold,[tekst,podpis])`; bez wchodzenia kart po kolei (`avin` usunięte) i bez numerów gier. Dźwięki: `sfx` – `mar` (marimba), `pad`, `popAt`, szyna `bus`. Testy: `tests/v866.js`, `tests/v1000.js`.
- Kartka (8.67, `pismo.js`): papier zawsze jasny (`kPaper`), pasek `#ktools` (pióro `#kpen`, zakreślacz `#khl`, gumka `#ker` – przytrzymanie: tryb `hw:erm`, `#kundo`/`#kredo`, kolory `[data-pc]` k|b|r|g w `hw:pc`, grubość `[data-pw]` 1–3 w `hw:pw`; na wąskim ekranie `.kpens` po drugim stuknięciu pióra – klasa `.kart.opts`); styl kresek w równoległej tablicy `page.sm` ("k2" = kolor+grubość, "h" = zakreślacz; brak = czarne), rysuje `kInk`, rozpoznawanie bierze `inkSt` (bez zakreślacza); cofanie/ponawianie migawkami `{pi,st,sm}` w `K.undo`/`K.redo`; powiększenie `K.z` = transformacja CSS płótna (`kZoom`, `#kzoom`). Tłumaczenia (8.67): `netTranslate(tekst,cb(t,src,pend),{best|quick})` – `quickTr` (Google gtx, potem MyMemory), potem `aiTranslate` (szybkie modele `GEM_FAST`, `o.fast` w `aiAsk`); pamięć `tr:cache` (tekst albo `{t,ai:1}`); całe teksty `slTranslate`. `window.__fx("word",słowo,zdanie)` otwiera okienko słowa w testach. Test: `tests/v867.js`.
- Tło „Tramwaj” (8.68): `bg/tram.webp` i nocne `bg/tram-n.webp` (+ miniatury `-t`), `S.bg` "tram" (domyślne), `S.bgWhere` start|soft|all (klasy `bgall`, `bgsoft` na `<html>`), `S.bgDark` night|light|none; CSS `#bgl[data-k="tram"]`. Animacje 8.68: `avStagger`/`avMotion` (MutationObserver na `#app`, klasa `.avin` z `--ai`), `countUp`, klatki `avfwd`/`avback`/`avcut`/`avin`/`avok`/`avno` w bloku „8.68: animacje” na końcu CSS. Paski przewijania ukryte globalnie (`scrollbar-width:none`, `::-webkit-scrollbar`). Test: `tests/v868.js`.
- 9.0: Słuchanie dnia – postęp w kółku `#slp` z czasu (`cum` znaków zdań × tempo `cps` dopasowywane do lektora, `onSent`/`tick`), bez `#slcnt`; przycisk kartki `#slk` (ikona `sheet`), panel kartki `slPenHTML` (`#slocr` Rozpoznaj/„Odczytaj ponownie”, `#slclr` Wyczyść → `toastUndo`), notatka poprawiona ręcznie = `ed:1`; przełączniki `#slshow` (`setOpen`) i `#sltr` (aria-pressed). Fiszki z oznaczonych słów: `nfd*` z kluczem magazynu (`nfd` newsy, `sfd` słuchanie; `nfdKey`), tematy `nf-<dzień>`/`sf-<dzień>`, `nfRow(day,sk)`. Kartka (`pismo.js`): `kFull` (Android `AndroidApp.immersive` – `Bridge.smali` + `ImmRunnable.smali`; web Fullscreen API), `kGuard` (rysik przy ekranie `PEN_T`/`PEN_DOWN` albo duży dotyk → przyciski nie reagują), `S.hwKFull`/`S.hwKGuard`. Próbki głosów: `lkSample` (galeria Piper: rhasspy.github.io, zapas raw.githubusercontent.com). Gry: `gHero` (nagłówek), `.gset`/`.gsrow`, `gryLine`. Powiadomienia: `res/drawable/ic_notif.xml` = С z klinem, kolor `-0x39d5e1` w `Notif.smali`. Test: `tests/v900.js`.
- 9.1: `hoistNote` łączy notatkę z istniejącym `.morebtn[data-info]` nagłówka (atrybut `data-base`) zamiast dodawać `#appinfo` – nigdy dwie ⓘ; szuka nagłówka w tym samym `.screen`. `.odhint` bez `it.nom`. `html.av .tytile .tyem` kolor `var(--bg)`. Bez `histCalBtn` w Słuchaniu, bez `#dycopy`/`#slcopy`, pusta lista kartek bez przycisku. Tło `tram` usunięte (pliki, CSS, `bgDark`); migracja: `bg:"tram"` → `photo` gdy jest `bg:photo`, inaczej `none`. `BG_ADD.n`, `BG_BLUR.n` (0, `??`). Test `tests/v910.js`.
- 10.0: wygląd „Zeszyt” (opis wyżej) – nowe logo i ikony, PT Serif zamiast Unbounded (pliki usunięte), paski systemowe `setBars` #F4F6F9/#0F1218, kolory pióra kartki z palety, `meta theme-color`, fokus w polach `.setsearch`/`.aifld`/`.cin`. Test `tests/v1000.js`.
- 10.1: ruch – tokeny `--avease` (.23,1,.32,1), `--e-drawer` (.32,.72,0,1), `--e-io`, `--avspring`; wciśnięcie kafelków `scale:.97` 160 ms; ekrany .34 s; arkusz .44 s szuflada; toast .3/.4 s; dobra odpowiedź `.kopt.right::after` (kreska pióra, `zspen`); pieczątka `avStamp` wchodzi od dołu i wpisuje ocenę (`zswrite`, klasa `.on` rysuje podkreślenie), medal `zsmedal`; ograniczony ruch = samo przenikanie. Dźwięki „papier i pióro”: `paperBuf` (szum z fakturą włókien, w pamięci), `noise(at,dur,vol,f1,f2,q,atk)`, `pencil` (11 ms, 4,2 kHz, Q 3), `tick` (ptaszek), `mar` = ciepła nuta z opadem wysokości; wszystko przez `bus()`, węzły odłączane w `onended`. Obrót fiszki = jeden bufor (test v900). „Pobierz obecne tło” w przeglądarce: fetch → blob → link (nie przechodzi na adres obrazka), na iPhonie arkusz Udostępnij (`isIOS`). Przegląd: eksplorator klikający wszystkie elementy 44 ekranów (430 jasny i 1024 ciemny) – bez błędów JS, konsoli i przepełnień. Test: `tests/v1010.js`.
- Głos bez czekania (8.65): nagrania Naturalnego głosu na stałe w IndexedDB „slovo-glos” (magazyn `a`, klucz `głos|tempo|tekst`, Opus 24 kHz przez WebCodecs, zapas μ-law); kolejka w tle `SlovoLektor.prep` ustępuje odtwarzaniu; `purge` usuwa nieużywane. W `app.js`: `lkItems` (treści dnia, tematy – `S.lkPrep` topic|all, ostatnie tematy w `glos:top`, pierwsze „wszystko” – `glos:all`), `lkPrepStart` przy starcie, `lkTopic` przy otwarciu tematu; `S.lkLong` first|whole (`fast` w `say` – dzieli długie pierwsze zdanie). Test: `tests/v865.js` (z `GLOS_DIR`).
- Newsy dnia: słowa oznaczone ☆ → Fiszki z newsów dnia (`nfd`, temat `nf-<dzień>`), ich zrobienie zalicza Newsy dnia (`S.nfDone`).
