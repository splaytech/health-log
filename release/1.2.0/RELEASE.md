# Health Log 1.2.0 release note

**Status: in development.** Not uploaded to Google Play. No signed bundle has
been built yet.

| | |
|---|---|
| Package | com.splaytech.healthlog |
| Version | 1.2.0 (version code 5) |
| Permissions | Same as 1.1.1. The export needs none |

## What is new since 1.1.1
- Export Data in Settings saves `healthlogzip.bak` where the user chooses. It is
  a zip of JSON files: one per kind of entry, plus `settings.json` and
  `about.json` (app version, date, time zone, units and entry counts)
- The privacy policy covers exporting. Use the copy in this folder

The app cannot load the file back in yet, and the file is not encrypted.

## Before upload
- Update the store listing in `../1.1.0/`. It says entries cannot be recovered
  and does not mention the export
- Recheck the Data safety answers in `../1.1.0/form-answers.md`
- Test on a real phone, and updating from 1.1.1
