#!/usr/bin/env bash
# Gera o APK do Rachão Futsal (roda no GitHub Actions)
set -euo pipefail
cd "$(dirname "$0")"
npm install --no-audit --no-fund
rm -rf www android && mkdir www
cp ../index.html www/ && cp -r ../escudos www/
npx cap add android
PKG=android/app/src/main/java/com/jayaxp7/rachaofutsal
mkdir -p "$PKG" && cp MainActivity.java LanServerPlugin.java "$PKG/"
printf "\ndependencies { implementation 'org.java-websocket:Java-WebSocket:1.5.7' }\n" >> android/app/build.gradle
sed -i 's/<application/<application android:usesCleartextTraffic="true"/' android/app/src/main/AndroidManifest.xml
mkdir -p ~/.android && cp debug.keystore ~/.android/debug.keystore
npx cap sync android
(cd android && chmod +x gradlew && ./gradlew --no-daemon assembleDebug)
cp android/app/build/outputs/apk/debug/app-debug.apk ../rachao-futsal.apk
