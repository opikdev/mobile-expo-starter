---
name: add-feature
description: Add a feature to the app, from the API call to the screen and its tests. Use whenever a request adds a new kind of thing, such as tasks, photos, or messages, or a new screen or tab.
---

# Add a feature

`notes` is the example for every step. Read its files first, and copy their shape. These steps call the new feature `tasks`.

1. **Contract.** Add the endpoints to `docs/api-contract.md` and `scripts/sample-api.ts`, with sample data for the demo account. That data is only created once, so run `pnpm dev --fresh` to see it, or delete `.data`. Check that people only reach their own data, and delete it in `deleteUser()`. Add a test to `test/sample-api.test.ts`.
2. **Requests.** Write `src/features/tasks/api.ts` with `request()`. Send an `Idempotency-Key` when you create something, and `If-Match` when a save could overwrite what someone typed on another device. A simple switch, such as done or not done, doesn't need it.
3. **Queries.** Write `queries.ts`. Start every key with the feature's name. Page lists that can grow.
4. **Input.** Describe valid input in `schema.ts`, and use `useForm()` with `TextField`. Its values are always text, so use `''` for an empty choice, and convert it in `api.ts`. On a screen of its own, call `useLeave(form.dirty)`, so nothing typed gets lost.
5. **Changes that show at once.** For a small change, such as ticking something off, see [Show a change at once](../../../docs/customize.md#show-a-change-at-once).
6. **Screens.** Build them in `src/features/tasks/`, and add small files for them in `src/app/(tabs)/`. For a new tab, add a folder with its own `_layout.tsx`, as `settings` has, and add the tab to both `src/app/(tabs)/_layout.tsx` and `_layout.web.tsx`. Native controls, such as date pickers and switches, come from [`@expo/ui`](https://docs.expo.dev/versions/v58.0.0/sdk/ui/). Some show nothing in the browser preview, so add a `.web.tsx` file next to the component, and fake it in `test/setup.ts`. Look up icon names for `sf` in Apple's SF Symbols and for `md` in Material Symbols.
7. **Every state.** Show `Loading`, `LoadError` with a retry, and words for an empty list. Put forms in `FormScreen`, so the keyboard doesn't cover them. Ask with `ask()` before anything that can't be undone.
8. **Tests.** Add them to `test/`, as in `test/app.test.tsx`: the normal path, a failed save, and a phone without a connection. Add the screen to `e2e/app.spec.ts` with `expectAccessible()`, and to `.maestro/`.
9. **Check.** Run `pnpm verify` and `pnpm test:e2e`. Then look at the screen in `pnpm dev`, in light and dark, and with the largest text size.
10. **Docs.** Add the folder to the table in `docs/architecture.md`, and a line under `## [Unreleased]` in `CHANGELOG.md`.
