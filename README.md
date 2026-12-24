# Mobile Expo starter

An iOS and Android app in Expo and React Native, with accounts, saved sessions, and a sample feature. It runs on your phone with one command, and works with any API that follows its [contract](docs/api-contract.md).

[![CI](https://github.com/opikdev/mobile-expo-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/opikdev/mobile-expo-starter/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Features

- **One command to run:** `pnpm dev` starts the app and a sample API. No backend, accounts, or settings file, and a phone on your network finds the API by itself.
- **Accounts that are finished:** sign up, sign in, sign out, and delete the account in the app, which both stores require.
- **Sessions kept safely:** the token lives in the iOS Keychain or Android Keystore, stays out of backups, and is forgotten after a reinstall.
- **Made for weak connections:** requests time out, a retry never saves a note twice, two devices can't silently overwrite each other, and unsaved text isn't lost by accident.
- **Feels like the platform:** native tabs, headers, and dialogs, light and dark colors, larger text, and screen reader labels.
- **Tested for real:** tests run every screen against the sample API. One more test taps through the app on a simulator or emulator.
- **Ready for the stores:** build settings for EAS, a check that stops a build with missing settings, and a release checklist.
- **Agent-ready:** `AGENTS.md`, skills, and checks that keep coding agents on track.

It leaves out what many apps never need, such as push notifications, translations, and a UI kit. [Customize the starter](docs/customize.md) shows how to add them.

## Quick start

You need Node 26 or later, pnpm, and the [Expo Go](https://expo.dev/go) app on your phone:

```sh
git clone https://github.com/opikdev/mobile-expo-starter
cd mobile-expo-starter
pnpm install
pnpm dev
```

Connect the phone to the same Wi-Fi as your computer, and scan the code in the terminal. Then sign in as `demo@example.com` with the password `demo-password-123`.

If the Wi-Fi blocks this, connect an Android phone with a USB cable and run `pnpm dev --android --localhost`. It needs [adb](https://developer.android.com/tools/adb) and USB debugging.

No phone at hand? Press `i` for the iOS Simulator, which needs Xcode, `a` for an Android emulator, which needs Android Studio, or `w` for a preview in the browser.

## Start your own project

Create a renamed copy with [pik](https://github.com/opikdev/pik). It downloads this starter's latest release, then sets your project name and GitHub owner:

```sh
pik new mobile-expo-starter my-app
```

Or select **Use this template** on GitHub. That copy keeps the name `mobile-expo-starter` and the owner `opikdev`, so follow `pik.yaml` by hand: swap the `replace` text, delete the `exclude` paths, and run the `setup` commands.

## Usage

`pnpm dev` needs no settings. To change one, copy `.env.example` to `.env`. To start over with new sample data, delete `.data`.

| Task | Command |
|---|---|
| Run lint, types, tests, the production bundles, and repo checks | `pnpm verify` |
| Test the browser preview, with accessibility checks | `pnpm test:e2e` |
| Tap through the app on a running simulator or emulator | `pnpm test:phone ios`, or `android` |
| Add a package | `pnpm expo install <name>`, which picks the version that fits |

The browser test needs Chromium. Install it once with `pnpm exec playwright install chromium`. The phone test needs [Maestro](https://docs.maestro.dev/getting-started).

To connect your own API, set `EXPO_PUBLIC_API_URL`, and check it against the [API contract](docs/api-contract.md). To change the look, add native features, or remove the notes, see [Customize the starter](docs/customize.md). Before you publish, read [Release the app](docs/release.md).

## Project structure

| Path | Purpose |
|---|---|
| `src/app/` | Screens. Each file is one, and its path is its link |
| `src/features/` | The code behind the screens. `notes` is the sample |
| `src/components/` | Shared UI components |
| `src/lib/` | Requests, session, colors, and forms |
| `scripts/` | `pnpm dev`, the sample API, and the release check |
| `test/`, `e2e/`, `.maestro/` | Tests of screens, the browser preview, and a phone |
| `docs/` | [Architecture](docs/architecture.md), guides, and [decisions](docs/decisions/) |

There's no `ios` or `android` folder. Expo creates them from `app.json` when it builds the app.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request, and follow the [code of conduct](CODE_OF_CONDUCT.md).

## Security

Report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
