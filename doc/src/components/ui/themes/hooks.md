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
  caller report a different part, accept a `hookPart` prop as `Avatar` does, e.g.
  `<Avatar hookPart="reply-avatar">`.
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
for example `var(--composer-background, var(--md-sys-color-surface-container-high))`, so
themes can change them without a selector. Use `-background`, `-foreground` and
`-radius` for the common cases.

## Reference

The [Theming Reference](../../../theming/reference.md) is generated from the source, so
don't edit it by hand. Regenerate it after adding or changing hooks or variables, and
commit it with your change:

```sh
mise theming:reference
```

Themes depend on these names, so avoid renaming or removing a hook or variable once
it has been released. If you must rename a variable, read the new name first and fall
back to the old one, as in `var(--header-block-size, var(--header-height, 48px))`, so
existing themes keep working.
