#!/bin/sh
# Przebudowuje Slovo APK z www/ i android/.
set -e
cd "$(dirname "$0")"
rm -rf android/assets/www && cp -r www android/assets/www
rm -f android/assets/www/bg/*.jpg
node tools/minify.js android/assets/www
rm -rf build/apk && mkdir -p build/apk
# 8.35: nowszy apktool (zna API 35) i własny klucz podpisu zamiast publicznego klucza debug (przez niego Play Protect ostrzegał)
T=${TOOLS:-$(pwd)/.tools}
java -jar "$T/apktool-2.12.1.jar" b android -o build/apk/unsigned.apk -p "$T/apktool-framework"
PASS=$(sed -n 's/^hasło (magazyn i klucz): //p' signing/HASLO.txt)
java -jar "$T/signer.jar" -a build/apk/unsigned.apk -o build/apk/signed --ks signing/slovo-release.jks --ksAlias slovo --ksPass "$PASS" --ksKeyPass "$PASS"
V=$(grep versionName android/apktool.yml | sed "s/.*: *'\{0,1\}\([0-9.]*\)'\{0,1\}.*/\1/")
cp build/apk/signed/*-aligned-signed.apk "build/Slovo-Android-$V.apk"
echo "Gotowe: build/Slovo-Android-$V.apk"
