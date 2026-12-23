#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/android"
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
JAR="$SDK/platforms/android-35/android.jar"
BT="$SDK/build-tools/${BUILD_TOOLS_VERSION:-35.0.0}"
if [[ ! -e "$JAR" || ! -x "$BT/d8" ]]; then
  echo "Set ANDROID_HOME to an SDK with Android 35 and build-tools 35.0.0." >&2
  exit 1
fi
TMP="$(mktemp -d "${TMPDIR:-/tmp}/flex-pilot.XXXXXXXX")"
trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
mkdir assets classes dex tests
node "$SRC/adapt.cjs"
node --check assets/friends.js
javac -d tests "$SRC/Portal.java" "$SRC/PortalCheck.java"
java -cp tests me.abdullahyousuf.flexfriends.pilot.PortalCheck
"$BT/aapt2" compile --dir "$SRC/res" -o resources.zip
"$BT/aapt2" link -o raw.apk --manifest "$SRC/AndroidManifest.xml" -I "$JAR" -A assets resources.zip
javac -encoding UTF-8 --release 8 -classpath "$JAR" -d classes "$SRC/MainActivity.java" "$SRC/Portal.java"
jar cf app.jar -C classes .
"$BT/d8" --release --min-api 26 --lib "$JAR" --output dex app.jar
zip -q -j raw.apk dex/classes.dex
"$BT/zipalign" -f 4 raw.apk aligned.apk
export PILOT_PASS="$(openssl rand -hex 24)"
keytool -genkeypair -keystore pilot.p12 -storetype PKCS12 \
  -storepass:env PILOT_PASS -alias pilot -keyalg RSA -keysize 3072 -validity 365 \
  -dname "CN=FLEX for Friends Test"
OUT="FLEX-for-Friends.apk"
"$BT/apksigner" sign --ks pilot.p12 --ks-key-alias pilot \
  --ks-pass env:PILOT_PASS --out "$OUT" aligned.apk
unset PILOT_PASS
"$BT/apksigner" verify --verbose --print-certs "$OUT"
"$BT/zipalign" -c 4 "$OUT"
unzip -tq "$OUT"
unzip -p "$OUT" assets/friends.js | cmp - assets/friends.js
"$BT/aapt2" dump badging "$OUT" > badging.txt
grep -F "launchable-activity: name='me.abdullahyousuf.flexfriends.pilot.MainActivity'" badging.txt
grep -F "uses-permission: name='android.permission.INTERNET'" badging.txt
shasum -a 256 "$OUT" > SHA256.txt
mkdir -p "$ROOT/pilot"
cp "$OUT" SHA256.txt "$ROOT/pilot/"
cat SHA256.txt
