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

## Coloured text

`ColouredText` receives its colour only as `--role-color`, so custom CSS can override
it. The text uses the first of these that is set:

1. `--_coloured-text-override`, set by the host component.
2. `--coloured-text-color`, the theme-wide override.
3. The given colour.
4. `--_coloured-text-default`, set by the host component for text without a colour
   of its own.
5. The inherited colour.

Set the private variables through `class` on the `ColouredText` span itself, never on
a container, so nested coloured text such as mentions doesn't inherit them. Set each
one to the theme variable alone, without a fallback, for example
`--_coloured-text-override: var(--message-author-color)`, so it stays unset when the
theme doesn't set it.

Overrides must be solid colours. Whether the text is painted with `color` or as a
clipped background depends on the given colour, which CSS can't see, so a gradient
override on a solid or uncoloured role is dropped. A solid override replaces a
gradient role entirely.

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
