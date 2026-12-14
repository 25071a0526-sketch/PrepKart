# Google Play Store Listing & Data Safety

## App Title
PrepKart — DSA Question Tracker

## Short Description (≤ 80 chars)
Track 1,390+ DSA problems by topic across 5 coding platforms with streaks.

## Full Description
PrepKart helps you organize your Data Structures & Algorithms interview prep in one place.

- **20 DSA Topics, 1,390+ Curated Questions:** Arrays, Binary Search, Trees, Binary Search Trees, Graphs, Dynamic Programming, Tries, Segment Trees, and more.
- **Link Out to Major Platforms:** Open problems directly on LeetCode, Codeforces, CodeChef, HackerRank, and HackerEarth.
- **Public Profile Sync:** Optionally link your public usernames to pull solved counts, topic tags, and submission heatmaps (no passwords or cookies).
- **Spaced Revision & Weak Topics:** Track what is due for 7-day revision and get 5 suggested questions from your weakest topics.
- **Private Notes & Custom Lists:** Keep your own approach notes and organize custom study lists.
- **Streaks & Daily Reminders:** Maintain your daily solve streak with optional notifications that only trigger if you haven't solved a problem yet today.
- **Cloud Sync & Guest Mode:** Start as a guest on your phone, or sign in with Google to sync progress across devices.

---

## Play Console Data Safety Answers (from actual code)

| Question | Answer | Code Reference |
| --- | --- | --- |
| Does the app collect or share user data? | **Yes** (collects if signed in / syncing) | `src/auth.js`, `src/cloud.js` |
| Is all data encrypted in transit? | **Yes** (HTTPS for Firebase & platform APIs) | `src/sync.js`, `src/firebase.js` |
| Do you provide a way for users to request data deletion? | **Yes** (in-app "Delete account & data") | `src/screens/ProfileScreen.js`, `src/cloud.js` |
| Data types collected: Name, Email, User ID | Collected (optional, only with Google Sign-In) | `src/auth.js` |
| Data types collected: App activity / User-generated content | Collected (ticks, saved, lists, private notes) | `src/cloud.js`, `users/{uid}` |
| Data shared with third parties? | **No** (no ad networks or analytics brokers) | — |
| Account required? | **No** (Guest mode available) | `src/screens/LoginScreen.js` |

---

## Screenshot Checklist
Capture 4–6 portrait screenshots (1080×1920 or 1080×2400) on a real device or emulator:
1. **Topics Grid & Question of the Day** (light mode)
2. **Topic Problem List** with difficulty/platform filters and private note icon
3. **Revise Tab** showing Weak Topics (5 suggested questions) & 7-day revision
4. **Profile Tab** showing total solved, streak cards, heatmap, and linked platforms
5. **Dark Mode** Topics or Profile view
