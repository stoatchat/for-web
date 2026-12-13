# Adding Theming Hooks

Custom CSS targets the app through selector hooks and theming variables, documented for
theme makers in [Writing a Theme with Custom CSS](../../../theming/custom-css.md).
Themes rely on these staying stable, so treat them as a public API.

## Selector hooks

- Spread `data-component` and `data-part="root"` onto a component's outermost element,
  and give each themeable piece the same `data-component` plus its own `data-part`.
  Every hooked element carries both, so themes never need descendant selectors.
- Shared primitives (like `Header`, `Avatar` or `MenuButton`) take their owner's scope
  rather than using their own name. The header on a channel is `channel-header` and on
  the Friends page `friends-header`, never `header`. Wrap the primitive in
  `<HookScope value="…">` where it is used.
- Inside shared primitives, use `usePart()` from
  `@revolt/ui/components/utils/selectorHooks` so the part is reported under the nearest
  `<HookScope value="…">`. Outside a scope, shared parts emit no attributes. To let a
  caller report a different part, accept a `hookPart` prop as `Avatar` and `Header`
  do, e.g. `<Header hookPart="title">` for the "Conversations" title in the
  `channel-list` scope.
- Give buttons a `data-action` describing what they do (`reply`, `send`).
- Expose state as `data-` attributes:
  - Flags: `data-selected={condition || undefined}`, so the attribute is absent when
    off and themes can test `[data-selected]`.
  - Values: a fixed set of strings, such as `data-kind="dm"`. `data-state` is only for
    `open` / `closed` (or `hidden` / `shown`).
- Don't expose IDs, counts or user content as attributes. Attribute selectors combined
  with `url()` can leak them to another site.

## Variables

Read colours and sizes through `var(--<component>-<property>, <token fallback>)`,
for example `var(--composer-background, var(--md-sys-color-surface-container))`, so
themes can change them without a selector. Use `-background`, `-foreground` and
`-radius` for the common cases.

## Reference and snapshot

The [Theming Reference](../../../theming/reference.md) and
`doc/src/theming/snapshot.json` are generated from the source, so don't edit them by
hand. Regenerate both after adding or changing hooks or variables, and commit them with
your change:

```sh
pnpm --filter client theming:reference
```

The snapshot lists every hook, action, state and variable as an id. Hooks, actions
and states use the selector that targets them, such as
`[data-component="message"][data-part="avatar"]`, and variables use their name.
Each release tag keeps its own snapshot. [Theming Changes](../../../theming/changes.md)
compares them and is generated when the book is built (`mise mdbook:build` or
`mise mdbook`), so it isn't committed. To preview it on its own:

```sh
pnpm --filter client theming:changes
```

Both need the release tags (`git fetch --tags` in a shallow clone).

## Renaming and removing

Themes break silently when a name they use disappears, so renames and removals never
happen in one step. A deprecated name has to ship, still working, in **2 minor
releases**. If it is first deprecated in 0.20.0, it ships in 0.20 and 0.21, and the
removal can be merged once 0.21.0 is released. Theming Changes gives the exact
version for each name.

1. **Deprecate.** Add the old id and its replacement to
   `packages/client/components/ui/themes/deprecations.json`:

   ```json
   {
     "--header-height": "--header-block-size",
     "[data-component=\"member-list\"][data-part=\"name\"]": "[data-component=\"member-list\"][data-part=\"display-name\"]"
   }
   ```

   The generator marks it as deprecated in the reference and records it in the
   snapshot. To remove something with no replacement, use the closest alternative and
   explain in the pull request.

2. **Keep the old name working** during the window:
   - **Variables:** read the new name first and fall back to the old one, as in
     `var(--header-block-size, var(--header-height, 48px))`.
   - **State attribute names** (`data-foo` to `data-bar`): set both attributes.
   - **Component, part and action names, and state values:** an element can't have two
     values for one attribute, so the old and new names can't both be set. Keep setting
     the **old** value during the window, so the deprecation works as an announcement.
     Themes can then match both (`[data-part="title"], [data-part="heading"]`) before
     the switch. Change to the new value only when the window ends.

3. **Remove** once the window has passed. Delete the old name from the source and from
   `deprecations.json`, then regenerate. The generator warns about entries in
   `deprecations.json` that the source no longer sets.

Never remove or rename a name without deprecating it first.

## CI

The **Theming** workflow runs on every pull request except release-please's:

- It regenerates the reference and snapshot, and fails if they differ from what's
  committed.
- It compares the snapshot with the latest release's, and fails if a name was removed
  without being deprecated in a release, or before its window has passed. Run the same
  check locally with
  `node packages/client/scripts/themingChanges.mjs --check`.

If a removal can't wait, for example a hook that leaks data, a maintainer can add the
`theming: allow removal` label. The check then reports removals as warnings instead
of failing.
