# 002. A session token in secure storage

- **Status**: accepted
- **Context**: A phone app has to remember who is signed in. Cookies are unreliable in React Native, `AsyncStorage` keeps plain text, and refresh tokens add races that sign people out by accident.
- **Decision**: The API returns one long-lived session token. The app keeps it in the iOS Keychain or Android Keystore with `expo-secure-store`, readable only on that device while it's unlocked, and sends it as a bearer token.
- **Consequences**:
  - Other apps, backups, and a new phone can't get the token.
  - The API can end a session at any time, and the next request shows the sign-in screen.
  - Moving to a new phone means signing in again.
  - Code that runs while the phone is locked can't read the token. Change `keychainAccessible` if you add background work.
  - The Keychain survives deleting the app, so `token-store.ts` forgets the token after a reinstall.
