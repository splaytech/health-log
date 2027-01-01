# Health Log

A minimalistic, private health tracker for Android. There is no server and no account: everything you log stays in a database on your phone.

**Open Source** • **Single User** • **On-Device** • **React Native**

## Features

- Blood pressure, blood glucose, heart rate, blood oxygen and stress readings
- Food log with calories, and water intake
- Daily activity, mood tracking and breathing exercises
- Automatic steps, and readings from watches and other apps, through Android's Health Connect (optional, read only)
- Dashboard with a daily summary, goals and a + on every card for quick logging
- Works fully offline; the release app has no internet permission

## Your data

Readings are stored in a SQLite database on the phone. If you connect Health Connect, the app copies the last 30 days and then new data each time it is open. Nothing leaves the phone unless you export it. Export Data in Settings saves `healthlogzip.bak`, a zip of JSON files, wherever you choose. The app cannot load that file back in yet, so **uninstalling the app or losing the phone still loses the data in the app**. Restore and Google Drive backup are planned.

## Build the APK

You need Node.js 20+, JDK 17+ and the Android SDK, with `JAVA_HOME` and `ANDROID_HOME` set.

```bash
cd frontend
npm ci
./scripts/build-android.sh
```

The APK is written to `frontend/android/app/build/outputs/apk/release/app-release.apk`. See [frontend/docs/ANDROID_BUILD.md](frontend/docs/ANDROID_BUILD.md) for details.

## Coming from the self-hosted version?

The last version with the Docker backend and web app is tagged `self-hosted-final`.

This is a separate app: it installs next to the old one and cannot read its data or connect to a server. Keep your server and the old app for now. An import option is planned.

## License

MIT - Free to use and modify for personal or commercial projects.
