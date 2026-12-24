# Using Lingui

Import the macro package wherever you wish to use Lingui, prefer to use the JSX syntax:

```typescript
import { Trans } from "@lingui/solid/macro";

<Trans>Hi, I am a string!</Trans>

<Trans>There are {5} users in queue.</Trans>
```

But if necessary, you can use the hook where strings are needed:

```typescript
import { useLingui } from "@lingui/solid/macro";

const { t } = useLingui();

t`Hello, chat!`;

t`There are {3} people in your walls.`;
```

If your use case doesn't fit here, ask a maintainer for guidance.

## Plurals

Use the Plural component:

```typescript
import { Plural } from "@lingui/solid/macro";

<Plural
  value={5}
  one="# Member"
  other="# Members"
/>
```

Learn more in the [Lingui documentation](https://lingui.dev/guides/plurals).

## Updating catalogs

The source template lives at `packages/client/components/i18n/catalogs/messages.pot` and is tracked. Translated message catalogs (`catalogs/{locale}/messages.po`) are owned by Weblate and must not be edited or regenerated in this repo. `lingui extract-template` only updates the template, and `lingui compile` generates the ignored `messages.ts` files used by the app.

To update the template and compiled bundles locally, run:

```bash
mise lingui
```

This runs `mise lingui:extract-template` followed by `mise lingui:compile`. After merge to `main`, Weblate updates the locale `.po` files from the template using its msgmerge add-on.

**NB. don't run this yourself!** \
A maintainer will do this regularly & after merge down to `main`!
