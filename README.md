# Health Log

A minimalistic, private health tracker for Android. There is no server and no account: everything you log stays in a database on your phone.

**Open Source** • **Single User** • **On-Device** • **React Native**

## Features

- Blood pressure, blood glucose, heart rate, blood oxygen and stress readings
- Food log with calories, and water intake
- Daily activity, mood tracking and breathing exercises
- Dashboard with a daily summary, charts and goals
- Works offline; the internet is used only for optional Google Drive backup

## Your data

Readings are stored in a SQLite database on the phone. You can connect your own Google Drive in Settings to back them up and restore them. The app can only see Drive files it created. Without a backup, uninstalling the app or losing the phone loses the data.

Drive backup only works in builds signed with a registered key: see [docs/google-drive-setup.md](docs/google-drive-setup.md).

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
