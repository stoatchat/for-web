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
 *
 * Overrides must be solid colours. Whether the text is painted with `color`
 * or as a clipped background follows the given colour, which CSS can't see,
 * so a gradient override on a solid or uncoloured role would be dropped.
 * A solid override works on gradient roles too.
 */
export function ColouredText(props: {
  colour?: string;
  children?: string | JSX.Element;
  /**
   * Extra class for this span, e.g. to set --_coloured-text-override
   */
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
 * Plain colours
 */
const solid = css({
  color:
    "var(--_coloured-text-override, var(--coloured-text-color, var(--role-color)))",
});

/**
 * Gradients, painted through the text
 */
const gradient = css({
  background:
    "var(--_coloured-text-override, var(--coloured-text-color, var(--role-color)))",
  backgroundClip: "text",
  WebkitTextFillColor: "transparent",
  textDecoration: "none",
});
