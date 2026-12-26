#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# Build web assets and sync to Android
npm install
npm run build
npx cap sync android

# Build APK/AAB (requires JDK 17+ and Android SDK)
cd android
if [ "${1:-debug}" = "release" ]; then
  ./gradlew assembleRelease
  echo "APK: $(pwd)/app/build/outputs/apk/release/"
elif [ "${1:-debug}" = "bundle" ]; then
  ./gradlew bundleRelease
  echo "AAB: $(pwd)/app/build/outputs/bundle/release/"
else
  ./gradlew assembleDebug
  echo "APK: $(pwd)/app/build/outputs/apk/debug/"
fi
