# Paste everything below into Antigravity (open the prepkart-app folder first, use Planning mode)

You are the lead mobile engineer for PrepKart, an existing Expo (React Native) app in this folder. It is a topic-wise DSA question tracker that links to LeetCode, Codeforces, CodeChef, HackerRank and HackerEarth, with a LeetCode-style profile. Turn it into a release-ready Android app. Read README.md, AGENTS.md, App.js and src/ before changing anything.

## How to work
1. First give me an implementation plan with phases and wait for my approval.
2. Finish one phase at a time. After each, show what you ran, the result, and what is still unverified. Commit after each phase.
3. When a step needs me (an account, a login, a payment, a key, a physical phone, a username), stop and give me exact click-by-click steps, then continue.
4. Do not report something as working unless you ran it. Do not use mock data to make a failing feature look finished.

## Phase 1: Baseline
- Install dependencies, run `npm test`, run the app on an emulator or my phone, and fix anything that fails.

## Phase 2: Platform linking (highest risk, never run against real accounts)
- Ask me for my usernames. Test each adapter in src/sync.js against the real service and fix parsers to match real responses. Save sanitised responses as test fixtures.
- Read each platform's current terms. Tell me which integrations are risky for a public release, and add a switch to disable any adapter.
- Add timeouts, retry with backoff, "last synced" time, and refresh on app open at most once every 6 hours.
- HackerEarth has no adapter. Add one only if you find a permitted public source.

## Phase 3: Question bank
- Write a link checker for all entries in src/data.json. Respect rate limits. Treat bot blocks as "unknown", not "dead".
- Remove or replace dead and premium-only links, using only URLs you have opened or that come from an official listing.
- Grow Binary Search Trees (33 now) and CodeChef (very few) with real, checked problems, up to about 70 per topic.
- Refresh Codeforces difficulty from the official `problemset.problems` ratings.

## Phase 4: Accounts and cloud sync
- Firebase Authentication with Google, plus Firestore with offline support.
- Store ticks, saved questions, revision dates, handles and sync summaries under users/{uid}.
- Security rules: a user can read and write only their own documents. Write rules tests.
- Merge existing on-device data into the account on first sign-in without losing anything.
- Add in-app account and data deletion.

## Phase 5: Features
- Daily reminder notification with a time picker (expo-notifications), only if the day has no solve.
- A private note on each question.
- Custom lists, and sharing a profile summary as an image.
- A weak-topics card with 5 suggested questions.

## Phase 6: Quality
- Move App.js into screens and components with proper navigation, keeping behaviour the same.
- Loading, empty, offline and error states. Accessibility labels and 48dp touch targets. Light and dark mode.
- Unit tests for sync, stats, streaks across midnight and time zones; a smoke end-to-end test with Maestro.
- Crash reporting.

## Phase 7: Release
- App icon, splash screen and adaptive icon of our own design (no platform or Amazon logos in them).
- Release keystore or EAS managed credentials. Never commit it.
- Build a signed AAB and APK. Update the GitHub Actions workflow.
- Write the privacy policy, Play Store listing text, screenshots and data safety answers from what the code really does.
- Walk me through DEPLOYMENT.md step by step.

## Done means
Fresh clone builds; tests pass; Google sign-in works on a real phone; each enabled platform shows numbers matching my real profile; no dead links in the checker report; nothing secret in git. End with a list of what you could not verify.
