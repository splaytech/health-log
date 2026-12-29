# Health Log 1.1.1 release note

**Status: ready for Google Play internal testing.** Not ready for public release.
Use this instead of 1.1.0.

The store text, form answers, privacy policy, graphics and screenshots have not
changed. Use the ones in `../1.1.0/`, with the release notes below.

| | |
|---|---|
| Package | com.splaytech.healthlog |
| Version | 1.1.1 (version code 4) |
| Bundle | `health-log-1.1.1-4.aab` (not in git) |
| Bundle SHA-256 | `cb5529c1439e3e927c8e7277427fc6b6e8e67329c88725935586951bc8859d9e` |
| Upload key SHA-1 | `81:68:7E:41:58:72:71:FE:93:97:07:3F:0D:CB:F4:4B:61:21:51:A7` |
| Android versions | 8.0 and later (API 26), targets API 36. Version 1.0.0 also ran on Android 7 |
| Permissions | Vibrate, and read-only Health Connect access. No internet |

## Health Connect permissions
All start with `android.permission.health.`: `READ_STEPS`,
`READ_ACTIVE_CALORIES_BURNED`, `READ_EXERCISE`, `READ_HEART_RATE`,
`READ_BLOOD_PRESSURE`, `READ_BLOOD_GLUCOSE`, `READ_OXYGEN_SATURATION`,
`READ_HYDRATION`, `READ_NUTRITION`. Reasons for each are in `../1.1.0/form-answers.md`.

## What is new since 1.1.0
- Text resizes properly when the font size changes while the app is open
- Earlier weeks can be opened on the Activity screen
- Onboarding buttons stay clear of the 3-button navigation bar
- The breathing circle returns to its resting size after Stop

## Release notes for Google Play
Steps now fill in automatically. Connect Health Connect in Settings to copy your steps and health readings, all on your phone. Tap + on any dashboard card to log an entry quickly. Look back at earlier weeks of activity. Now needs Android 8 or later. There is still no backup, so uninstalling the app deletes your entries.

## Tested on an Android 16 emulator only
Installed from this bundle: updating 1.1.0 without losing data, changing the
font size while open, and opening earlier weeks. Issues 1 to 20 were rechecked
just before, on test builds of the same code or of 1.1.0. Syncing with Health
Connect was tested in 1.1.0 and has not changed since.

## Not tested
- **The phone counting steps by itself.** The emulator's Android version is too
  old for it (it needs SDK extension 20). Check this on a real phone first.
- A real phone, a watch, or an install from Google Play.
- Android 13 and earlier, where Health Connect is a separate app.

## Before public release
1. Publish `../1.1.0/privacy-policy.html` at a public address and add the link to the app.
2. The account owner checks and submits the Play Console declarations, including
   the Health Connect one.
3. Add backup. In this version, uninstalling deletes all data.
