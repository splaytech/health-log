# Health Log

A minimalistic, private health tracker for Android. There is no server and no account: everything you log stays in a database on your phone.

**Open Source** • **Single User** • **On-Device** • **React Native**

## Features

- Blood pressure, blood glucose, heart rate, blood oxygen and stress readings
- Food log with calories, and water intake
- Daily activity, mood tracking and breathing exercises
- Dashboard with a daily summary, charts and goals
- Works fully offline; the release app has no internet permission

## Your data

Readings are stored in a SQLite database on the phone. **There is no backup yet**: uninstalling the app or losing the phone loses the data. File export and Google Drive backup are planned.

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

Keep your server and its data for now. This version cannot connect to it, and the old app only downloaded the latest 100 entries of each type, so the server may hold entries that your phone does not. An import option is planned.

## License

MIT - Free to use and modify for personal or commercial projects.
