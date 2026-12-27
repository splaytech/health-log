# Health Log 1.1.0 release note

**Status: ready for Google Play internal testing.** Not ready for public release.

| | |
|---|---|
| Package | com.splaytech.healthlog |
| Version | 1.1.0 (version code 3; code 2 is used on the unreleased `drive-backup` branch) |
| Bundle | `health-log-1.1.0-3.aab` (not in git) |
| Bundle SHA-256 | `fbdc02a16697aa8ca1ab4e51a39453791020130c48c134bea891c436217a4ff5` |
| Upload key SHA-1 | `81:68:7E:41:58:72:71:FE:93:97:07:3F:0D:CB:F4:4B:61:21:51:A7` |
| Android versions | 8.0 and later (API 26), targets API 36. Version 1.0.0 also ran on Android 7 |
| Permissions | Vibrate, and read-only Health Connect access. No internet |

## Health Connect permissions
All start with `android.permission.health.`: `READ_STEPS`,
`READ_ACTIVE_CALORIES_BURNED`, `READ_EXERCISE`, `READ_HEART_RATE`,
`READ_BLOOD_PRESSURE`, `READ_BLOOD_GLUCOSE`, `READ_OXYGEN_SATURATION`,
`READ_HYDRATION`, `READ_NUTRITION`. Reasons for each are in `form-answers.md`.

## What is new
- Steps and health readings are copied from Health Connect while the app is open
- A + on every dashboard card logs an entry there and then

## Tested on an Android 16 emulator only
Installed from this bundle: updating 1.0.0 without losing data, refusing and
allowing access, allowing only some types, syncing sample data written by a test
app, changes and deletions at the source, typed entries next to synced ones,
logging from every card, the privacy policy link, and stopping.

## Not tested
- **The phone counting steps by itself.** The emulator's Android version is too
  old for it (it needs SDK extension 20). Check this on a real phone first.
- A real phone, a watch, or an install from Google Play.
- Android 13 and earlier, where Health Connect is a separate app.

## Before public release
1. Publish `privacy-policy.html` at a public address and add the link to the app.
2. The account owner checks and submits the Play Console declarations, including
   the Health Connect one.
3. Add backup. In this version, uninstalling deletes all data.
4. Known bug: splaytech/health-log#18, clipped text after changing font size
   while the app is open.
