#!/bin/sh
# Buduje APK: build/Wyklady-Android-X.Y.apk
# Wymaga: Java 17+, Node/npm, Python 3, curl, zip. Narzędzia pobiera do $TOOLS (domyślnie ~/tools).
set -e
cd "$(dirname "$0")"
T=${TOOLS:-$HOME/tools}; mkdir -p "$T"
get() { [ -s "$T/$1" ] || curl -fsSL -o "$T/$1" "$2"; }
get apktool.jar https://github.com/iBotPeaches/Apktool/releases/download/v2.12.1/apktool_2.12.1.jar
get signer.jar https://github.com/patrickfav/uber-apk-signer/releases/download/v1.3.0/uber-apk-signer-1.3.0.jar
get dx.jar https://repo.maven.apache.org/maven2/com/jakewharton/android/repackaged/dalvik-dx/16.0.1/dalvik-dx-16.0.1.jar
get android-all.jar https://repo.maven.apache.org/maven2/org/robolectric/android-all/15-robolectric-12714715/android-all-15-robolectric-12714715.jar

TJS=4.3.2
VER=$(sed -n 's/^  versionName: //p' android/apktool.yml)
B=build; rm -rf $B/apk $B/classes $B/npm; mkdir -p $B/apk $B/classes $B/npm

# biblioteki z npm (nie trzymamy ich w repozytorium)
( cd $B/npm && npm pack --silent @huggingface/transformers@$TJS >/dev/null && tar xzf huggingface-transformers-$TJS.tgz && mv package tjs )
ORT=$(node -p "require('./$B/npm/tjs/package.json').dependencies['onnxruntime-web']")
( cd $B/npm && npm pack --silent onnxruntime-web@$ORT >/dev/null && tar xzf onnxruntime-web-*.tgz && mv package ort )

# zasoby i strona
cp -r android/AndroidManifest.xml android/apktool.yml android/res $B/apk/
mkdir -p $B/apk/assets/www/lib/ort
cp -r www/* $B/apk/assets/www/
cp $B/npm/tjs/dist/transformers.min.js $B/apk/assets/www/lib/
cp $B/npm/ort/dist/ort-wasm-simd-threaded.asyncify.mjs $B/apk/assets/www/lib/ort/
cp $B/npm/ort/dist/ort-wasm-simd-threaded.asyncify.wasm $B/apk/assets/www/lib/ort/
cp $B/npm/tjs/LICENSE $B/apk/assets/www/lib/LICENSE-transformers.txt
cp $B/npm/ort/README.md $B/apk/assets/www/lib/README-onnxruntime.md

# kod natywny
javac -source 8 -target 8 -nowarn -Xlint:-options -cp "$T/android-all.jar" -d $B/classes java/pl/oskar/wyklady/*.java
java -cp "$T/dx.jar" com.android.dx.command.Main --dex --min-sdk-version=26 --output=$B/classes.dex $B/classes

# APK
java -jar "$T/apktool.jar" b -q $B/apk -o $B/unsigned.apk
( cd $B && zip -q unsigned.apk classes.dex )

# podpis (klucz NIE jest w repozytorium: signing/wyklady.jks + hasło w signing/HASLO.txt)
PASS=$(sed -n 's/^haslo: //p' signing/HASLO.txt)
rm -rf $B/signed; java -jar "$T/signer.jar" -a $B/unsigned.apk -o $B/signed --ks signing/wyklady.jks --ksAlias wyklady --ksPass "$PASS" --ksKeyPass "$PASS" >/dev/null
mv $B/signed/*.apk $B/Wyklady-Android-$VER.apk
rm -rf $B/signed $B/unsigned.apk
echo "$B/Wyklady-Android-$VER.apk"
