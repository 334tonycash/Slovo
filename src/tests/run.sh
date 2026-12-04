#!/bin/sh
# Uruchamia testy w przeglądarce (Playwright). Najpierw: tools/setup.sh i build.sh (testy na 8771 używają android/assets/www).
# Użycie: tests/run.sh [plik.js ...]   – domyślnie m_func.js i m_feat.js
cd "$(dirname "$0")/.."
T=${TOOLS:-$(pwd)/.tools}; export NODE_PATH="$T/node_modules"; export QA_OUT=${QA_OUT:-/tmp/slovo-qa}; mkdir -p "$QA_OUT"
(cd www && python3 -m http.server 8790 >/dev/null 2>&1 &) ; (cd android/assets/www && python3 -m http.server 8771 >/dev/null 2>&1 &) ; sleep 1
[ $# -eq 0 ] && set -- m_func.js m_feat.js
for t in "$@"; do echo "== $t"; node "tests/$t" 2>&1 | grep -E '^(FAIL|BŁĄD)|WSZYSTKO|Brak błędów|^[0-9]+ FAIL'; done
