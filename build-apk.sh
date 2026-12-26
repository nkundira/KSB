#!/usr/bin/env bash
set -e

# KSB Android APK build helper (Ubuntu/Debian)
# Usage: ./build-apk.sh
# Requires: Node 20+, JDK 17, Android SDK (platforms;android-35, build-tools;35.0.0)

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-amd64}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

echo "==> Using JAVA_HOME=$JAVA_HOME"
echo "==> Using ANDROID_HOME=$ANDROID_HOME"

if ! command -v java >/dev/null 2>&1; then
  echo "Java not found. Install it: sudo apt install -y openjdk-17-jdk"
  exit 1
fi

if [ ! -d "$ANDROID_HOME/platforms/android-35" ] || [ ! -d "$ANDROID_HOME/build-tools/35.0.0" ]; then
  echo ""
  echo "Android SDK not ready. Installing commandline-tools + SDK components..."
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  cd "$ANDROID_HOME/cmdline-tools"
  if [ ! -d "latest" ]; then
    curl -L -o cmdtools.zip "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip"
    unzip -q -o cmdtools.zip
    rm -f cmdtools.zip
    mv cmdline-tools latest
  fi
  export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"
  yes | sdkmanager --licenses >/dev/null || true
  sdkmanager "platform-tools" "platforms;android-35" "build-tools;35.0.0"
fi

cd "$ROOT_DIR/frontend"
echo "==> Installing frontend deps..."
npm install
echo "==> Building web app..."
npm run build
echo "==> Syncing Capacitor Android..."
npx cap sync android

cd "$ROOT_DIR/frontend/android"
chmod +x ./gradlew
echo "==> Building debug APK..."
./gradlew assembleDebug

APK="$ROOT_DIR/frontend/android/app/build/outputs/apk/debug/app-debug.apk"
echo ""
echo "SUCCESS. Install/share this APK:"
echo "$APK"
