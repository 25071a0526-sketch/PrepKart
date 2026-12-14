# PrepKart Privacy Policy

Last updated: December 14, 2026

PrepKart ("we", "our", or "the app") is a topic-wise Data Structures and Algorithms (DSA) question tracker for Android.

## 1. Information We Collect
- **Google Sign-In (optional):** If you sign in with Google, we receive your Google display name, email address, profile photo URL, and Firebase user ID (`uid`). You can also use PrepKart as a Guest without signing in.
- **Study Progress & Preferences:** Solved question timestamps, saved/bookmarked questions, custom lists, revision dates, private notes, daily reminder time, and linked platform usernames/summaries.
- **Public Coding Platform Profiles (optional):** When you enter a username for Codeforces, LeetCode, HackerRank, or CodeChef and enable sync, the app fetches **only public profile statistics** by username. PrepKart never asks for, reads, or stores passwords or session cookies for any coding platform.

## 2. How We Store & Use Data
- Data is stored locally on your device using AsyncStorage (`prepkart:*` keys).
- If you sign in with Google and Firebase is configured, your progress (`users/{uid}`) is synced to Google Cloud Firestore so your progress stays backed up and available across devices.
- PrepKart does not sell your personal data, does not display third-party ads, and does not include third-party advertising trackers.

## 3. Data Retention & Account Deletion
You can delete your account and all associated data at any time directly inside the app:
1. Open **Profile**.
2. Tap **Delete account & data** and confirm.
This permanently deletes your Firestore document (`users/{uid}`), deletes your Firebase Authentication account, and clears local progress on your device.

## 4. Contact
For privacy questions or deletion requests, contact the repository/app maintainer listed on the Google Play Store listing.
