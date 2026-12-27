# Google Drive backup setup

Drive backup needs one Google Cloud project. There is no server, and no client
ID or secret goes in the code: Google recognizes the app by its package name and
signing certificate. The account owner does these steps, because they include
accepting Google's terms.

1. In [Google Cloud](https://console.cloud.google.com), create a project named Health Log.
2. Under APIs & Services, turn on the **Google Drive API**.
3. Under Google Auth Platform, fill in the app name, support email and contact email.
   Choose **External** users.
4. Under Data Access, add only `https://www.googleapis.com/auth/drive.file`. Google
   lists it as non-sensitive. It covers only files the app creates.
5. Under Clients, create an **Android** client for `com.splaytech.healthlog` for each
   certificate that signs the app:
   - The **app signing key** SHA-1 from Play Console (App integrity), for installs
     from Google Play. It is there after the first bundle is uploaded.
   - The **upload key** SHA-1, for APKs installed directly:
     `81:68:7E:41:58:72:71:FE:93:97:07:3F:0D:CB:F4:4B:61:21:51:A7`
   - Never add the debug key. It is public, so anyone could pose as the app.
6. Under Audience, choose one:
   - **Testing:** add each tester's Google account (up to 100). Each tester has to
     give permission again every 7 days.
   - **In production:** any Google account, with no 7-day limit. Google asks for a
     home page and a privacy policy address.

Keep using the same project. Another project cannot see backups made with this one.

## Before releasing the version with backup
- Replace the public privacy policy with the text in `frontend/src/content/privacy.ts`.
- Update the store description, which says the app has no internet permission and no backup.
- Review the data safety form. Entries now leave the phone when a user connects
  Drive. The cautious answer is: health and fitness data is collected, optional,
  used for app functionality, encrypted in transit, and not shared.
- Test connecting, backing up, reinstalling and restoring on a real phone.
