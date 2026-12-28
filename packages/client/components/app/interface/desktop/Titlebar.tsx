import { createSignal, Match, Show, Switch } from "solid-js";
import { Motion, Presence } from "solid-motionone";

import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClientLifecycle } from "@revolt/client";
import { State, TransitionType } from "@revolt/client/Controller";
import { IconButton, Ripple, Symbol, typography } from "@revolt/ui";

import { useLingui } from "@lingui/solid/macro";
import Wordmark from "../../../../public/assets/web/wordmark.svg?component-solid";
import { pendingUpdate } from "../../../../src/serviceWorkerInterface";

const isMacOS = navigator.platform.startsWith("Mac");
const isNative = !!window.native;

export function Titlebar() {
  const [isMaximised, setIsMaximised] = createSignal(
    isNative
      ? (window.desktopConfig.get()?.windowState?.isMaximised ?? false)
      : false,
  );
  const { t } = useLingui();
  const { lifecycle } = useClientLifecycle();

  function isDisconnected() {
    return [
      State.Connecting,
      State.Disconnected,
      State.Reconnecting,
      State.Offline,
    ].includes(lifecycle.state());
  }

  function maximise() {
    window.native.maximise();
    setIsMaximised((t) => !t);
  }

  return (
    <Presence>
      <Show
        when={
          (isNative && window.desktopConfig?.get()?.customFrame) ||
          isDisconnected()
        }
      >
        {/* animate rows rather than height so --titlebar-height applies */}
        <Motion.div
          class={collapse}
          initial={{ gridTemplateRows: "0fr" }}
          animate={{ gridTemplateRows: ["0fr", "1fr"] }}
          exit={{ gridTemplateRows: ["1fr", "0fr"] }}
        >
          <div class={css({ minHeight: 0, overflow: "hidden" })}>
            <Base
              disconnected={isDisconnected()}
              data-component="titlebar"
              data-part="root"
              data-disconnected={isDisconnected() ? "" : undefined}
            >
              <Title
                macos={isMacOS}
                style={{
                  "-webkit-user-select": "none",
                  "-webkit-app-region": "drag",
                }}
              >
                <Wordmark
                  data-component="titlebar"
                  data-part="wordmark"
                  class={css({
                    height: "var(--titlebar-wordmark-height, 18px)",
                    marginBlockStart: "1px",
                  })}
                />{" "}
                <Show when={import.meta.env.DEV}>
                  <Symbol size={16}>build</Symbol>
                </Show>
              </Title>
              <DragHandle
                data-component="titlebar"
                data-part="status"
                macos={isMacOS && isNative}
                style={{
                  "-webkit-user-select": "none",
                  "-webkit-app-region": "drag",
                }}
              >
                <Switch>
                  <Match when={lifecycle.state() === State.Connecting}>
                    Connecting
                  </Match>
                  {/* <Match when={lifecycle.state() === State.Connected}>Connected</Match> */}
                  <Match when={lifecycle.state() === State.Disconnected}>
                    Disconnected
                    <a
                      onClick={() =>
                        lifecycle.transition({
                          type: TransitionType.Retry,
                        })
                      }
                    >
                      <strong> (reconnect now)</strong>
                    </a>
                  </Match>
                  <Match when={lifecycle.state() === State.Reconnecting}>
                    Reconnecting
                  </Match>
                  <Match when={lifecycle.state() === State.Offline}>
                    Device is offline
                    <a
                      onClick={() =>
                        lifecycle.transition({
                          type: TransitionType.Retry,
                        })
                      }
                      style={{
                        "-webkit-app-region": "no-drag",
                      }}
                    >
                      <strong> (reconnect now)</strong>
                    </a>
                  </Match>
                </Switch>
                <Show when={pendingUpdate()}>
                  <div
                    data-component="titlebar"
                    data-part="update"
                    style={{
                      "-webkit-app-region": "no-drag",
                    }}
                  >
                    <IconButton
                      onPress={pendingUpdate()}
                      aria-label={t`Update available, click to reload`}
                      use:floating={{
                        tooltip: {
                          placement: "bottom",
                          content: t`Update available, click to reload`,
                        },
                      }}
                    >
                      <Symbol
                        size={16}
                        color="var(--titlebar-update-color, var(--md-sys-color-tertiary))"
                      >
                        update
                      </Symbol>
                    </IconButton>
                  </div>
                </Show>
              </DragHandle>
              <Show when={isNative && !isMacOS}>
                <Action
                  data-component="titlebar"
                  data-part="action"
                  data-action="minimise"
                  onClick={window.native.minimise}
                >
                  <Ripple />
                  <Symbol size={20}>minimize</Symbol>
                </Action>
                <Action
                  data-component="titlebar"
                  data-part="action"
                  data-action="maximise"
                  onClick={maximise}
                >
                  <Ripple />
                  <Show
                    when={isMaximised()}
                    fallback={<Symbol size={20}>expand_content</Symbol>}
                  >
                    <Symbol size={20}>collapse_content</Symbol>
                  </Show>
                </Action>
                <Action
                  data-component="titlebar"
                  data-part="action"
                  data-action="close"
                  onClick={window.native.close}
                >
                  <Ripple />
                  <Symbol size={20}>close</Symbol>
                </Action>
              </Show>
            </Base>
          </div>
        </Motion.div>
      </Show>
    </Presence>
  );
}

/**
 * Collapsible wrapper used to animate the titlebar in and out
 *
 * Clips the titlebar, which keeps its fixed height as the row shrinks
 */
const collapse = css({
  display: "grid",
  overflow: "hidden",
});

const Base = styled("div", {
  base: {
    flexShrink: 0,
    height: "var(--titlebar-height, 29px)",
    minHeight: 0,
    overflow: "hidden",
    userSelect: "none",

    display: "flex",
    alignItems: "center",

    fill: "var(--md-sys-color-on-surface)",
  },
  variants: {
    disconnected: {
      true: {
        color:
          "var(--app-disconnected-foreground, var(--md-sys-color-on-primary-container))",
        background:
          "var(--app-disconnected-background, var(--md-sys-color-primary-container))",
      },
      false: {
        color: "var(--app-foreground, var(--md-sys-color-outline))",
        background:
          "var(--app-background, var(--md-sys-color-surface-container-high))",
      },
    },
  },
});

const Title = styled("div", {
  base: {
    display: "flex",
    gap: "var(--gap-md)",
    alignItems: "center",
    paddingInlineStart: "var(--gap-md)",

    color: "var(--md-sys-color-on-surface)",
    ...typography.raw({ class: "title", size: "small" }),
  },
  variants: {
    macos: {
      true: {
        order: 1,
        paddingInlineEnd: "var(--gap-md)",
      },
    },
  },
});

const DragHandle = styled("div", {
  base: {
    flexGrow: 1,
    height: "100%",

    display: "flex",
    gap: "var(--gap-md)",
    alignItems: "center",
    paddingInlineStart: "var(--gap-md)",

    ...typography.raw({ class: "label", size: "large" }),
  },
  variants: {
    macos: {
      true: {
        marginInlineStart: "70px",
      },
    },
  },
});

const Action = styled("a", {
  base: {
    cursor: "pointer",
    position: "relative",

    display: "grid",
    placeItems: "center",

    height: "100%",
    aspectRatio: "3/2",
  },
});
