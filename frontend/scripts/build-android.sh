#!/bin/bash

set -e

cd "$(dirname "$0")/.."

echo "Building Android APK..."
npm ci

cd android
./gradlew assembleRelease

echo "APK built: frontend/android/app/build/outputs/apk/release/app-release.apk"
