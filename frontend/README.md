# Health Log app

React Native (Expo SDK 54) app for Android.

## Development

```bash
npm ci
npm run android   # needs an emulator or a connected device
npx tsc --noEmit  # type-check
```

Development builds have internet permission so they can load code from Metro. Release builds do not.

## How data is stored

- All health data is in WatermelonDB (SQLite), in `src/database/`.
- Preferences, goals and the theme are in AsyncStorage.
- `src/database/importLegacyData.ts` runs at launch and moves readings that older versions kept in AsyncStorage into the database.

To change the schema, raise the version in `schema.ts` and add a step to `migrations.ts`. Never edit a migration that has shipped.

## Structure

```
src/
├── components/    # Shared UI
├── context/       # Health data, preferences and theme
├── database/      # Schema, migrations and models
├── navigation/    # Tabs
├── screens/       # App screens and onboarding
└── theme/
```

To build an APK, see [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md).
