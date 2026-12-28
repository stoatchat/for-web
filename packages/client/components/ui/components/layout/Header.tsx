import { ComponentProps, splitProps } from "solid-js";

import { styled } from "styled-system/jsx";

import { usePart } from "../utils/selectorHooks";

export interface Props {
  readonly placement: "primary" | "secondary";

  readonly topBorder?: boolean;
  readonly bottomBorder?: boolean;
}

/**
 * Header component
 *
 * Exposes its placement and image variants as data attributes for custom CSS.
 * Its selector hooks take the caller's scope, e.g. inside
 * `<HookScope value="channel-header">` the root is
 * `[data-component="channel-header"][data-part="root"]`.
 */
export function Header(props: ComponentProps<typeof HeaderBase>) {
  const [variant, rest] = splitProps(props, ["placement", "image"]);
  const part = usePart();

  return (
    <HeaderBase
      {...part("root")}
      {...rest}
      placement={variant.placement}
      image={variant.image}
      data-placement={variant.placement ?? "primary"}
      data-image={variant.image ? "" : undefined}
    />
  );
}

/**
 * Header styles
 */
const HeaderBase = styled("div", {
  base: {
    gap: "var(--header-gap, 10px)",
    flex: "0 auto",
    display: "flex",
    flexShrink: 0,
    alignItems: "center",
    fontWeight: "var(--header-font-weight, 600)",
    userSelect: "none",
    overflow: "hidden",
    height: "var(--header-height, 48px)",
    borderRadius: "var(--header-radius, var(--borderRadius-lg))",

    color: "var(--header-foreground, var(--md-sys-color-on-surface))",
    fill: "var(--header-foreground, var(--md-sys-color-on-surface))",

    // banners are set as an inline background-image
    backgroundSize: "cover",
    backgroundPosition: "center",
    "& svg": {
      flexShrink: 0,
    },
  },
  variants: {
    placement: {
      primary: {
        margin: "var(--gap-md) var(--gap-md) var(--gap-md) 0",
        _phone: { marginLeft: "var(--gap-lg)" },
      },
      secondary: {
        margin: "var(--gap-md)",
        backgroundColor:
          "var(--header-secondary-background, var(--md-sys-color-surface-variant))",
      },
    },
    image: {
      true: {
        // the banner covers the header, nothing should show behind it
        "--header-secondary-background": "transparent",
        color: "var(--header-banner-foreground, white)",
        fill: "var(--header-banner-foreground, white)",

        alignItems: "flex-end",
        justifyContent: "stretch",
        textShadow: "0px 0px 1px var(--md-sys-color-shadow)",
        height: "var(--header-banner-height, 120px)",

        "& > div": {
          flexGrow: 1,
          padding: "6px 14px",
          background:
            "var(--header-banner-scrim, linear-gradient(0deg, black, transparent))",
        },
      },
    },
    transparent: {
      true: {
        width: "calc(100% - var(--gap-md))",
        zIndex: "10",
      },
    },
  },
  compoundVariants: [
    {
      placement: "secondary",
      image: false,
      css: {
        marginLeft: "var(--gap-lg)",
      },
    },
  ],
  defaultVariants: {
    placement: "primary",
    image: false,
    transparent: false,
  },
});

/**
 * Position an element below a floating header
 *
 * Ensure you place a div inside to make the positioning work
 */
export const BelowFloatingHeader = styled("div", {
  base: {
    position: "relative",
    zIndex: "10",

    // i guess this works, probably refactor this later
    "& > div > div": {
      width: "100%",
      position: "absolute",
      top: "var(--gap-md)",
    },
  },
});
