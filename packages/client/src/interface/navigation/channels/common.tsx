import { styled } from "styled-system/jsx";

/**
 * Common styles for sidebar
 */
export const SidebarBase = styled(
  "div",
  {
    base: {
      display: "flex",
      flexShrink: 0,
      flexDirection: "column",
      overflow: "hidden",
      borderTopLeftRadius: "var(--channel-list-radius, var(--borderRadius-lg))",
      borderBottomLeftRadius:
        "var(--channel-list-radius, var(--borderRadius-lg))",
      // borderRadius: "var(--borderRadius-lg)",
      // margin: "var(--gap-md) var(--gap-md) var(--gap-md) 0",
      width: "var(--layout-width-channel-sidebar)",

      fill: "var(--channel-list-foreground, var(--md-sys-color-on-surface))",
      color: "var(--channel-list-foreground, var(--md-sys-color-on-surface))",
      background:
        "var(--channel-list-background, var(--md-sys-color-surface-container-low))",

      "& a": {
        textDecoration: "none",
      },

      _phone: {
        flexGrow: 1,
      },
    },
  },
  { defaultProps: { "data-component": "channel-list", "data-part": "root" } },
);
