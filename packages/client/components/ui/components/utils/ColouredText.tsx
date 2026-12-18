import { JSX } from "solid-js";

import { css } from "styled-system/css";

/**
 * Coloured text
 *
 * The colour is only passed in as --role-color, so that custom CSS can
 * override it. In order of precedence, the text uses:
 * - --_coloured-text-override, which a host sets through `class` on this
 *   span itself (never a container, so nested coloured text such as mentions
 *   doesn't inherit it), e.g. message authors from --message-author-color
 * - --coloured-text-color
 * - the given colour
 * - --_coloured-text-default, set by a host the same way as the override,
 *   for text without a colour of its own
 * - the inherited colour
 *
 * Hosts should set these to the theme variable alone, without fallbacks, so
 * that they're left unset when the theme doesn't set it.
 *
 * Overrides must be solid colours. Whether the text is painted with `color`
 * or as a clipped background follows the given colour, which CSS can't see,
 * so a gradient override on a solid or uncoloured role would be dropped.
 * A solid override replaces a gradient role entirely.
 */
export function ColouredText(props: {
  colour?: string;
  children?: string | JSX.Element;
  class?: string;
}) {
  return (
    <span
      style={{ "--role-color": props.colour }}
      class={
        (props.colour?.includes("gradient") ? gradient : solid) +
        (props.class ? ` ${props.class}` : "")
      }
      children={props.children}
    />
  );
}

/**
 * Overrides, unset when neither is set
 */
const override = {
  "--_coloured-text-solid":
    "var(--_coloured-text-override, var(--coloured-text-color))",
};

/**
 * Plain colours
 */
const solid = css(override, {
  color:
    "var(--_coloured-text-solid, var(--role-color, var(--_coloured-text-default)))",
});

/**
 * Gradients, painted through the text
 *
 * When overridden, the text is painted with `color` instead. Appending the
 * override to the gradient and `text` makes those declarations invalid, which
 * resets them, while it's empty (and they're valid) when nothing is set.
 */
const gradient = css(override, {
  color: "var(--_coloured-text-solid)",
  backgroundImage: "var(--role-color) var(--_coloured-text-solid, )",
  backgroundClip: "text var(--_coloured-text-solid, )",
  WebkitTextFillColor: "var(--_coloured-text-solid, transparent)",
  textDecoration: "none",
});
