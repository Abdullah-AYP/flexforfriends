# FLEX for Friends · Android pilot

The unofficial app opens the FAST student portal in Android WebView. On a supported page it adds the tools automatically. Sign in through FLEX, then open Marks, Attendance or GPA using the bottom bar. Tap the floating mode button to change the theme. The GPA planner only changes estimates in the page. Review feedback drafts yourself before submitting.

## Before the first student trial

Use a phone running Android 8 or newer with a current Android System WebView. Test login and CAPTCHA, then check one course against the official marks, attendance and transcript screens. Confirm logout and the back button behave correctly. Menu offers plain FLEX and a local reset. The app restricts main-frame pages to the HTTPS portal host, so an external identity provider may not work. A reset clears local data and cannot end a remote session. Log out on FLEX first.

This test build uses the Internet permission only. The app does not include a native password form, native JavaScript bridge, microphone access, analytics, file handling or background sync. The portal handles credentials and cookies in the embedded WebView. The helper skips password and login pages, stores a theme preference and reads the open page. Screenshots and Android backups are disabled. Portal markup changes can affect calculations.

## Build

From the repository root, install Node.js 20+, JDK 17+, Android SDK Platform 35, Build Tools 35.0.0, OpenSSL and zip/unzip. Set ANDROID_HOME to your SDK directory. Run

```sh
bash android/build.sh
```

The build assembles assets from the existing desktop source, tests the helper and host rules, and compiles and signs an APK. It checks the signature, alignment, manifest and embedded JavaScript before writing the APK and SHA256.txt to pilot/. The GitHub workflow runs on relevant pushes to android-pilot. It uploads the test artifact for seven days.

The temporary signing key is discarded after each build. Uninstall an earlier test version before installing a different build. Use a permanent private signing key and increment versionCode before distributing production updates.

For additional checks, run the following after building. These tests use synthetic HTML and read the script directly from the APK.

```sh
npm install --no-save --ignore-scripts jsdom@26.1.0
node android/check-dom.cjs
```

A passing build does not confirm live login, portal compatibility, or layout on physical devices.
