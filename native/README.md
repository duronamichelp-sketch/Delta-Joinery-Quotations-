# Delta Joinery Workstation native prototypes

These online-only shells use the existing HTTPS Workstation. No database or website changes. Capacitor's remote server URL is intended for development/live reload; this is an internal prototype, not an App Store-ready native implementation. Browser parity must be verified, including authentication and redirects, cloud sync, PDF/blob downloads, clipboard, WebGL, touch, rotation, and file inputs. Desktop external navigation opens in the system browser; cross-origin sign-in may require additional integration. No production signing credentials are included.

## Android
Node 22, JDK 21, Android SDK 35. In native/mobile run npm install, npx cap add android, npx cap sync android, then cd android and ./gradlew assembleDebug. The debug APK is for testing only; configure a private persistent release signing key before employee distribution.

## iOS
On a Mac with Xcode: in native/mobile run npm install, npx cap add ios, npx cap sync ios, npx cap open ios. Select your Apple development team and sign in Xcode. Free personal signing has limitations; App Store distribution requires membership. No unsigned IPA can be installed on ordinary iPhones.

## Desktop
In native/desktop run npm install and npm run dist on Windows or macOS. Unsigned builds may trigger OS warnings. Installers must be tested before distribution. The web version stays unchanged.
