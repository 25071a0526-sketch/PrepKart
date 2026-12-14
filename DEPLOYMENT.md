# Deployment

## 1. Test build (free)
1. Create a private GitHub repository and upload this folder, including `.github`.
2. Actions tab, "Build Android APK", download the artifact, install it on your phone.

## 2. Google sign-in (free)
1. Google Cloud Console: new project, OAuth consent screen, add test users.
2. Web application client: put its ID in `src/config.js`.
3. Android client: package `com.prepkart.app` with the SHA-1 printed by the Actions run.
When you change signing keys (release key, Play App Signing), add each new SHA-1 as another Android client.

## 3. Play Store
1. Register a Play Console account (one-time 25 USD fee) and verify your identity.
2. New personal accounts must run a closed test with at least 12 testers for 14 days in a row before production access. Check the current rule: https://support.google.com/googleplay/android-developer/answer/14151465
3. Build a signed AAB: `npx eas-cli build -p android --profile production` (needs a free Expo account).
4. Host a privacy policy (GitHub Pages works) and give a way to request account deletion.
5. Upload the AAB, complete the listing, content rating and data safety forms.

## Before going public
- Check the name PrepKart is free to use.
- Check each platform's brand and API terms. Unofficial endpoints can break or be refused.

## iOS (later)
Needs an Apple Developer account (paid yearly), a Google sign-in URL scheme, and Apple's sign-in requirements reviewed.
