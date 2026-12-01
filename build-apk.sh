#!/usr/bin/env bash
# Bouwt een debug-APK van de weer-app (Capacitor + Gradle).
# Vereist: Node 18+, JDK 17 of 21. De Android SDK wordt automatisch gedownload als ANDROID_HOME ontbreekt.
set -euo pipefail
cd "$(dirname "$0")"

CMDLINE_TOOLS_URL="https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
OUT="build/weer-debug.apk"

command -v node >/dev/null || { echo "Node.js ontbreekt"; exit 1; }
command -v java >/dev/null || { echo "JDK 17 of 21 ontbreekt"; exit 1; }
JAVA_MAJOR=$(java -version 2>&1 | head -1 | sed -E 's/.*"([0-9]+)[.".].*/\1/')
if [ "$JAVA_MAJOR" -lt 17 ] || [ "$JAVA_MAJOR" -gt 21 ]; then
  echo "Gevonden JDK $JAVA_MAJOR; gebruik JDK 17-21 (zet JAVA_HOME)."; exit 1
fi

if [ -z "${ANDROID_HOME:-}" ] || [ ! -d "$ANDROID_HOME" ]; then
  export ANDROID_HOME="$PWD/.android-sdk"
  if [ ! -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]; then
    echo "==> Android SDK downloaden naar $ANDROID_HOME"
    mkdir -p "$ANDROID_HOME/cmdline-tools"
    curl -fsSL "$CMDLINE_TOOLS_URL" -o /tmp/cmdline-tools.zip
    unzip -q -o /tmp/cmdline-tools.zip -d "$ANDROID_HOME/cmdline-tools"
    mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
    rm /tmp/cmdline-tools.zip
  fi
fi
export ANDROID_SDK_ROOT="$ANDROID_HOME"
SDKMANAGER="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
yes | "$SDKMANAGER" --licenses >/dev/null || true
"$SDKMANAGER" "platform-tools" "platforms;android-34" "build-tools;34.0.0" >/dev/null

if [ -n "${UNSPLASH_KEY:-}" ]; then
  echo "window.CONFIG = { UNSPLASH_KEY: \"$UNSPLASH_KEY\" };" > www/config.js
fi

echo "==> npm dependencies"
npm install --no-audit --no-fund

if [ ! -d android ]; then
  echo "==> Android project aanmaken"
  npx cap add android
fi

MANIFEST="android/app/src/main/AndroidManifest.xml"
for perm in INTERNET ACCESS_COARSE_LOCATION ACCESS_FINE_LOCATION; do
  grep -q "android.permission.$perm" "$MANIFEST" ||
    sed -i "s#</manifest>#    <uses-permission android:name=\"android.permission.$perm\" />\n</manifest>#" "$MANIFEST"
done

echo "==> Web-assets synchroniseren"
npx cap sync android

echo "==> APK bouwen"
echo "sdk.dir=$ANDROID_HOME" > android/local.properties
(cd android && ./gradlew --no-daemon assembleDebug)

mkdir -p build
cp android/app/build/outputs/apk/debug/app-debug.apk "$OUT"
echo "==> Klaar: $OUT"
