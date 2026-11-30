#!/usr/bin/env bash
# Gera o APK "Rachão Controle" — o celular vira só o controle (roda no GitHub Actions)
set -euo pipefail
cd "$(dirname "$0")"
npm install --no-audit --no-fund
rm -rf www android && mkdir www
cp ../index.html www/ && cp -r ../escudos www/
npx cap add android
PKG=android/app/src/main/java/com/jayaxp7/rachaofutsal
mkdir -p "$PKG" && cp MainActivity.java "$PKG/"
sed -i 's/<application/<application android:usesCleartextTraffic="true"/; s/<activity/<activity android:screenOrientation="sensorLandscape"/' android/app/src/main/AndroidManifest.xml
mkdir -p ~/.android && cp debug.keystore ~/.android/debug.keystore
npx cap sync android
(cd android && chmod +x gradlew && ./gradlew --no-daemon assembleDebug)
cp android/app/build/outputs/apk/debug/app-debug.apk ../rachao-futsal.apk
