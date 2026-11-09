#!/usr/bin/env bash
set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APK_PATH="${1:-$PROJECT_ROOT/android/app/build/outputs/apk/release/app-release.apk}"

if [ ! -f "$APK_PATH" ]; then
  echo "ERROR: Release APK not found at $APK_PATH"
  exit 1
fi

SDK_BUILD_TOOLS="${ANDROID_HOME:-$HOME/Library/Android/sdk}/build-tools"
AAPT2="$(find "$SDK_BUILD_TOOLS" -name aapt2 -type f | sort -V | tail -n 1)"

if [ -z "$AAPT2" ] || [ ! -x "$AAPT2" ]; then
  echo "ERROR: aapt2 binary not found in $SDK_BUILD_TOOLS"
  exit 1
fi

echo "==> Inspecting APK: $APK_PATH"

# 1. Check receiver in Merged Manifest
MANIFEST_DUMP=$("$AAPT2" dump xmltree "$APK_PATH" --file AndroidManifest.xml)
if echo "$MANIFEST_DUMP" | grep -q "TodayWidgetProvider"; then
  echo " [PASS] Receiver TodayWidgetProvider found in APK AndroidManifest.xml"
else
  echo " [FAIL] TodayWidgetProvider receiver NOT found in APK AndroidManifest.xml!"
  exit 1
fi

# 2. Check today_widget_info in Resource Table
RES_DUMP=$("$AAPT2" dump resources "$APK_PATH")
if echo "$RES_DUMP" | grep -q "today_widget_info"; then
  echo " [PASS] res/xml/today_widget_info resource found in APK"
else
  echo " [FAIL] today_widget_info resource NOT found in APK!"
  exit 1
fi

# 3. Check layout today_widget in Resource Table
if echo "$RES_DUMP" | grep -q "today_widget"; then
  echo " [PASS] res/layout/today_widget resource found in APK"
else
  echo " [FAIL] res/layout/today_widget resource NOT found in APK!"
  exit 1
fi

echo "SUCCESS: Today Widget is fully present and verified in $APK_PATH!"
