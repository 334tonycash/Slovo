#!/bin/sh
# Lint kodu aplikacji
cd "$(dirname "$0")/.."
T=${TOOLS:-$(pwd)/.tools}
"$T/node_modules/.bin/eslint" --no-eslintrc -c tools/eslintrc.json www/app.js www/typing.js www/pismo.js www/lektor.js
