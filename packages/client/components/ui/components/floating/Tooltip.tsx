import { JSX, splitProps } from "solid-js";

import { styled } from "styled-system/jsx";

import { typography } from "../design";

/**
 * Base element for the tooltip
 */
export const TooltipBase = styled(
  "div",
  {
    base: {
      color:
        "var(--tooltip-foreground, var(--md-sys-color-inverse-on-surface))",
      background:
        "var(--tooltip-background, var(--md-sys-color-inverse-surface))",
      padding: "var(--gap-md)",
      borderRadius: "var(--tooltip-radius, var(--borderRadius-md))",

      ...typography.raw({
        class: "label",
        size: "small",
      }),
    },
  },
  { defaultProps: { "data-component": "tooltip", "data-part": "root" } },
);

type Props = {
  /**
   * Tooltip trigger area
   */
  children: JSX.Element;
} & (JSX.Directives["floating"] & object)["tooltip"];

/**
 * Tooltip component
 */
export function Tooltip(props: Props) {
  const [local, remote] = splitProps(props, ["children"]);

  return (
    <div use:floating={{ tooltip: remote as never }}>{local.children}</div>
  );
}
