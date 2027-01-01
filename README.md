# Expense manager (Capacitor app)

Source layout (the Capacitor project root):

- www/: the web app (index.html, js/security/, js/settings/)
- www_icons/: icon page
- android/: Android project, including the Java sources under android/app/src/main/java/
- capacitor.config.json, package.json: Capacitor configuration and dependencies

Generated and secret files are ignored by .gitignore. Card numbers, payee names and UPI IDs must not be stored in this repository.

## Prerequisites

To build the app on a laptop, install these first:

- **Node.js LTS** (with npm), for the Capacitor and esbuild tools. Check with `node -v` and `npm -v`.
- **Git**, to clone the repository.
- **Java Development Kit 17 or newer** (JDK). The Android Gradle Plugin 8.13 needs it. Check with `java -version`. Set `JAVA_HOME` to the JDK folder if the build can't find it.
- **Android SDK** with platform 36 (compile and target SDK, see `android/variables.gradle`) and the build tools for it. Android Studio installs these in one step, through SDK Manager. Set `ANDROID_HOME` (or `ANDROID_SDK_ROOT`) to the SDK folder.
- **Android Studio** (optional, but the easiest way to run and sign the app). The Gradle wrapper (`android/gradlew`, Gradle 8.14.3) is in the repository, so Gradle itself does not need installing.
- **A phone or emulator** with Android 7.0 or newer (minimum SDK 24). For fingerprint unlock, the phone needs a fingerprint enrolled in its settings.

The Apps Script side (`Gmail.gs`, `Code.gs`, `parser_rules`) is not in this repository. It runs in the Google Sheet and is deployed separately.

## Setting up

1. Clone the repository and go to its folder:

   ```
   git clone https://github.com/sridar2/expense-manager.git
   cd expense-manager
   ```

2. Install the JavaScript dependencies. Use `npm ci` so the versions in `package-lock.json` are used exactly:

   ```
   npm ci --ignore-scripts
   ```

3. Build the security bundle used by the web app (`www/js/security.bundle.js`):

   ```
   npm run build
   ```

4. Copy the web app into the Android project, and update the Capacitor plugins:

   ```
   npx cap sync android
   ```

5. Build and run the app:

   - In Android Studio: open the `android/` folder, wait for Gradle sync to finish, then press Run.
   - From a terminal: `cd android && ./gradlew assembleDebug`. The debug APK is written to `android/app/build/outputs/apk/debug/`.

Run step 4 again after changing anything in `www/`, otherwise the phone keeps the old copy of the web app.

## Notes

- Generated files (`node_modules/`, build output and the security bundle, if it isn't committed) are listed in `.gitignore`. Never commit signing keys, the Google service files or any card, account or UPI details.
- The app identifier is `com.trackerit.expenses`.
