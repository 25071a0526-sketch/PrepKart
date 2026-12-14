# PrepKart

Topic-wise DSA question tracker. Questions open on LeetCode, Codeforces, CodeChef, HackerRank and HackerEarth. React Native (Expo), one codebase for Android and iOS.

## Get the APK without installing Android Studio
1. Create a new GitHub repository and upload everything in this folder, including the hidden `.github` folder.
2. Open the repository's **Actions** tab and wait for "Build Android APK" to finish (usually several minutes).
3. Download **prepkart-apk** from the run, unzip it and install the APK on your phone (allow installs from unknown sources).

## Turn on Google sign-in
1. In Google Cloud Console create a project and set up the OAuth consent screen. Add yourself as a test user.
2. Create an OAuth client of type **Web application**. Copy its client ID into `src/config.js`.
3. Create a second OAuth client of type **Android**: package `com.prepkart.app`, SHA-1 from the "Show the SHA-1" step of the Actions run.
4. Push the change and install the new APK.

The APK is signed with the shared debug key, which is fine for testing. Use your own release key before publishing to the Play Store.
iOS needs an extra URL scheme for Google sign-in; this setup covers Android.

## Run on your computer
    npm install
    npx expo start
Expo Go shows the app, but Google sign-in only works in the installed APK.

## Profile and platform linking
Type a username in Profile and tap Link. No passwords are used.

| Platform | What is read | Source |
| --- | --- | --- |
| Codeforces | solved problems, topics, daily submissions | official API |
| LeetCode | solved totals, topics, daily submissions, last 20 accepted | unofficial GraphQL |
| HackerRank | recent solves (up to 100), daily submissions | unofficial REST |
| CodeChef | solved total | profile page text |
| HackerEarth | nothing; counted from ticks | none |

Only the parsers are tested, against made-up responses. None of these has been run against a real account yet.
A day counts toward the streak when you tick or revise a question, or a synced platform shows an accepted solve.

Tests: `node --loader ./tools/loader.mjs tools/test.mjs`

## Data
Everything is stored on the phone, per account. It does not sync between phones yet.

LeetCode slugs and difficulty were matched against the `algo-coach-mcp` dataset. Codeforces problems come from a July 2024 public scrape; their difficulty is estimated from solve counts.
HackerEarth links came from web search. CodeChef and HackerRank links were written by hand: check them.
Platform names and logos belong to their owners (icon paths from Simple Icons). Check each brand's rules and terms before publishing.

See DEPLOYMENT.md to release it and ANTIGRAVITY_PROMPT.md to finish it with Antigravity.
