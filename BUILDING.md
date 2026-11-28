# BCS Man native builds

## Windows installer

The Native Builds workflow produces a Windows x64 NSIS installer named `BCS-Man-Setup-1.0.0.exe`. It bundles the web app and starts the Express API locally, so the desktop app does not need a separately deployed API server. Gemini can be connected in Settings; the key stays in an HttpOnly cookie in the local Electron session.

## Android APK

The same workflow produces an installable debug-signed APK named `BCS-Man-Android.apk`. The PDF library, bundled study material, saved question packs, and offline practice data are packaged in the app. The APK is not a Play Store release build.

For Gemini AI, AI-generated PDF packs, and live job/news feeds, the Android app needs an HTTPS URL for a deployed BCS Man Node/Express API server. Open **Settings → Gemini API**, enter the service URL in **Android API Server URL**, and tap **Save server**. Then connect the Gemini key. The server URL is stored locally on that device; the Gemini key remains an HttpOnly cookie on the API host.

The Android native app cannot launch the Node/Express server inside its WebView. The API service must therefore be deployed separately. The native build workflow accepts the optional GitHub Actions secret `BCS_API_BASE_URL` to preset that HTTPS URL; without it, the user can enter the URL in app settings. Do not put a Gemini API key in this build secret.

## Download artifacts

Push to `feature/offline-library-daily-verification` or `main`, or run **Actions → BCS Man Native Builds → Run workflow**. Open the completed run and download the artifacts:

- `BCS-Man-Windows-EXE`
- `BCS-Man-Android-APK`

Artifacts are retained for 14 days. The debug APK is intended for direct device testing and sideload installation; Play Store publishing requires a separately managed release signing key.
