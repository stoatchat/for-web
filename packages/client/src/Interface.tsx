import {
  createEffect,
  createSignal,
  JSX,
  Match,
  on,
  onCleanup,
  Switch,
} from "solid-js";

import { Server } from "@stoat/lib";
import { styled } from "styled-system/jsx";

import { ChannelContextMenu, ServerContextMenu } from "@revolt/app";
import { MessageCache } from "@revolt/app/interface/channels/text/MessageCache";
import { Titlebar } from "@revolt/app/interface/desktop/Titlebar";
import { useClient, useClientLifecycle } from "@revolt/client";
import { State } from "@revolt/client/Controller";
import { NotificationsWorker } from "@revolt/client/NotificationsWorker";
import { useModals } from "@revolt/modal";
import { isSharing, setPendingShare } from "@revolt/modal/modals/ShareToModal";
import {
  Navigate,
  paramsFromPathname,
  useBeforeLeave,
  useLocation,
} from "@revolt/routing";
import { useState } from "@revolt/state";
import { LAYOUT_SECTIONS } from "@revolt/state/stores/Layout";
import { LoadingScreen, useSnackbar } from "@revolt/ui";

import { useLingui } from "@lingui/solid/macro";
import { Keybind, KeybindAction } from "@revolt/keybinds";
import { SlideDrawer } from "../components/ui/components/navigation/SlideDrawer";
import { Sidebar } from "./interface/Sidebar";
import { pendingUpdate } from "./serviceWorkerInterface";

/**
 * Application layout
 */
const Interface = (props: { children: JSX.Element }) => {
  const state = useState();
  const client = useClient();
  const snackbar = useSnackbar();

  const { t } = useLingui();
  const { openModal, modals, remove } = useModals();
  const { isLoggedIn, isSwapping, lifecycle } = useClientLifecycle();
  const { pathname } = useLocation();

  useBeforeLeave((e) => {
    if (!e.defaultPrevented) {
      if (e.to === "/settings") {
        e.preventDefault();
        openModal({ type: "settings", config: "user" });
      } else if (typeof e.to === "string") {
        state.layout.setLastActivePath(e.to);
        const params = paramsFromPathname(e.to);
        if (params.channelId) state.layout.pushRecentChannel(params.channelId);
      }
    }
  });

  createEffect(() => {
    const shareHash = location.hash === "#share";
    if (isLoggedIn()) {
      if (shareHash || isSharing()) openModal({ type: "share_to" });
    } else if (!isSwapping()) {
      state.auth.setNextPath(pathname);
      if (shareHash) setPendingShare();
    }
  });

  createEffect(
    on(pendingUpdate, (reload) => {
      if (
        !reload ||
        (window.native && window.desktopConfig?.get()?.customFrame)
      )
        return;

      snackbar.show({
        message: t`An update was downloaded and is ready to install.`,
        action: t`Install update`,
        onAction: reload,
        closeOnAction: true,
        autoCloseDelay: 1e4, // Close after 10 seconds have passed
        closeable: true,
      });
    }),
  );

  function isDisconnected() {
    return [
      State.Connecting,
      State.Disconnected,
      State.Reconnecting,
      State.Offline,
    ].includes(lifecycle.state());
  }

  //Drawer slider for mobile
  let rootRef, sDrawer: SlideDrawer | undefined, sDrawerEl: HTMLElement;
  const [contRef, setContRef] = createSignal<HTMLDivElement>();
  function rstLayout() {
    state.layout.setSectionState(LAYOUT_SECTIONS.PRIMARY_SIDEBAR, false, false);
    state.layout.setSectionState(LAYOUT_SECTIONS.MEMBER_SIDEBAR, false, true);
  }
  createEffect(() => {
    //Create drawer, again if Content is recreated (e.g. switching accounts)
    const cont = contRef();
    if (cont && cont !== sDrawerEl) {
      sDrawer?.delete();
      sDrawer = new SlideDrawer(cont, rootRef!);
      sDrawerEl = cont;
    }
    //Update on layout change
    if (sDrawer) {
      const en = sDrawer.enabled;
      setTimeout(() => {
        state.setAppDrawer(en ? sDrawer : undefined);
        if (en) rstLayout();
      }, 1);
    }
  });
  onCleanup(() => {
    sDrawer?.delete();
    state.setAppDrawer((sDrawer = undefined));
  });

  return (
    <MessageCache client={client()}>
      <AppRoot ref={rootRef} class="app_root">
        <Titlebar />
        <Switch fallback={<LoadingScreen />}>
          <Match when={!isLoggedIn()}>
            <Navigate href="/login" />
          </Match>
          <Match when={lifecycle.loadedOnce()}>
            <Keybind
              keybind={KeybindAction.QUICK_SWITCH}
              onPressed={() => {
                const top = [...modals].reverse().find((m) => m.show);
                if (top?.props.type === "quick_switch") {
                  remove(top.id);
                  return;
                }
                if (
                  !modals.some((m) => m.show && m.props.type === "quick_switch")
                ) {
                  openModal({ type: "quick_switch" });
                }
              }}
            />
            <Layout
              disconnected={isDisconnected()}
              style={{ "flex-grow": 1, "min-height": 0 }}
              onDragOver={(e) => {
                if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
              }}
              onDrop={(e) => e.preventDefault()}
            >
              <Sidebar
                menuGenerator={(target) => ({
                  contextMenu: () => {
                    return (
                      <>
                        {target instanceof Server ? (
                          <ServerContextMenu server={target} />
                        ) : (
                          <ChannelContextMenu channel={target} />
                        )}
                      </>
                    );
                  },
                })}
              />
              <Content
                ref={setContRef}
                class="app_body"
                sidebar={state.layout.getSectionState(
                  LAYOUT_SECTIONS.PRIMARY_SIDEBAR,
                  true,
                )}
              >
                {props.children}
              </Content>
            </Layout>
          </Match>
        </Switch>

        <NotificationsWorker />
      </AppRoot>
    </MessageCache>
  );
};

const AppRoot = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    height: "100%",
  },
});

/**
 * Parent container
 */
const Layout = styled("div", {
  base: {
    display: "flex",
    height: "100%",
    minWidth: 0,
  },
  variants: {
    disconnected: {
      //Shadow paints the home indicator area below in the same colour
      true: {
        color: "var(--md-sys-color-on-primary-container)",
        background: "var(--md-sys-color-primary-container)",
        boxShadow:
          "0 var(--inset-bottom) 0 0 var(--md-sys-color-primary-container)",
      },
      false: {
        color: "var(--md-sys-color-outline)",
        background: "var(--md-sys-color-surface-container-high)",
        boxShadow:
          "0 var(--inset-bottom) 0 0 var(--md-sys-color-surface-container-high)",
      },
    },
  },
});

/**
 * Main content container
 */
const Content = styled("div", {
  base: {
    background: "var(--md-sys-color-surface-container-low)",
    boxShadow:
      "0 var(--inset-bottom) 0 0 var(--md-sys-color-surface-container-lowest)",
    display: "flex",
    width: "100%",
    minWidth: 0,
  },
  variants: {
    sidebar: {
      false: {
        paddingLeft: "var(--gap-md)",
        borderTopLeftRadius: "var(--borderRadius-lg)",
        borderBottomLeftRadius: "var(--borderRadius-lg)",
        overflow: "hidden",

        _tablet: {
          paddingLeft: 0,
        },
      },
    },
  },
});

export default Interface;
