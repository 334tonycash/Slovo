#!/bin/sh
# Instaluje narzędzia do budowania i testów w .tools/ (raz, po sklonowaniu repozytorium).
# Wymagane w systemie: Java 17+, Node 18+, Python 3.
set -e
cd "$(dirname "$0")/.."
T=${TOOLS:-$(pwd)/.tools}; mkdir -p "$T"
[ -f "$T/apktool-2.12.1.jar" ] || curl -fL -o "$T/apktool-2.12.1.jar" https://github.com/iBotPeaches/Apktool/releases/download/v2.12.1/apktool_2.12.1.jar
[ -f "$T/signer.jar" ] || curl -fL -o "$T/signer.jar" https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar
# r8 (d8) potrzebny tylko do kompilowania kodu natywnego w native/ – patrz CLAUDE.md
[ -f "$T/r8.jar" ] || curl -fL -o "$T/r8.jar" https://dl.google.com/android/maven2/com/android/tools/r8/8.5.35/r8-8.5.35.jar || echo "r8: pobierz ręcznie (opcjonalne)"
cd "$T"; [ -f package.json ] || echo '{"name":"slovo-tools","private":true}' > package.json
npm install --silent terser@5 eslint@8 playwright >/dev/null
npx playwright install chromium >/dev/null 2>&1 || echo "playwright: zainstaluj przeglądarkę: npx playwright install chromium"
echo "Narzędzia gotowe w $T"
