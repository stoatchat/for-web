import { createEffect, JSX, Show, splitProps } from "solid-js";

import { MdRipple } from "@material/web/ripple/ripple";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useState } from "@revolt/state";
import { SlideState } from "../navigation/SlideDrawer";
import { usePart } from "../utils/selectorHooks";
import { Ripple } from "./Ripple";
import { Unreads } from "./Unreads";

export type Props = {
  /**
   * Button size
   * @default thin
   */
  readonly size?: "thin" | "normal";

  /**
   * Button attention
   * @default normal
   */
  readonly attention?: "muted" | "normal" | "active" | "selected";

  /**
   * Button icon
   */
  readonly icon?: JSX.Element;

  /**
   * Button content
   */
  readonly children?: JSX.Element;

  /**
   * Alert indicator
   */
  readonly alert?: number | boolean;

  /**
   * Hover actions
   */
  readonly actions?: JSX.Element;

  readonly noDrawer?: boolean;
};

/**
 * Button intended for sidebar contexts
 */
export function MenuButton(
  props: Props &
    JSX.HTMLAttributes<HTMLAnchorElement> &
    JSX.HTMLAttributes<HTMLDivElement> & { href?: string },
) {
  const { appDrawer } = useState();
  const [local, other] = splitProps(props, [
    "onClick",
    "noDrawer",
    "attention",
    "size",
    "icon",
    "children",
    "alert",
    "actions",
  ]);
  let ripple: MdRipple | undefined;
  const part = usePart();

  /**
   * Selector hooks for the root, with the attention state as attributes
   */
  const rootHooks = () => ({
    ...part("item"),
    "data-selected": local.attention === "selected" || undefined,
    "data-muted": local.attention === "muted" || undefined,
  });

  createEffect(() => {
    const sPos = appDrawer()?.state;
    if (sPos === SlideState.SHOWN || sPos === SlideState.HIDDEN)
      //@ts-expect-error private call
      ripple?.endPressAnimation();
  });

  let replaying = false;

  function onClick(e: Event) {
    const drawer = appDrawer();
    if (
      !replaying &&
      !local.noDrawer &&
      drawer?.setShown(true) &&
      other.href &&
      drawer.state === SlideState.SHOWING
    ) {
      // Opening a channel can block for a while, so let the slide start first
      e.preventDefault();
      const link = e.currentTarget as HTMLElement;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          replaying = true;
          link.click();
          replaying = false;
        }),
      );
      return;
    }

    // @ts-expect-error callable listener
    if (local.onClick) local.onClick(e);
  }

  const cont = (
    <>
      <Ripple ref={ripple} />
      {local.icon}
      <Content {...part("item-label")}>{local.children}</Content>
      <Show when={local.alert}>
        <span class="hover-hide" {...part("item-badge")}>
          <Unreads
            count={typeof local.alert === "number" ? local.alert : 0}
            size={typeof local.alert === "number" ? "0.85rem" : "0.4rem"}
            unread
          />
        </span>
      </Show>
      {local.actions && (
        <Actions
          class="hover-show"
          {...part("item-actions")}
          onClick={(e) => e.stopPropagation()}
        >
          {local.actions}
        </Actions>
      )}
    </>
  );

  return (
    // TODO: port to panda-css to merge down components
    <Show
      when={other.href}
      fallback={
        <div
          {...rootHooks()}
          {...other}
          onClick={onClick}
          classList={{
            [base({
              attention: local.attention,
              size: local.size,
            })]: true,
          }}
          // @codegen directives props=other include=floating
        >
          {cont}
        </div>
      }
    >
      <a
        {...rootHooks()}
        {...other}
        onClick={onClick}
        classList={{
          [base({
            attention: local.attention,
            size: local.size,
          })]: true,
        }}
        // @codegen directives props=other include=floating
      >
        {cont}
      </a>
    </Show>
  );
}

/**
 * Top-level container
 */
const base = cva({
  base: {
    flexShrink: 0,

    fontWeight: 500,
    fontSize: "15px",
    userSelect: "none",
    cursor: "pointer",

    // for <Ripple />:
    position: "relative",

    display: "flex",
    alignItems: "center",
    margin: "0 var(--gap-md)",
    padding: "0 var(--gap-md)",
    borderRadius: "var(--menu-button-radius, var(--borderRadius-xl))",

    color: "var(--color)",
    fill: "var(--color)",

    "& > svg": {
      alignSelf: "center",
    },

    // swap `.hover-hide` elements w/  `.hover-show` elements on hover
    "&:hover .hover-hide, &:not(:hover) .hover-show": {
      display: "none",
    },
  },
  variants: {
    size: {
      normal: {
        height: "var(--menu-button-height, 42px)",
        gap: "var(--gap-md)",
      },
      thin: {
        height: "32px",
        gap: "var(--gap-sm)",

        // implicitly align center since we won't stack anything
        alignItems: "center",
      },
    },
    attention: {
      normal: {
        "--color": "var(--menu-button-foreground, var(--md-sys-color-outline))",
        background: "transparent",
      },
      muted: {
        "--color":
          "var(--menu-button-foreground-muted, color-mix(in srgb, var(--md-sys-color-outline-variant), transparent 38%))",
        background: "transparent",

        "& img": {
          opacity: "0.38",
        },
      },
      active: {
        "--color":
          "var(--menu-button-foreground-unread, var(--md-sys-color-on-surface))",
        background: "transparent",
      },
      selected: {
        "--color":
          "var(--menu-button-selected-foreground, var(--md-sys-color-on-primary-container))",
        background:
          "var(--menu-button-selected-background, var(--md-sys-color-primary-container))",
      },
    },
  },
  defaultVariants: {
    size: "normal",
    attention: "normal",
  },
});

/**
 * Textual content
 */
const Content = styled("div", {
  base: {
    flexGrow: 1,
    minWidth: 0,
  },
});

/**
 * Right-side actions
 */
const Actions = styled("div", {
  base: {
    alignSelf: "center",

    display: "flex",
    alignItems: "center",
    flexDirection: "row",
    gap: "var(--gap-sm)",
  },
});
