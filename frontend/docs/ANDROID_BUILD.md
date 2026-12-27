# Android APK build guide

Builds run on your own computer, with no Expo account needed.

## Prerequisites

- Node.js 20+
- [Android Studio](https://developer.android.com/studio), which includes the Android SDK and a JDK

On macOS:

```bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
```

## Build

```bash
./scripts/build-android.sh
```

The APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

## Signing

Release builds are currently signed with the public debug key in this repository. **Do not distribute them.** A private signing key must be set up before the first public release, because Android only installs an update signed with the same key.

## Install

With USB debugging on:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

Do not uninstall an existing copy first: that deletes its data.
