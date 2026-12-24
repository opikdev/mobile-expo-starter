# Agent guide

An iOS and Android app in Expo and React Native that calls a separate API. `notes` is the sample feature.

| Path | Purpose |
|---|---|
| [docs/architecture.md](docs/architecture.md) | How screens, requests, and the session work together |
| [docs/api-contract.md](docs/api-contract.md) | What the app expects from an API |
| [docs/customize.md](docs/customize.md) | How to change the look, add native features, and remove notes |
| [docs/release.md](docs/release.md) | How to build the app and publish it in the stores |
| [docs/decisions/](docs/decisions/) | Why it's built this way |
| `.agents/skills/` | Step-by-step guides for recurring tasks |
| `.mcp.json` | MCP servers for this project |

## Commands

| Task | Command |
|---|---|
| Run the app and the sample API | `pnpm dev`, which prints the address |
| Run all gates | `pnpm verify` |
| Test the browser preview | `pnpm test:e2e` |
| Test on a running simulator or emulator | `pnpm test:phone ios`, or `android`. Needs Maestro |
| Add a package | `pnpm expo install <name>`, never `pnpm add`, for anything that runs in the app |
| Move all packages to the versions that fit Expo | `pnpm expo install --fix` |

## Rules

- Run `pnpm verify` before committing or calling work done. For changes to screens, run `pnpm test:e2e` too, and `pnpm test:phone` if a simulator is available.
- If the check blocks you, fix the cause. Never edit `.agents/check.sh`, `.githooks/`, or the harness workflow to get past it, and never use `--no-verify`. If the request can't be done without that, stop and ask.
- After cloning, run `git config core.hooksPath .githooks` once to turn on the hook. It runs `.agents/check.sh` only, so still run `pnpm verify`.
- To add a feature, follow the [add-feature skill](.agents/skills/add-feature/SKILL.md).
- Expo and React Native change often. Look things up in `https://docs.expo.dev/versions/v58.0.0/` or <https://docs.expo.dev/llms.txt> before you use one of their APIs.
- Call the API only from a feature's `api.ts`, through `request()`. Tests enforce this.
- Keep the token in `src/lib/token-store.ts` only. Never log it, put it in a link, or save it anywhere else.
- Everything in `EXPO_PUBLIC_` settings and in the app itself can be read by anyone who has the app. Keep secrets in the API.
- Keep files in `src/app/` small: they choose a screen's title and layout, and the rest lives in `src/features/`. Every file there becomes a screen, so put nothing else in it.
- Features don't import each other. Share code through `src/lib/` or `src/components/`. Tests enforce this.
- Never create or edit `ios/` or `android/`. Change `app.json` instead.
- Wrap text in `Text` from `src/components/text.tsx`, take colors from `useColors()`, and let text grow with the phone's text size. Only text in a header needs a limit, with `maxFontSizeMultiplier`.
- Don't give `Pressable` a style function inside `<Link asChild>`, which drops it. Style a view inside it, as `note-list.tsx` does.
- Give every field a label with `TextField`, and every control that only shows an icon an `accessibilityLabel`.
- Ask with `ask()` before anything that can't be undone, and with `useLeave()` before a screen with unsaved text closes.
- When the app needs something new from the API, change `scripts/sample-api.ts` and `docs/api-contract.md` together.
- Don't edit files listed in `.baseline.sha256`. They come from [opikdev/starters](https://github.com/opikdev/starters).
- Fix any doc your change makes wrong, in the same change.
- Record significant decisions with the `record-decision` skill.
