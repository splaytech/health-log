# Health Log app

React Native (Expo SDK 54) app for Android.

## Development

```bash
npm ci
npm run android   # needs an emulator or a connected device
npx tsc --noEmit  # type-check
```

Release builds use the internet only for Google Drive backup (`src/backup/` and `modules/drive-auth/`).

## How data is stored

- All health data is in WatermelonDB (SQLite), in `src/database/`.
- Preferences, goals and the theme are in AsyncStorage.

To change the schema after a release, raise the version in `schema.ts` and add a WatermelonDB migration, or existing users lose access to their data.

## Structure

```
src/
├── components/    # Shared UI
├── context/       # Health data, preferences and theme
├── database/      # Schema and models
├── navigation/    # Tabs
├── screens/       # App screens and onboarding
└── theme/
```

To build an APK, see [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md).
