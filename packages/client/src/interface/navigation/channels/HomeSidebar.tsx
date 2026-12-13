import { Match, Show, Switch, createMemo, splitProps } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { VirtualContainer } from "@minht11/solid-virtual-container";
import { Channel } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { ChannelContextMenu, UserContextMenu } from "@revolt/app";
import { useClient } from "@revolt/client";
import { useDevice } from "@revolt/common";
import Instance from "@revolt/instance/Instance";
import { TextWithEmoji } from "@revolt/markdown";
import { useModals } from "@revolt/modal";
import { useLocation, useNavigate } from "@revolt/routing";
import {
  Avatar,
  Deferred,
  HookScope,
  MenuButton,
  OverflowingText,
  Tooltip,
  UserStatus,
  typography,
} from "@revolt/ui";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { SidebarBase } from "./common";

interface Props {
  /**
   * Ordered list of conversations
   */
  conversations: () => Channel[];

  /**
   * Current channel ID
   */
  channelId?: string;

  /**
   * Open the saved notes channel
   */
  openSavedNotes: (
    navigate?: ReturnType<typeof useNavigate>,
  ) => string | undefined;
}

/**
 * Display home navigation and conversations
 */
export const HomeSidebar = (props: Props) => {
  const { t } = useLingui();
  const client = useClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { openModal } = useModals();
  const { isMobile } = useDevice();

  const savedNotesChannelId = createMemo(() => props.openSavedNotes());

  let scrollTargetElement!: HTMLDivElement;

  const pendingRequests = createMemo(() => {
    return client().users.filter((user) => user.relationship === "Incoming")
      .length;
  });

  return (
    <HookScope value="channel-list">
      <SidebarBase class="channel_bar home" data-variant="home">
        <div ref={scrollTargetElement} use:invisibleScrollable>
          <List>
            <Header data-component="channel-list" data-part="title">
              <Trans>Conversations</Trans>
            </Header>

            <MenuButton
              data-kind="home"
              href="/app"
              size="normal"
              icon={
                <Symbol data-component="channel-list" data-part="item-icon">
                  home
                </Symbol>
              }
              attention={
                Instance.relPath(location.pathname) === "/app"
                  ? "selected"
                  : "normal"
              }
            >
              <ButtonTitle>
                <Trans>Home</Trans>
              </ButtonTitle>
            </MenuButton>

            <div class={homeGap} />

            <MenuButton
              data-kind="friends"
              href="/friends"
              size="normal"
              icon={
                <Symbol data-component="channel-list" data-part="item-icon">
                  group
                </Symbol>
              }
              attention={
                Instance.relPath(location.pathname) === "/friends"
                  ? "selected"
                  : "normal"
              }
            >
              <ButtonTitle>
                <Trans>Friends</Trans>
                <div class={grow} />
                <Show when={pendingRequests()}>
                  <PendingBadge
                    data-component="channel-list"
                    data-part="pending-badge"
                  >
                    {pendingRequests()} requests
                  </PendingBadge>
                </Show>
              </ButtonTitle>
            </MenuButton>

            <div class={homeGap} />

            <Switch
              fallback={
                <MenuButton
                  data-kind="saved-notes"
                  size="normal"
                  attention={"normal"}
                  icon={
                    <Symbol data-component="channel-list" data-part="item-icon">
                      note_stack
                    </Symbol>
                  }
                  onClick={() => props.openSavedNotes(navigate)}
                >
                  <ButtonTitle>
                    <Trans>Saved Notes</Trans>
                  </ButtonTitle>
                </MenuButton>
              }
            >
              <Match when={savedNotesChannelId()}>
                <MenuButton
                  data-kind="saved-notes"
                  href={`/channel/${savedNotesChannelId()}`}
                  size="normal"
                  icon={
                    <Symbol data-component="channel-list" data-part="item-icon">
                      note_stack
                    </Symbol>
                  }
                  attention={
                    props.channelId && savedNotesChannelId() === props.channelId
                      ? "selected"
                      : "normal"
                  }
                >
                  <ButtonTitle>
                    <Trans>Saved Notes</Trans>
                  </ButtonTitle>
                </MenuButton>
              </Match>
            </Switch>

            <Category data-component="channel-list" data-part="category-title">
              Direct Messages
              <a
                class={css({ cursor: "pointer" })}
                data-component="channel-list"
                data-part="action"
                data-action="create-group"
                onClick={() =>
                  openModal({
                    type: "create_group",
                    client: client(),
                  })
                }
                use:floating={{
                  tooltip: {
                    placement: "right",
                    content: t`Create a new group`,
                  },
                }}
              >
                <Symbol size={20} marginTop="2px">
                  add
                </Symbol>
              </a>
            </Category>

            <Deferred>
              <VirtualContainer
                items={props.conversations()}
                scrollTarget={scrollTargetElement}
                itemSize={{ height: 48 }}
              >
                {(item) => (
                  <div
                    class={conversationRow}
                    style={{
                      ...item.style,
                      width: "100%",
                    }}
                  >
                    <Entry
                      // @ts-expect-error missing type on Entry
                      role="listitem"
                      tabIndex={item.tabIndex}
                      channel={item.item}
                      active={item.item.id === props.channelId}
                      isMobile={isMobile}
                    />
                  </div>
                )}
              </VirtualContainer>
            </Deferred>
          </List>
        </div>
      </SidebarBase>
    </HookScope>
  );
};

export const Header = styled("div", {
  base: {
    alignItems: "center",
    fontWeight: 600,
    userSelect: "none",
    overflow: "hidden",
    textOverflow: "ellipsis",
    height: "48px",
    lineHeight: "48px",
    verticalAlign: "middle",
    margin: "var(--gap-md)",
    marginLeft: "var(--gap-lg)",
    color: "var(--md-sys-color-on-surface)",
    backgroundColor:
      "var(--header-secondary-background, var(--md-sys-color-surface-variant))",
  },
});

/**
 * Space between the fixed home entries
 */
const homeGap = css({
  height: "var(--channel-list-home-gap, 5px)",
});

/**
 * Push trailing content to the end of the row
 */
const grow = css({
  flex: "1 1 auto",
});

/**
 * Spacing around each virtualised conversation
 */
const conversationRow = css({
  paddingBlock: "3px",
});

/**
 * Button title
 */
const ButtonTitle = styled("div", {
  base: {
    gap: "var(--gap-md)",
    height: "100%",
    display: "flex",
    alignItems: "center",
  },
});

const PendingBadge = styled("div", {
  base: {
    ...typography.raw({ class: "label", size: "small" }),
    padding: "var(--gap-sm) var(--gap-md)",
    color: "var(--unread-badge-foreground, var(--md-sys-color-on-error))",
    background: "var(--unread-badge-background, var(--md-sys-color-error))",
    borderRadius: "var(--borderRadius-md)",
  },
});

const Category = styled("div", {
  base: {
    display: "flex",
    paddingInline: "var(--gap-lg)",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: "calc(var(--gap-xl) - 5px)",
    paddingBottom: "var(--gap-md)",

    ...typography.raw({ class: "label", size: "small" }),
    fontSize: "var(--channel-list-category-font-size, 13px)",
  },
});

/**
 * Styles required to correctly display name and status
 */
const NameStatusStack = styled("div", {
  base: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
});

/**
 * Single conversation entry
 */
function Entry(
  props: { channel: Channel; active: boolean; isMobile: boolean } /*& Omit<
    ComponentProps<typeof Link>,
    "href"
  >*/,
) {
  const [local, remote] = splitProps(props, ["channel", "active", "isMobile"]);

  const { t } = useLingui();
  const { openModal } = useModals();

  /**
   * Determine user status if present
   */
  const status = () =>
    local.channel.recipient?.statusMessage((s) =>
      s === "Online"
        ? t`Online`
        : s === "Busy"
          ? t`Busy`
          : s === "Focus"
            ? t`Focus`
            : s === "Idle"
              ? t`Idle`
              : t`Offline`,
    );

  return (
    <MenuButton
      {...remote}
      data-kind={local.channel.type === "Group" ? "group" : "dm"}
      data-unread={local.channel.unread || undefined}
      data-mentioned={!!local.channel.mentions?.size || undefined}
      href={`/channel/${local.channel.id}`}
      size="normal"
      alert={
        !local.active &&
        local.channel.unread &&
        (local.channel.mentions?.size || true)
      }
      attention={
        local.active
          ? "selected"
          : local.channel.muted
            ? "muted"
            : local.channel.unread
              ? "active"
              : "normal"
      }
      icon={
        <Switch>
          <Match when={local.channel.type === "Group"}>
            <Avatar
              size={32}
              shape="rounded-square"
              fallback={local.channel.name}
              src={local.channel.iconURL}
              primaryContrast
            />
          </Match>
          <Match when={local.channel.type === "DirectMessage"}>
            <Avatar
              size={32}
              src={local.channel.iconURL}
              holepunch="bottom-right"
              overlay={
                <UserStatus.Graphic
                  status={local.channel?.recipient?.presence}
                />
              }
            />
          </Match>
        </Switch>
      }
      use:floating={{
        contextMenu: () =>
          local.channel.type === "DirectMessage" ? (
            <UserContextMenu
              user={local.channel.recipient!}
              channel={local.channel}
            />
          ) : (
            <ChannelContextMenu channel={local.channel} />
          ),
      }}
    >
      <NameStatusStack>
        <Switch>
          <Match when={local.channel.type === "Group"}>
            <OverflowingText>
              <TextWithEmoji content={local.channel.name!} />
            </OverflowingText>
            <span class={typography({ class: "_status" })}>
              {/* <Plural
                  value={local.channel.recipientIds.size}
                  one="# Member"
                  other="# Members"
                /> */}
              {local.channel.recipientIds.size}{" "}
              {local.channel.recipientIds.size > 1 ? `Members` : "Member"}
            </span>
          </Match>
          <Match when={local.channel.type === "DirectMessage"}>
            <OverflowingText>
              {local.channel?.recipient?.displayName}
            </OverflowingText>
            <Show when={status()}>
              <Tooltip
                content={() => <TextWithEmoji content={status()!} />}
                placement="top-start"
                aria={status()!}
              >
                <OverflowingText class={typography({ class: "_status" })}>
                  <TextWithEmoji content={status()!} />
                </OverflowingText>
              </Tooltip>
            </Show>
          </Match>
        </Switch>
      </NameStatusStack>
    </MenuButton>
  );
}

/**
 * Inner scrollable list
 * We fix the width in order to prevent scrollbar from moving stuff around
 */
const List = styled("div", {
  base: {
    width: "var(--layout-width-channel-sidebar)",
  },
});
