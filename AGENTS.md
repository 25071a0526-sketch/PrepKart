# PrepKart project rules
- Expo / React Native app. Entry: App.js. Logic in src/. Data in src/data.json.
- The app lists questions and links out. It never hosts or solves problems.
- Never ask for or store a coding platform's password or session cookie.
- Never invent a problem URL, API response, key, or test result. If something cannot be verified, say so.
- Never commit secrets, keystores or service account files.
- Run `npm test` and `npx expo export --platform android` before calling a change done.
- Keep existing saved data working: storage keys start with `prepkart:`.
- Unofficial platform endpoints stay isolated in src/sync.js, and a failure there must not break manual ticking.
- Ask before anything that costs money, publishes, or deletes data.
