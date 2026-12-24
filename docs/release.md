# Release the app

These steps use [EAS](https://docs.expo.dev/eas/), Expo's build service, which needs no Mac. It has a free plan with a monthly limit. You also need an [Apple Developer](https://developer.apple.com/programs/) account for iOS and a [Google Play Console](https://play.google.com/console/) account for Android. Both cost money.

## Before the first build

- [ ] Your API follows the [contract](api-contract.md) and is reachable over HTTPS.
- [ ] `app.json` has your name, icon, and app IDs. See [Name, icon, and app ID](customize.md#name-icon-and-app-id).
- [ ] You have a privacy policy on a web page. Both stores ask for its address.
- [ ] You have a web page where people can ask to delete their account without the app. Google requires it, and the app's own button doesn't replace it.
- [ ] You added [crash reports](customize.md#crash-reports).

## Build and try it

1. Sign in, and connect the project to your Expo account:

   ```sh
   pnpm dlx eas-cli login
   pnpm dlx eas-cli init
   ```

2. Set the API's address for each kind of build:

   ```sh
   pnpm dlx eas-cli env:create --environment preview --name EXPO_PUBLIC_API_URL --value https://staging.example.com --visibility plaintext
   pnpm dlx eas-cli env:create --environment production --name EXPO_PUBLIC_API_URL --value https://api.example.com --visibility plaintext
   ```

3. Build a version for your own phones, and test it. It behaves differently from Expo Go:

   ```sh
   pnpm dlx eas-cli build --profile preview --platform all
   ```

The build stops early if the API's address is missing or isn't HTTPS, or if a production build still has the sample app ID.

Test at least these on a real phone: sign up, close the app fully and open it again, turn on airplane mode, open a link while the app is closed, use the largest text size, and turn on VoiceOver or TalkBack.

## Publish

```sh
pnpm dlx eas-cli build --profile production --platform all
pnpm dlx eas-cli submit --profile production --platform all
```

EAS raises the build number each time. Raise `version` in `app.json` yourself when people should see a new version.

Submitting sends the build to TestFlight and Google Play's testing track. From there, release it in App Store Connect and the Play Console. The first Android upload must be done by hand in the Play Console.

Give the reviewers an account to sign in with, or they reject the app. Both stores also ask what data you collect. The starter itself collects an email address and what people write.

## After the release

- Old versions stay in use for months, so never remove something from your API that a released app needs.
- Upgrade Expo every few months: `pnpm add expo@latest`, then `pnpm expo install --fix`, and read the [changelog](https://expo.dev/changelog). The stores stop accepting apps built with old versions of their tools.
