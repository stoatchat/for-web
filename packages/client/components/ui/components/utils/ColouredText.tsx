import { JSX } from "solid-js";

import { css } from "styled-system/css";

/**
 * Coloured text
 *
 * The colour is passed in as --role-color so that custom CSS can override it.
 * See "Adding Theming Hooks" in the developer docs for how hosts set overrides
 * and defaults.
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
