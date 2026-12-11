import { JSXElement, Show } from "solid-js";

import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Initials } from "../utils";
import { usePart } from "../utils/selectorHooks";

import { Ripple } from "./Ripple";

export type Props = {
  /**
   * Avatar size
   */
  size?: number;

  /**
   * Avatar shape override
   */
  shape?: "circle" | "square" | "rounded-square";

  /**
   * Image source
   */
  src?: string;

  /**
   * Fallback if no source
   */
  fallback?: string | JSXElement;

  /**
   * If this avatar falls back, use primary contrasting colours
   */
  primaryContrast?: boolean;

  /**
   * Whether the fallback content is drawn on a background circle (default true)
   */
  fallbackBackground?: boolean;

  /**
   * Punch a hole through the avatar
   */
  holepunch?:
    | "bottom-right"
    | "top-right"
    | "right"
    | "overlap"
    | "overlap-subtle"
    | "none"
    | false;

  /**
   * Specify overlay component
   */
  overlay?: JSXElement;

  /**
   * Whether this icon is interactive
   */
  interactive?: boolean;

  /**
   * Click handler
   */
  onClick?: (e: MouseEvent) => void;

  /**
   * Colour of the border, used for UserCard2
   */
  border?: string;

  /**
   * HTML Web Component slot
   */
  slot?: string;

  /**
   * Selector hook part name, for avatars that aren't the main avatar of the
   * enclosing scope (e.g. a role icon next to a message author)
   */
  hookPart?: string;
};

/**
 * Avatar image
 */
const Image = styled("img", {
  base: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
});

/**
 * Text fallback container
 */
const FallbackBase = styled("div", {
  base: {
    width: "100%",
    height: "100%",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    fontWeight: 600,
    fontSize: "0.75rem",
  },
  variants: {
    contrast: {
      true: {
        color: "var(--md-sys-color-on-primary)",
        background: "var(--md-sys-color-primary)",
      },
      false: {
        fill: "var(--md-sys-color-on-surface)",
        color: "var(--md-sys-color-on-surface)",
        background: "var(--md-sys-color-surface-container-low)",
      },
      bare: {
        fill: "var(--md-sys-color-on-surface)",
        color: "var(--md-sys-color-on-surface)",
      },
    },
  },
  defaultVariants: {
    contrast: false,
  },
});

/**
 * Generic Avatar component
 *
 * Partially inspired by Adw.Avatar API, we allow users to specify a fallback component (usually just text) to display in case the URL is invalid.
 */
export function Avatar(props: Props) {
  const part = usePart();

  return (
    <ParentBase
      {...part(props.hookPart ?? "avatar")}
      slot={props.slot}
      style={{
        "--avatar-size":
          props.size === undefined ? undefined : `${props.size}px`,
      }}
      viewBox="0 0 32 32"
      interactive={props.interactive}
      onClick={props.onClick}
    >
      <g
        mask={
          props.holepunch && props.holepunch !== "none"
            ? `url(#holepunch-${props.holepunch})`
            : undefined
        }
      >
        <foreignObject
          x="0"
          y="0"
          width="32"
          height="32"
          class={css({ transition: "var(--transitions-fast) filter" })}
        >
          <Shape
            shape={props.shape ?? "user"}
            style={
              props.border ? { border: `2px solid ${props.border}` } : undefined
            }
          >
            <Show when={props.interactive}>
              <Ripple />
            </Show>
            <Show
              when={props.src}
              keyed
              fallback={
                <FallbackBase
                  contrast={
                    props.fallbackBackground === false
                      ? "bare"
                      : props.primaryContrast
                  }
                >
                  {typeof props.fallback === "string" ? (
                    <Initials input={props.fallback} maxLength={2} />
                  ) : (
                    props.fallback
                  )}
                </FallbackBase>
              }
            >
              <Image src={props.src} draggable={false} />
            </Show>
          </Shape>
        </foreignObject>
      </g>
      {props.overlay}
    </ParentBase>
  );
}

/**
 * Avatar parent container
 */
const ParentBase = styled("svg", {
  base: {
    width: "var(--avatar-size)",
    height: "var(--avatar-size)",
    flexShrink: 0,
    userSelect: "none",
    cursor: "inherit",
  },
  variants: {
    interactive: {
      true: {
        cursor: "pointer",
      },
      false: {},
    },
  },
  defaultVariants: {
    interactive: false,
  },
});

/**
 * Shape container (for Ripple support)
 */
const Shape = styled("div", {
  base: {
    overflow: "hidden",
    width: "100%",
    height: "100%",
    transition: "border-radius var(--transitions-fast)",
  },
  variants: {
    shape: {
      user: {
        borderRadius: "var(--avatar-radius, 50%)",
      },
      circle: {
        borderRadius: "var(--borderRadius-circle)",
      },
      square: {},
      "rounded-square": {
        borderRadius: "var(--borderRadius-sm)",
      },
    },
  },
  defaultVariants: {
    shape: "circle",
  },
});
