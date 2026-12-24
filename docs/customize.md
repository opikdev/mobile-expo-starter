# Customize the starter

## Name, icon, and app ID

All of these are in `app.json`:

- `name` is the name under the icon.
- `scheme` starts the app's links.
- `ios.bundleIdentifier` and `android.package` identify the app in the stores, such as `com.acme.notes`. Choose them before the first release, because they can't change after it. Android allows no hyphens.

Replace the pictures in `assets/images/`, and keep their sizes. The splash screen's color is `backgroundColor` in `app.json`.

## Colors and text

Colors for light and dark are in `src/lib/theme.ts`, and text sizes in `src/components/text.tsx`. `pnpm test:e2e` fails when text is too faint to read.

The components use React Native's own `StyleSheet`. If you'd rather write Tailwind classes, add [Uniwind](https://uniwind.dev) or [NativeWind](https://www.nativewind.dev).

## Add a feature

Follow the [add-feature skill](../.agents/skills/add-feature/SKILL.md). It works for people too.

## Show a change at once

People expect a tap to work immediately, also on a slow connection. Show the new value while the request is on its way, and let it fall back by itself if the request fails:

```tsx
const tick = useMutation({
  mutationFn: (done: boolean) => api.setTaskDone(task.id, done),
  // Returned, so the new value stays until the list has it too.
  onSettled: () => refreshTasks(),
});
const done = tick.isPending ? tick.variables : task.done;
```

Show `errorMessage(tick.error)` when it fails. Don't do this for things people must be sure of, such as payments.

## Remove the notes

1. Delete `src/features/notes/`, `src/app/(tabs)/(notes)/`, and `describe('notes')` in `test/app.test.tsx`.
2. Add your own first tab as `src/app/(tabs)/index.tsx`, and change the tab in both `src/app/(tabs)/_layout.tsx` and `_layout.web.tsx`.
3. Remove the notes from `scripts/sample-api.ts`, `docs/api-contract.md`, `.maestro/notes.yaml`, and `e2e/app.spec.ts`. The remaining tests in `test/app.test.tsx` and `test/sample-api.test.ts` use notes too, to see that signing in worked and that people can't reach each other's data. Change those to something of yours.
4. Change the words about notes in `src/features/account/delete-account.tsx` and `src/app/+not-found.tsx`.

## Add a package with native code

Expo Go contains a fixed set of native modules. Most packages named `expo-*` work in it. For others, such as payments or maps, build your own version of Expo Go once:

```sh
pnpm expo install expo-dev-client
pnpm expo run:ios
```

Use `run:android` for Android. After that, `pnpm dev` opens your version. It needs Xcode or Android Studio, or a [build in the cloud](https://docs.expo.dev/develop/development-builds/create-a-build/). `pnpm test:phone` only works with Expo Go, so change `appIds` in `scripts/test-phone.ts` to your app ID.

## Sign in with Google or Apple

Apple requires its own sign-in, or a similar private one, in apps that offer Google's. Add [`expo-apple-authentication`](https://docs.expo.dev/versions/v58.0.0/sdk/apple-authentication/) and [Google's](https://docs.expo.dev/guides/google-authentication/), send the identity token they return to your API, and let the API answer with a session token. Then call `startSession(token)`.

## Push notifications

Follow [Expo's guide](https://docs.expo.dev/push-notifications/overview/). Ask for permission at the moment it helps, such as after someone sets a reminder. iOS lets an app ask only once. Remove the phone's push token from your API when someone signs out.

## Crash reports

Add [Sentry](https://docs.expo.dev/guides/using-sentry/) or a similar service before the first release. Without one, you won't know when the app crashes on someone's phone. Never send tokens or note text to it.

## Updates without the stores

[EAS Update](https://docs.expo.dev/eas-update/introduction/) can send new JavaScript to installed apps. It isn't set up, because it needs an Expo account.
