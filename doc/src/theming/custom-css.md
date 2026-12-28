# Writing a Theme with Custom CSS

Stoat for Web lets you add your own CSS to restyle the client. This guide covers how
to write a theme that keeps working when the app updates. Once you know what to look for,
the [Theming Reference](./reference.md) lists every hook and variable you can use.

## Quick start

1. Open **Settings → Appearance** and scroll down to **Custom CSS**.
2. Make sure **Apply custom CSS** is ticked.
3. Paste or type your CSS. It applies as you type, so you don't need to reload.

```css
/* Purple accent and square avatars */
:root {
  --md-sys-color-primary: #b69df8;
  --avatar-radius: 0%;
}

/* Hide the GIF button in the message composer */
[data-component="composer"][data-action="gif"] {
  display: none;
}
```

Some things to know:

- Your CSS is saved on **this device only**. It is not synced to your account, so
  copy it to each browser or desktop install where you want it.
- The limit is 200,000 characters.
- If a theme hides the app, your custom CSS is turned off for you. If it breaks
  things in a way the app can't detect (for example black text on black), reload or
  restart the app three times within a minute to turn it off. Opening extra tabs or
  windows doesn't count. Either way, you can turn it back on from the message that
  appears, or fix it in settings first.
- In a browser you can also add `?safe` to the end of the address, for example
  `https://example.com/app?safe`. The client then loads once without your CSS, without
  turning it off. Choose **Exit safe mode** (or remove `?safe`) when you're done.

## Choosing an approach

Use the least powerful tool that does the job. The further down this list you go,
the more likely your theme is to break after an update.

| You want to…                                                     | Use                                           |
| ---------------------------------------------------------------- | --------------------------------------------- |
| Change the colour scheme, roundness, fonts                       | [Design tokens](#1-design-tokens) on `:root`  |
| Change one part of the UI (e.g. only the composer's background)  | [Component variables](#2-component-variables) |
| Change something no variable covers, hide things, react to state | [Selector hooks](#3-selector-hooks)           |

### 1. Design tokens

The whole app is coloured from a set of [Material 3 colour roles](https://m3.material.io/styles/color/roles),
exposed as `--md-sys-color-*` variables. Overriding them on `:root` changes every
component that uses that role, so a full recolour often only needs a handful of lines.

```css
:root {
  --md-sys-color-primary: #b69df8;
  --md-sys-color-on-primary: #381e72;
  --md-sys-color-surface-container-low: #1d1b20;
  --md-sys-color-surface-container-high: #2b2930;
  --md-sys-color-on-surface: #e6e0e9;
}
```

Other app-wide tokens include `--borderRadius-*`, `--gap-*`, `--fonts-primary`,
`--fonts-monospace`, `--md-sys-elevation-*`, `--brand-presence-*`, the
`--emoji-size` tokens, and the sizes from **Appearance** settings: `--message-size`,
`--message-group-spacing` and `--avatar-radius`. These aren't in the Theming Reference;
see the [design token reference](../components/ui/themes/reference.md) instead.

The colours chosen in **Appearance** settings are written to a plain `:root` rule in a
stylesheet (not inline styles), and your CSS loads after it, so your `:root` values
win. If your theme only sets some roles, the others still follow the user's settings.
Use `:root` rather than `html`: an `html` selector is less specific, so the app's
`:root` rule beats it.

#### Light and dark palettes

The root element carries `data-theme-mode="light"` or `data-theme-mode="dark"`,
following the app's own setting rather than the operating system's. Use it to give
each mode its own palette:

```css
:root[data-theme-mode="dark"] {
  --md-sys-color-primary: #b69df8;
  --md-sys-color-surface-container-low: #1d1b20;
}

:root[data-theme-mode="light"] {
  --md-sys-color-primary: #6750a4;
  --md-sys-color-surface-container-low: #f7f2fa;
}
```

Don't use `@media (prefers-color-scheme: …)` for this. It follows the operating system,
which may not match the mode chosen in the app.

### 2. Component variables

Most components read a variable of their own first and only fall back to a design token
when it isn't set. For example, the composer's background is
`var(--composer-background, var(--md-sys-color-surface-container-high))`. Setting the
component variable changes just that component:

```css
:root {
  --composer-background: #2a2438;
  --composer-radius: 8px;
  --message-hover-background: rgb(255 255 255 / 4%);
  --server-list-item-size: 40px;
  --header-height: 56px;
}
```

Variables are named `--<component>-<property>`, and most components have
`-background`, `-foreground` and `-radius`. The
[Variables table](./reference.md#variables) lists every one with its default
value. Setting a variable on `:root` applies everywhere. You can also set it on a single
[hooked element](#3-selector-hooks) to change only that element:

```css
[data-component="channel-list"][data-part="root"] {
  --menu-button-selected-background: #3d3450;
}
```

A few variables are set by the app for each element from server or user data, so you
can read them but you shouldn't set them:

- `--role-color` is a role's colour (on mentions, role icons and names).
- `--embed-color` is the colour an embed was sent with. To change the colour used
  when none is sent, set `--embed-accent` instead.

To change how role-coloured names look, set `--message-author-color` (message
authors, including replies) or `--member-list-name-color`. These replace every role
colour, gradients included.
To colour only names without a role colour, set `--message-author-default-color`
or `--member-list-name-default-color` instead. Role colours still show over them.
All of these, and `--coloured-text-color`, only take solid colours: a gradient only
shows on names whose role already has one.

```css
:root {
  --message-author-default-color: #c4b5fd;
  --member-list-name-default-color: #c4b5fd;
}
```

#### See-through surfaces

To show a background image behind the app, put it on the app root and make the
surfaces above it transparent or translucent. Each of these paints its own background:

```css
[data-component="app"][data-part="root"] {
  background: url("https://example.com/wallpaper.jpg") center / cover;
}

:root {
  --app-background: transparent; /* behind the server list and sidebar */
  --app-content-background: rgb(0 0 0 / 40%); /* the chat area */
  /* below the chat on phones */
  --app-content-inset-background: rgb(0 0 0 / 40%);
  --channel-list-background: rgb(0 0 0 / 25%);
  --header-secondary-background: transparent; /* the server name header */
}
```

Server channel lists also have `--channel-list-category-background`, transparent by
default, and `--channel-list-category-dragged-background` for a category while it's
being dragged, which needs to stay solid to be readable.

On phones, `--app-content-inset-background` colours the strip behind the home
indicator below the chat. Leave it out and that strip stays opaque. The area behind
the status bar follows `--app-background` or `--app-content-background`, depending on
whether the sidebar or the chat is showing.

### 3. Selector hooks

When no variable covers what you want, target elements through their **selector hooks**.
These are `data-` attributes the app keeps stable for theme makers:

| Attribute        | Meaning                                                            | Example                                    |
| ---------------- | ------------------------------------------------------------------ | ------------------------------------------ |
| `data-component` | Which component the element belongs to                             | `message`, `server-list`, `channel-header` |
| `data-part`      | Which part of the component it is. The outermost element is `root` | `root`, `avatar`, `author`                 |
| `data-action`    | What a button does                                                 | `reply`, `send`, `members`                 |

Always combine `data-component` with `data-part` or `data-action`. Part names like
`avatar` or `item` are reused by many components:

```css
/* Only avatars in messages, not in the member list or server list */
[data-component="message"][data-part="avatar"] {
  --avatar-radius: 4px;
}

/* The members button in the channel header */
[data-component="channel-header"][data-action="members"] {
  color: var(--md-sys-color-tertiary);
}
```

Every hooked element carries its own `data-component`, so you never need to scope by
ancestor. Write `[data-component="member-list"][data-part="status"]`, not
`[data-component="member-list"] [data-part="status"]`. The descendant form also
matches parts of other components nested inside. For example,
`[data-component="message"] [data-part="avatar"]` would also match avatars in the
message's markdown, which are `[data-component="markdown"][data-part="avatar"]`.

#### State attributes

Many hooked elements also have **state attributes** that describe what's happening,
such as whether an item is selected, unread or muted.

- **Flags** like `data-selected`, `data-unread` or `data-own` are only present while
  they apply. Test for them with `[data-selected]`, and for their absence with
  `:not([data-selected])`.
- **Values** like `data-kind`, `data-state` or `data-level` hold one of a few
  values: `[data-kind="dm"]`, `[data-state="open"]`. The reference lists the possible
  values. Ones marked _dynamic_ come from data, such as a code block's language.

```css
/* Mute unread-less channels more strongly */
[data-component="channel-list"][data-part="item"]:not([data-unread]):not(
    [data-selected]
  ) {
  opacity: 0.6;
}

/* Tint your own messages */
[data-component="message"][data-part="root"][data-own] {
  background: rgb(182 157 248 / 6%);
}

/* Bigger level 1 headings in messages */
[data-component="markdown"][data-part="heading"][data-level="1"] {
  font-size: 1.6em;
}

/* Collapsed sidebar layout */
[data-component="app"][data-part="content"][data-sidebar-collapsed] {
  --app-content-radius: 0;
}
```

The [Selector hooks table](./reference.md#selector-hooks) lists every component, part,
action and state attribute.

## Finding what to target

1. Open your browser's developer tools (<kbd>F12</kbd>, or right-click → **Inspect**) and
   pick the element you want to change.
2. Walk up the element tree until you reach an element with `data-component`. Use its
   `data-component`, `data-part` and any state attributes in your selector.
3. Look in the **Styles** / **Computed** pane for `var(--…)` values. If there's a
   component variable, prefer setting that over writing a new rule.
4. Search the [Theming Reference](./reference.md) for the component name to see
   what else is available near it.

## What to avoid

- **Class names.** The app's class names are generated hashes such as `.c_abc123`
  and change between builds. A theme built on them will break with no warning.
- **Element structure.** Selectors like `div > div:nth-child(3)` depend on markup
  the app is free to change. Use hooks instead.
- **`id` attributes.** Some elements have IDs for the app's own use (e.g. jumping to a
  message). They are not part of the theming surface.
- **Unlisted `data-` attributes.** Only attributes in the reference are kept stable.
- **`!important`, mostly.** The app's own styles live in
  [cascade layers](https://developer.mozilla.org/docs/Web/CSS/@layer), and your CSS is
  loaded last outside any layer, so a normal rule almost always beats a built-in one
  without `!important`. The exceptions are:
  - **Inline styles** the app sets on an element, usually for sizes or positions it
    calculates (`style="…"` in developer tools). Use `!important` to override them.
  - **`!important` inside the app's layers.** A few built-in declarations use it, for
    example the composer's file list `overflow-x`. An important declaration in a layer
    beats yours, even if yours is also `!important`. There's no way around these from
    custom CSS, so please report them if they get in your way.
  - **The composer's text editor** (CodeMirror) injects its own unlayered styles. Your
    rule wins only if its selector is at least as specific as CodeMirror's, such as
    `.cm-content`. Prefer the `--composer-*` variables, which it reads.

  If a rule doesn't apply and none of these is the cause, your selector probably doesn't
  match. Check it in developer tools.

### Controls with a shadow root

Some controls (text fields, checkboxes, switches, sliders, radio buttons, selects) are
[mdui](https://www.mdui.org/en/docs/2/) web components. Their insides are in a shadow
root, so your selectors can't reach into them. They don't read `--md-sys-color-*`.
They read `--mdui-color-*`, written as comma-separated RGB values. The app derives
these from the same theme, but if you override `--md-sys-color-primary`, set the
matching `--mdui-color-primary` too or these controls keep the old colour:

```css
:root {
  --md-sys-color-primary: #b69df8;
  --mdui-color-primary: 182, 157, 248;
}
```

For changes beyond colour, mdui components expose some parts that you can style with
`::part()`, for example `mdui-switch::part(track)`. The part names come from mdui
(see each component's page in its docs). They aren't covered by the Theming Reference
and may change when mdui is upgraded.

## Sharing themes safely

Custom CSS can do more than change colours, so treat a theme from someone else like
any other code:

- `url()` and `@import` can load files from any website. This reveals your IP address
  to that site, and combined with attribute selectors it can reveal details of what is
  on screen. Prefer themes that don't load anything from outside, or only from sources
  you trust.
- A theme can hide or relabel parts of the app, including warnings and confirmation
  buttons.

If you publish a theme, keep everything in one stylesheet and say what it loads
from elsewhere, if anything.

## Keeping your theme working

Hooks, state attributes and variables in the reference are meant to stay stable, but
custom CSS is new and some may still change between releases.

When a theme stops working after an update:

1. Check that each selector still matches an element in developer tools.
2. Look up your hooks and variables in the current [Theming Reference](./reference.md).

Want a hook or variable that doesn't exist yet? Open an issue saying what you're trying
to style. Contributors adding one should follow
[Adding Theming Hooks](../components/ui/themes/hooks.md).
