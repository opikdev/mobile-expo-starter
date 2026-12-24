# 001. Expo, without native folders in the repo

- **Status**: accepted
- **Context**: People need a new app running on a phone quickly, often without Xcode or Android Studio. Native projects in the repo are the hardest part to upgrade, and most code never touches them.
- **Decision**: Use Expo with Expo Router. Expo creates `ios/` and `android/` from `app.json` at build time, and Git ignores them. Every included package works in Expo Go.
- **Consequences**:
  - The app runs on a phone with one command, and one codebase serves both platforms.
  - Upgrades change versions in `package.json` instead of native projects.
  - A package that Expo Go doesn't contain needs a development build. [Customize the starter](../customize.md#add-a-package-with-native-code) shows how.
  - Expo picks the versions of its packages, so Renovate leaves those alone.
