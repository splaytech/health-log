# Health Log 1.0.0 release note

**Status: ready for Google Play internal testing.** Not ready for public release.

| | |
|---|---|
| Package | com.splaytech.healthlog (a new app, separate from com.healthlog.app) |
| Version | 1.0.0 (version code 1) |
| Bundle | `health-log-1.0.0-1.aab` (not in git) |
| Bundle SHA-256 | `56a03b1ca9462fd75f465473e38a116d23461092552919cafeb80c0ea2c9a89a` |
| Upload key SHA-1 | `81:68:7E:41:58:72:71:FE:93:97:07:3F:0D:CB:F4:4B:61:21:51:A7` |
| Android versions | 7.0 and later (API 24), targets API 36 |
| Permissions | Vibrate only. No internet |

## Tested on an Android emulator
A clean install of the signed APK built from the same code: onboarding, logging
every kind of entry, history, settings, the privacy page, and data kept after a
restart. Not tested on a real phone or as installed from Google Play.

## Before public release
1. Publish the privacy policy at a public address, choose its contact email, and
   add the link to the app.
2. The account owner checks and submits the Play Console declarations.
3. Add backup. In this version, uninstalling deletes all data.
4. Known bug: splaytech/health-log#18, clipped text after changing font size
   while the app is open.

## Building it again
Set HEALTHLOG_KEYSTORE_PROPERTIES to the path of the private
`keystore.properties`, then run `./gradlew bundleRelease` in
`frontend/android`. Raise the version code for every upload.
