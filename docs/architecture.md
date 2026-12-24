# Architecture

The app has no server of its own. It calls one API, whose address is set when the app is built.

```mermaid
flowchart LR
  screen[Screen in src/app] --> feature[Feature: form or list]
  feature --> query[TanStack Query]
  query --> api[Feature's api.ts]
  api --> request[lib/request.ts]
  request --> server[(Your API)]
  request -- 401 --> session[lib/session.ts]
  session --> store[Keychain or Keystore]
  session --> guard[src/app/_layout.tsx shows the sign-in screens]
```

## Which file does what

| Path | Purpose |
|---|---|
| `src/app/_layout.tsx` | Restores the session behind the splash screen, then shows the signed-in or signed-out screens |
| `src/app/(tabs)/` | The signed-in screens. `(notes)` and `settings` are the two tabs |
| `src/app/(tabs)/_layout.web.tsx` | Tabs for the browser preview, because native tabs look wrong there |
| `src/features/account/` | Sign up, sign in, sign out, and account deletion |
| `src/features/notes/` | The sample feature |
| `src/lib/request.ts` | The only code that calls the network: adds the token, times out, and turns failures into errors |
| `src/lib/problem.ts` | Error types, and the words people see for them |
| `src/lib/session.ts`, `src/lib/token-store.ts` | Who is signed in, and where the token is kept |
| `src/lib/query-client.ts` | Loads fresh data when the app comes back or the connection returns |
| `src/lib/api-url.ts` | Finds the API |
| `src/lib/use-form.ts`, `src/lib/use-leave.ts` | Check a form, show errors next to its fields, and ask before unsaved text is lost |
| `scripts/dev.ts` | `pnpm dev`: finds a free port, and runs Expo and the sample API |
| `scripts/sample-api.ts` | The sample API, which tests use too |

## Sessions

1. Signing in returns a token, which `token-store.ts` saves in the iOS Keychain or Android Keystore, on this device only.
2. `request()` sends it as `Authorization: Bearer <token>`.
3. When the API answers `unauthorized`, the app deletes the token and shows the sign-in screen.
4. Signing out ends the session on the API, then clears the token and all loaded data. Without a connection, the phone still forgets everything, and the API's copy ends when it expires.

iOS keeps Keychain items after an app is deleted. So the app also writes a small file, and when that file is missing, it forgets the old token.

The browser preview keeps the token in `sessionStorage`, which scripts on the page can read. That's fine for a preview, but not for a public web app.

## Links

Every screen has a link made of the `scheme` in `app.json` and its path, such as `mobile-expo-starter://notes/<id>`. A link works when the app is closed too, and the list stays underneath, so people can go back. Someone who isn't signed in sees the sign-in screen, then the list of notes.

## Finding the API

- With `EXPO_PUBLIC_API_URL`, the app always uses that address.
- In `pnpm dev` without it, the app uses the sample API, at the address the phone loaded the app from. "localhost" on a phone is the phone itself.
- A release build without it can't work, so `scripts/check-release.ts` stops the build.

## Tests

| Tests | What they cover |
|---|---|
| `test/app.test.tsx` | Every screen, against the sample API. Only the phone's own modules are faked |
| `test/sample-api.test.ts` | That the sample API behaves as the contract says |
| `test/architecture.test.ts` | The rules about who may call what |
| `e2e/` | The browser preview from sign-up to account deletion, with accessibility checks |
| `.maestro/` | The app in Expo Go on a simulator or emulator |
