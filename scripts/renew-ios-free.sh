#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MOBILE_DIR="$ROOT_DIR/apps/mobile_flutter"
TOOLCHAIN_ROOT="${TOOLCHAIN_ROOT:-/Users/anasshachad/Desktop/Pulse Pass/.toolchains}"
XCODE_PATH="${XCODE_PATH:-/Users/anasshachad/Downloads/Xcode.app}"
CORE_DEVICE_ID="${PULSEPASS_CORE_DEVICE_ID:-4ED127FA-6655-5A21-8A4E-57EE55B5B36A}"
XCODE_DEVICE_ID="${PULSEPASS_XCODE_DEVICE_ID:-00008150-000E2C1A0EF3401C}"
TEAM_ID="${PULSEPASS_APPLE_TEAM_ID:-VADBJ22PR2}"
API_URL="${PULSEPASS_API_URL:-http://192.168.11.107:3000}"
DERIVED_DATA="$MOBILE_DIR/build/xcode-free-renewal"
APP_PATH="$DERIVED_DATA/Build/Products/Release-iphoneos/Runner.app"

export DEVELOPER_DIR="$XCODE_PATH/Contents/Developer"
export PATH="$HOME/.gem/ruby/2.6.0/bin:$TOOLCHAIN_ROOT/flutter/bin:$TOOLCHAIN_ROOT/node/bin:$PATH"

if ! xcrun devicectl list devices | grep -q "$CORE_DEVICE_ID"; then
  echo "L'iPhone PulsePass n'est pas connecté ou déverrouillé."
  exit 1
fi

cd "$MOBILE_DIR"
flutter pub get

# Generates the Flutter assets and build settings, including the local API URL.
flutter build ios \
  --release \
  --no-codesign \
  --dart-define="API_URL=$API_URL"

# Automatic signing requests a fresh free Personal Team profile when the
# previous seven-day profile is no longer valid.
xcodebuild \
  -workspace ios/Runner.xcworkspace \
  -scheme Runner \
  -configuration Release \
  -sdk iphoneos \
  -destination "id=$XCODE_DEVICE_ID" \
  -derivedDataPath "$DERIVED_DATA" \
  -allowProvisioningUpdates \
  -allowProvisioningDeviceRegistration \
  CODE_SIGN_STYLE=Automatic \
  DEVELOPMENT_TEAM="$TEAM_ID" \
  build

xcrun devicectl device install app --device "$CORE_DEVICE_ID" "$APP_PATH"

if xcrun devicectl device process launch --device "$CORE_DEVICE_ID" app.pulsepass.beta; then
  echo "PulsePass Beta a été renouvelée et ouverte sur l'iPhone."
else
  echo "PulsePass Beta a été renouvelée et installée."
  echo "Sur l'iPhone, approuvez le profil dans Réglages > Général > VPN et gestion de l'appareil, puis ouvrez l'app."
fi
