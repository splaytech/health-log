# Health Log app

React Native (Expo SDK 54) app for Android.

## Development

```bash
npm ci
npm run android   # needs an emulator or a connected device
npx tsc --noEmit  # type-check
```

Development builds have internet permission so they can load code from Metro. Release builds do not.

Health Connect is read through `modules/health-connect/` and copied into the database by `src/health/sync.ts`. Copied records have IDs that start with `hc-`, so they are never mixed up with typed ones. Health Connect needs Android 8 or later. Built-in step counting needs Android 14 with SDK extension 20; older phones need a watch or another app to supply steps.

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
