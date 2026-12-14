# Deployment Guide

## 1. Configure Credentials (Required Before Release)
1. **Google Cloud Console:**
   - Create a project and configure the OAuth consent screen.
   - Create a **Web application** OAuth client and paste its Client ID into `GOOGLE_WEB_CLIENT_ID` in `src/config.js`.
   - Create an **Android** OAuth client with package `com.prepkart.app` and the SHA-1 of your signing key (debug SHA-1 for testing, Play App Signing SHA-1 for production).
2. **Firebase Console:**
   - Enable **Authentication → Google** and **Cloud Firestore**.
   - Paste your Firebase web config into `FIREBASE_CONFIG` in `src/config.js`.
   - Deploy security rules: `firebase deploy --only firestore:rules`.

## 2. Test Build (APK)
- Via GitHub Actions: push to GitHub and download `prepkart-apk` and `prepkart-aab` from the **Actions** tab.
- Via EAS: `npx eas-cli build -p android --profile preview`

## 3. Production Build (Signed AAB for Play Store)
1. Register a Google Play Console account and complete identity verification.
2. Build a signed AAB with EAS managed credentials (keystore is stored securely by Expo, never committed to git):
   ```bash
   npx eas-cli login
   npx eas-cli build -p android --profile production
   ```
3. Add the Play App Signing SHA-1 from **Play Console → Setup → App integrity** as an Android OAuth client in Google Cloud Console.
4. Host `PRIVACY_POLICY.md` at a public URL (e.g. GitHub Pages) and paste the URL into Play Console.
5. Complete the Store Listing and Data Safety forms using `PLAY_STORE.md`.
6. Run closed testing (12 testers for 14 days for new personal accounts) before submitting to production.
