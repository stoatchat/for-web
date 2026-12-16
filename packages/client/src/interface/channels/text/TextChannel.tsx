import {
  Match,
  Show,
  Switch,
  createEffect,
  createSignal,
  on,
  onCleanup,
} from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";
import { decodeTime, ulid } from "ulid";

import { DraftMessages, Messages } from "@revolt/app";
import { useClient } from "@revolt/client";
import { Keybind, KeybindAction, createKeybind } from "@revolt/keybinds";
import { useNavigate, useSmartParams } from "@revolt/routing";
import { useState } from "@revolt/state";
import { LAYOUT_SECTIONS } from "@revolt/state/stores/Layout";
import {
  BelowFloatingHeader,
  Header,
  HookScope,
  NewMessages,
  Text,
  main,
} from "@revolt/ui";
import { VoiceChannelCallCardMount } from "@revolt/ui/components/features/voice/callCard/VoiceCallCard";

import { ChannelHeader } from "../ChannelHeader";
import { ChannelPageProps } from "../ChannelPage";

import { Channel } from "@stoat/lib";
import { MessageComposition } from "./Composition";
import { isLargeServer } from "./largeServer";
import { MemberSidebar } from "./MemberSidebar";
import { TextSearchSidebar } from "./TextSearchSidebar";

/**
 * State of the channel sidebar
 */
export type SidebarState =
  | {
      state: "search";
      query: string;
    }
  | {
      state: "pins";
    }
  | {
      state: "default";
    };

export function canIHasSidebar(ch: Channel) {
  return !["SavedMessages", "DirectMessage"].includes(ch.type);
}

/**
 * Channel component
 */
export function TextChannel(props: ChannelPageProps) {
  const state = useState();
  const client = useClient();

  // Last unread message id
  const [lastId, setLastId] = createSignal<string>();

  // Read highlighted message id from parameters
  const params = useSmartParams();
  const navigate = useNavigate();

  /**
   * Message id to be highlighted
   * @returns Message Id
   */
  const highlightMessageId = () => params().messageId;

  const canConnect = () =>
    props.channel.isVoice && props.channel.havePermission("Connect");

  // Get a reference to the message box's load latest function
  let jumpToBottomRef: ((nearby?: string) => void) | undefined;

  const [atEndFor, setAtEndFor] = createSignal("");

  const isAtEnd = () => atEndFor() === props.channel.id;

  // Store last unread message ID on change and mark the channel as read.
  createEffect(
    on(
      () => ({
        id: props.channel.id,
        unread: props.channel.unread,
        atEnd: isAtEnd(),
      }),
      ({ id, unread, atEnd }, prev) => {
        const entered = !prev || prev.id !== id;

        if (entered) {
          // Anchor the new channel's first unread position (or clear the
          // previous channel's anchor when there is none).
          setLastId(
            unread
              ? (client().channelUnreads.get(id)?.lastMessageId as string)
              : undefined,
          );
        }

        if (unread && atEnd) {
          if (document.hasFocus()) {
            // acknowledge the message
            props.channel.ack();
          } else if (!lastId()) {
            // otherwise mark just below the latest message as the last
            // read location (taking away one second from the seed)
            setLastId(ulid(decodeTime(props.channel.lastMessageId!) - 1));
          }
        }
      },
    ),
  );

  // Mark as read on re-focus
  function onFocus() {
    if (props.channel.unread && isAtEnd()) {
      props.channel.ack();
    }
  }

  function onVisibilityChange() {
    if (document.visibilityState === "visible") onFocus();
  }

  // Chromium + webkit
  window.addEventListener("focus", onFocus);
  // Gecko
  document.addEventListener("focus", onFocus);
  // Mobile (eg. unlock screen)
  document.addEventListener("visibilitychange", onVisibilityChange);
  onCleanup(() => {
    // Mobile
    document.removeEventListener("visibilitychange", onVisibilityChange);
    // Gecko
    document.removeEventListener("focus", onFocus);
    // Chromium + webkit
    window.removeEventListener("focus", onFocus);
  });

  // Register ack/jump latest
  createKeybind(KeybindAction.CHAT_JUMP_END, () => {
    // Mark channel as read if not already
    if (props.channel.unread) {
      props.channel.ack();
    }

    // Clear the last unread id
    if (lastId()) {
      setLastId(undefined);
    }

    // Scroll to the bottom
    jumpToBottomRef?.();
  });

  // Sidebar scroll target
  let sidebarScrollTargetElement!: HTMLDivElement;

  // A role preview without ReadMessageHistory can't see messages, search or pins
  const canReadHistory = () =>
    !props.channel.server?.previewRoles ||
    props.channel.havePermission("ReadMessageHistory");

  const historyHidden = () => (
    <HistoryHidden>
      <Text class="body" size="large">
        <Trans>This role can't read the message history in this channel.</Trans>
      </Text>
    </HistoryHidden>
  );

  // Sidebar state
  const [sidebarState, setSidebarState] = createSignal<SidebarState>({
    state: "default",
  });

  // todo: in the future maybe persist per ID?
  createEffect(
    on(
      () => props.channel.id,
      () => setSidebarState({ state: "default" }),
    ),
  );

  // If this is a server text channel, sync the members
  // todo: useQuery
  createEffect(
    on(
      () => props.channel.serverId,
      (serverId, prevServerId) =>
        // This effect tracks channel, not serverId, therefore we must ensure the old serverId
        // is not the same as the current serverId
        prevServerId !== serverId &&
        props.channel.type === "TextChannel" &&
        props.channel.server?.syncMembers(isLargeServer(props.channel.server)),
    ),
  );

  return (
    <>
      <HookScope value="channel-header">
        <Header placement="primary">
          <ChannelHeader
            channel={props.channel}
            sidebarState={sidebarState}
            setSidebarState={setSidebarState}
          />
        </Header>
      </HookScope>
      <Content>
        <main class={main()} data-component="channel" data-part="main">
          <Show
            when={canConnect()}
            fallback={
              <BelowFloatingHeader>
                <div>
                  <NewMessages
                    lastId={lastId}
                    jumpBack={() => navigate(lastId()!)}
                    dismiss={() => setLastId()}
                  />
                </div>
              </BelowFloatingHeader>
            }
          >
            <VoiceChannelCallCardMount channel={props.channel} />
          </Show>

          <Show when={canReadHistory()} fallback={historyHidden()}>
            <Messages
              channel={props.channel}
              lastReadId={lastId}
              pendingMessages={(pendingProps) => (
                <DraftMessages
                  channel={props.channel}
                  tail={pendingProps.tail}
                  sentIds={pendingProps.ids}
                />
              )}
              highlightedMessageId={highlightMessageId}
              clearHighlightedMessage={() => navigate(".")}
              jumpToBottomRef={(ref) => (jumpToBottomRef = ref)}
              atEndFor={[atEndFor, setAtEndFor]}
            />
          </Show>

          <MessageComposition
            channel={props.channel}
            onMessageSend={() => jumpToBottomRef?.()}
          />
        </main>
        <Show
          when={
            (state.layout.getSectionState(
              LAYOUT_SECTIONS.MEMBER_SIDEBAR,
              true,
            ) &&
              canIHasSidebar(props.channel)) ||
            sidebarState().state !== "default"
          }
        >
          <div
            ref={sidebarScrollTargetElement}
            data-component="channel"
            data-part="sidebar"
            data-variant={
              sidebarState().state === "default"
                ? "members"
                : sidebarState().state
            }
            use:scrollable={{
              direction: "y",
              showOnHover: true,
              class: sidebar(),
            }}
            classList={{
              [membersSidebar]: sidebarState().state === "default",
              [wideSidebar]: sidebarState().state !== "default",
            }}
          >
            <Switch
              fallback={
                <MemberSidebar
                  channel={props.channel}
                  scrollTargetElement={sidebarScrollTargetElement}
                  isLargeServer={isLargeServer(props.channel.server)}
                />
              }
            >
              <Match when={sidebarState().state === "search"}>
                <WideSidebarContainer>
                  <SidebarTitle>
                    <Text class="label" size="large">
                      Search Results
                    </Text>
                  </SidebarTitle>
                  <Show when={canReadHistory()} fallback={historyHidden()}>
                    <TextSearchSidebar
                      channel={props.channel}
                      query={{
                        query: (sidebarState() as { query: string }).query,
                      }}
                    />
                  </Show>
                </WideSidebarContainer>
              </Match>
              <Match when={sidebarState().state === "pins"}>
                <WideSidebarContainer>
                  <SidebarTitle>
                    <Text class="label" size="large">
                      Pinned Messages
                    </Text>
                  </SidebarTitle>
                  <Show when={canReadHistory()} fallback={historyHidden()}>
                    <TextSearchSidebar
                      channel={props.channel}
                      query={{ pinned: true, sort: "Latest" }}
                    />
                  </Show>
                </WideSidebarContainer>
              </Match>
            </Switch>

            <Show when={sidebarState().state !== "default"}>
              <Keybind
                keybind={KeybindAction.CLOSE_SIDEBAR}
                onPressed={() => setSidebarState({ state: "default" })}
              />
            </Show>
          </div>
        </Show>
      </Content>
    </>
  );
}

const HistoryHidden = styled("div", {
  base: {
    flexGrow: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "var(--gap-lg)",
    textAlign: "center",
  },
});

/**
 * Main content row layout
 */
const Content = styled(
  "div",
  {
    base: {
      display: "flex",
      flexDirection: "row",
      flexGrow: 1,
      minWidth: 0,
      minHeight: 0,
    },
  },
  { defaultProps: { "data-component": "channel", "data-part": "body" } },
);

/**
 * Base styles
 */
const sidebar = cva({
  base: {
    flexShrink: 0,
    // margin: "var(--gap-md)",
    borderRadius: "var(--borderRadius-lg)",
    // color: "var(--colours-sidebar-channels-foreground)",
    // background: "var(--colours-sidebar-channels-background)",
  },
});

/**
 * Width of the sidebar when showing the member list, which fills it
 */
const membersSidebar = css({
  width: "var(--member-list-width, var(--layout-width-channel-sidebar))",
});

/**
 * Width of the sidebar when showing search results or pins
 */
const wideSidebar = css({
  width: "var(--layout-width-wide-sidebar, 360px)",
});

/**
 * Container styles
 */
const WideSidebarContainer = styled("div", {
  base: {
    paddingRight: "var(--gap-md)",
    width: "var(--layout-width-wide-sidebar, 360px)",
  },
});

/**
 * Sidebar title
 */
const SidebarTitle = styled("div", {
  base: {
    padding: "var(--gap-md)",
    color: "var(--md-sys-color-on-surface)",
  },
});
