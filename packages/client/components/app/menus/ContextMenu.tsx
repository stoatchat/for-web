import { useFloating } from "solid-floating-ui";
import { ComponentProps, createSignal, JSX, Show, splitProps } from "solid-js";
import { Portal } from "solid-js/web";
import { Motion, Presence } from "solid-motionone";

import { autoUpdate, offset, shift } from "@floating-ui/dom";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Symbol, Text, useActionSheet } from "@revolt/ui";

const Base = styled(
  "div",
  {
    base: {
      display: "flex",
      flexDirection: "column",
      padding: "var(--gap-md) 0",
      overflow: "hidden",
      borderRadius: "var(--context-menu-radius, var(--borderRadius-xs))",
      background:
        "var(--context-menu-background, var(--md-sys-color-surface-container))",
      color: "var(--context-menu-foreground, var(--md-sys-color-on-surface))",
      fill: "var(--context-menu-foreground, var(--md-sys-color-on-surface))",
      boxShadow: "var(--context-menu-shadow, var(--md-sys-elevation-2))",

      userSelect: "none",
    },
  },
  { defaultProps: { "data-component": "context-menu", "data-part": "root" } },
);

export function ContextMenu(props: ComponentProps<typeof Base>) {
  return (
    <Base
      // prevent context menu closing itself before click event
      onpointerdown={(e) => e.stopImmediatePropagation()}
      // Prevent context menu closing the picker.
      onmousedown={(e) => e.stopPropagation()}
      {...props}
    />
  );
}

export const ContextMenuDivider = styled(
  "div",
  {
    base: {
      height: "1px",
      margin: "var(--gap-sm) 0",
      background:
        "var(--context-menu-divider-color, var(--md-sys-color-outline-variant))",
    },
  },
  {
    defaultProps: { "data-component": "context-menu", "data-part": "divider" },
  },
);

/**
 * Context menu entry
 *
 * Exposes its selected and destructive variants as data attributes for
 * custom CSS
 */
export function ContextMenuItem(
  props: ComponentProps<typeof ContextMenuItemBase>,
) {
  return (
    <ContextMenuItemBase
      {...props}
      data-component="context-menu"
      data-part="item"
      data-selected={props.selected || undefined}
      data-destructive={props.destructive || undefined}
    />
  );
}

const ContextMenuItemBase = styled("a", {
  base: {
    display: "flex",
    gap: "var(--gap-md)",
    alignItems: "center",
    padding: "var(--gap-md) var(--gap-lg)",

    "&:hover": {
      background:
        "var(--context-menu-item-hover-background, color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent))",
    },

    // Touch devices have no hover, so provide feedback while pressing
    "&:active": {
      background:
        "var(--context-menu-item-active-background, color-mix(in srgb, var(--md-sys-color-on-surface) 12%, transparent))",
    },

    // let the label fill the row, but not <Symbol> icons (also spans)
    "& span:not([aria-hidden='true'])": {
      flexGrow: 1,
    },
  },
  variants: {
    selected: {
      true: {
        background:
          "var(--context-menu-item-selected-background, color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent))",
      },
      false: {},
    },
    action: {
      true: {
        cursor: "pointer",
      },
    },
    button: {
      true: {
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        gap: "var(--gap-md)",
        "& span": {
          marginTop: "1px",
        },
      },
    },
    _titleCase: {
      true: {},
      false: {},
    },
    destructive: {
      true: {
        fill: "var(--context-menu-destructive-color, var(--md-sys-color-error))",
        color:
          "var(--context-menu-destructive-color, var(--md-sys-color-error))",
      },
    },
  },
  defaultVariants: {
    _titleCase: true,
    selected: false,
  },
  compoundVariants: [
    {
      _titleCase: true,
      button: true,
      css: {
        textTransform: "capitalize",
      },
    },
  ],
});

type ButtonProps = ComponentProps<typeof ContextMenuItem> & {
  icon?: JSX.Element;
  destructive?: boolean;
  actionIcon?: JSX.Element;
};

export function ContextMenuButton(props: ButtonProps) {
  const [local, remote] = splitProps(props, ["icon", "actionIcon", "children"]);

  return (
    <ContextMenuItem button {...remote}>
      {local.icon}
      <Text data-component="context-menu" data-part="item-label">
        {local.children}
      </Text>
      {local.actionIcon}
    </ContextMenuItem>
  );
}

export function ContextMenuSubMenu(
  props: Omit<
    ButtonProps,
    "ref" | "onClick" | "onMouseEnter" | "onMouseLeave"
  > & {
    buttonContent: JSX.Element;
    onClick?: () => void;
  },
) {
  const [anchor, setAnchor] = createSignal<HTMLDivElement>();
  const [ref, setRef] = createSignal<HTMLDivElement>();

  const [show, setShow] = createSignal<"hide" | "show" | boolean>(false);
  const [local, buttonProps] = splitProps(props, [
    "children",
    "buttonContent",
    "onClick",
  ]);

  const sheet = useActionSheet();

  function isShowing() {
    return show() === true || show() === "show";
  }

  const position = useFloating(anchor, ref, {
    placement: "right-start",
    whileElementsMounted: autoUpdate,
    middleware: [offset(5), shift()],
  });

  return (
    <>
      <ContextMenuButton
        ref={setAnchor}
        data-submenu-trigger
        selected={isShowing()}
        actionIcon={<Symbol>chevron_right</Symbol>}
        onpointerdown={(e) => {
          e.stopImmediatePropagation();
        }}
        onClick={(e) => {
          // mobile: always drill down, the shortcut becomes the first row of the page
          if (sheet) {
            e.stopImmediatePropagation();
            sheet.push({
              title: () => local.buttonContent,
              content: () => (
                <>
                  <Show when={local.onClick}>
                    <ContextMenuButton onClick={() => local.onClick!()}>
                      {local.buttonContent}
                    </ContextMenuButton>
                    <ContextMenuDivider />
                  </Show>
                  {local.children}
                </>
              ),
            });
            return;
          }

          if (local.onClick) {
            local.onClick();
          } else {
            e.stopImmediatePropagation();
            setShow(isShowing() ? false : "show");
          }
        }}
        onMouseEnter={() => {
          if (sheet) return;
          setShow((show) => (show === "hide" ? show : true));
        }}
        {...buttonProps}
      >
        {local.buttonContent}
      </ContextMenuButton>
      <Show
        when={!sheet}
        fallback={
          <Show when={isShowing()}>
            <div class={sheetSubmenu}>{local.children}</div>
          </Show>
        }
      >
        <Portal mount={document.getElementById("floating")!}>
          <Presence>
            <Show when={isShowing()}>
              <Motion
                ref={setRef}
                style={{
                  position: position.strategy,
                  top: `${position.y ?? 0}px`,
                  left: `${position.x ?? 0}px`,
                  "z-index": 1000,
                }}
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2, easing: [0.87, 0, 0.13, 1] }}
                onMouseLeave={() =>
                  setShow((show) => (show === true ? false : show))
                }
                // stop submenu from closing context menu
                onpointerdown={(e) => e.stopImmediatePropagation()}
              >
                <div
                  onClick={(e) => {
                    if (local.onClick) {
                      local.onClick();
                    } else {
                      // prevent submenu trigger from closing context menu
                      e.stopImmediatePropagation();
                      setShow((show) => (show ? "hide" : true));
                    }
                  }}
                  // float a virtual element to ensure the mouseLeave event covers
                  // both the anchor/button we attached to and the newly created context menu
                  style={{
                    position: "fixed",
                    top: 0,
                    left: `-${(anchor()?.clientWidth ?? 0) + 5}px`,
                    width: `${(anchor()?.clientWidth ?? 0) + 5}px`,
                    height: `${anchor()?.clientHeight ?? 0}px`,
                    cursor: "pointer",
                  }}
                />
                <ContextMenu data-submenu>{local.children}</ContextMenu>
              </Motion>
            </Show>
          </Presence>
        </Portal>
      </Show>
    </>
  );
}

/**
 * Indent submenus shown inline in the mobile action sheet
 */
const sheetSubmenu = css({
  paddingInlineStart: "var(--gap-lg)",
});
