import { Accessor, Match, Setter, Show, Switch } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Channel } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { getChannelIcon, useDevice } from "@revolt/common";
import { TextWithEmoji } from "@revolt/markdown";
import { useModals } from "@revolt/modal";
import { useVoice } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { LAYOUT_SECTIONS } from "@revolt/state/stores/Layout";
import {
  Button,
  IconButton,
  NonBreakingText,
  OverflowingText,
  Spacer,
  Symbol,
  typography,
  UserStatus,
} from "@revolt/ui";

import { HeaderIcon } from "../common/CommonHeader";

import { canIHasSidebar, SidebarState } from "./text/TextChannel";

interface Props {
  /**
   * Channel to render header for
   */
  channel: Channel;

  /**
   * Sidebar state
   */
  sidebarState?: Accessor<SidebarState>;

  /**
   * Set sidebar state
   */
  setSidebarState?: Setter<SidebarState>;
}

/**
 * Common channel header component
 */
export function ChannelHeader(props: Props) {
  const { openModal } = useModals();
  const client = useClient();
  const { t } = useLingui();
  const state = useState();
  const voice = useVoice();
  const { layout } = useDevice();

  const searchValue = () => {
    if (!props.sidebarState) return null;

    const state = props.sidebarState();
    if (state.state === "search") return state.query;
    return "";
  };

  return (
    <>
      <Switch>
        <Match
          when={
            props.channel.type === "TextChannel" ||
            props.channel.type === "Group"
          }
        >
          <HeaderIcon>
            <Symbol data-component="channel-header" data-part="icon">
              {getChannelIcon(props.channel)}
            </Symbol>
          </HeaderIcon>
          <NonBreakingText
            data-component="channel-header"
            data-part="title"
            class={
              typography({ class: "title", size: "medium" }) +
              " " +
              mobileOverflow
            }
            onClick={() =>
              openModal({
                type: "channel_info",
                channel: props.channel,
              })
            }
          >
            <TextWithEmoji content={props.channel.name!} />
          </NonBreakingText>
          <Show when={layout() !== "phone" && props.channel.description}>
            <Divider data-component="channel-header" data-part="divider" />
            <a
              class={descriptionLink}
              data-component="channel-header"
              data-part="topic"
              onClick={() =>
                openModal({
                  type: "channel_info",
                  channel: props.channel,
                })
              }
              use:floating={{
                tooltip: {
                  placement: "bottom",
                  content: t`Click to show full description`,
                },
              }}
            >
              <OverflowingText
                class={typography({ class: "title", size: "small" })}
              >
                <TextWithEmoji
                  content={props.channel.description?.split("\n").shift()}
                />
              </OverflowingText>
            </a>
          </Show>
        </Match>
        <Match when={props.channel.type === "DirectMessage"}>
          <HeaderIcon>
            <Symbol data-component="channel-header" data-part="icon">
              alternate_email
            </Symbol>
          </HeaderIcon>
          <OverflowingText data-component="channel-header" data-part="title">
            <TextWithEmoji content={props.channel.recipient?.username} />
          </OverflowingText>
          <UserStatus status={props.channel.recipient?.presence} size="8px" />
        </Match>
        <Match when={props.channel.type === "SavedMessages"}>
          <HeaderIcon>
            <Symbol data-component="channel-header" data-part="icon">
              note_stack
            </Symbol>
          </HeaderIcon>
          <span data-component="channel-header" data-part="title">
            <Trans>Saved Notes</Trans>
          </span>
        </Match>
      </Switch>

      <Spacer />

      <Show when={props.channel.isVoice && !voice.showCard(props.channel)}>
        <IconButton
          data-component="channel-header"
          data-part="action"
          data-action="join-voice"
          onPress={() => voice.connect(props.channel)}
          use:floating={{
            tooltip: {
              placement: "bottom",
              content: t`Join the voice channel`,
            },
          }}
        >
          <Symbol>call</Symbol>
        </IconButton>
      </Show>

      <Show
        when={
          (props.channel.type === "Group" || props.channel.serverId) &&
          props.channel.orPermission("ManageChannel", "ManagePermissions")
        }
      >
        <IconButton
          data-component="channel-header"
          data-part="action"
          data-action="channel-settings"
          onPress={() =>
            openModal({
              type: "settings",
              config: "channel",
              context: props.channel,
            })
          }
          use:floating={{
            tooltip: {
              placement: "bottom",
              content: t`Channel Settings`,
            },
          }}
        >
          <Symbol>settings</Symbol>
        </IconButton>
      </Show>

      <Show when={props.channel.type === "Group"}>
        <Button
          data-component="channel-header"
          data-part="action"
          data-action="add-members"
          variant="text"
          size="icon"
          onPress={() =>
            openModal({
              type: "add_members_to_group",
              group: props.channel,
              client: client(),
            })
          }
          use:floating={{
            tooltip: {
              placement: "bottom",
              content: t`Add friends to group`,
            },
          }}
        >
          <Symbol>person_add</Symbol>
        </Button>
      </Show>

      <Show when={props.sidebarState}>
        <IconButton
          data-component="channel-header"
          data-part="action"
          data-action="pins"
          use:floating={{
            tooltip: {
              placement: "bottom",
              content: t`View pinned messages`,
            },
          }}
          onPress={() =>
            props.sidebarState!().state === "pins"
              ? props.setSidebarState!({
                  state: "default",
                })
              : props.setSidebarState!({
                  state: "pins",
                })
          }
        >
          <Symbol>keep</Symbol>
        </IconButton>
      </Show>

      <Show when={props.sidebarState && canIHasSidebar(props.channel)}>
        <IconButton
          data-component="channel-header"
          data-part="action"
          data-action="members"
          onPress={() => {
            if (props.sidebarState!().state === "default") {
              state.layout.toggleSectionState(
                LAYOUT_SECTIONS.MEMBER_SIDEBAR,
                true,
              );
            } else {
              state.layout.setSectionState(
                LAYOUT_SECTIONS.MEMBER_SIDEBAR,
                true,
                true,
              );

              props.setSidebarState!({
                state: "default",
              });
            }
          }}
          use:floating={{
            tooltip: {
              placement: "bottom",
              content: t`View members`,
            },
          }}
        >
          <Symbol>group</Symbol>
        </IconButton>
      </Show>

      <Show when={searchValue() !== null}>
        <Show
          when={
            layout() === "desktop" || props.sidebarState!().state !== "default"
          }
          fallback={
            <IconButton
              data-component="channel-header"
              data-part="action"
              data-action="search"
              onPress={() =>
                props.setSidebarState!({ state: "search", query: "" })
              }
              use:floating={{
                tooltip: {
                  placement: "bottom",
                  content: t`Search`,
                },
              }}
            >
              <Symbol>search</Symbol>
            </IconButton>
          }
        >
          <SearchBox
            data-component="channel-header"
            data-part="search"
            placeholder="Search messages..."
            value={searchValue()!}
            onChange={(e) =>
              e.currentTarget.value
                ? props.setSidebarState!({
                    state: "search",
                    query: e.currentTarget.value,
                  })
                : props.setSidebarState!({
                    state: "default",
                  })
            }
          />
        </Show>
      </Show>
    </>
  );
}

const SearchBox = styled("input", {
  base: {
    height: "var(--header-search-height, 40px)",
    width: "var(--header-search-width, 240px)",
    paddingInline: "16px",
    borderRadius: "var(--header-search-radius, var(--borderRadius-full))",
    background:
      "var(--header-search-background, var(--md-sys-color-surface-container-high))",
  },
});

/**
 * Vertical divider between name and topic
 */
const Divider = styled("div", {
  base: {
    height: "var(--header-divider-height, 20px)",
    margin: "0px 5px",
    paddingLeft: "1px",
    backgroundColor:
      "var(--header-divider-color, var(--md-sys-color-outline-variant))",
  },
});

/**
 * Link for the description
 */
const descriptionLink = css({
  minWidth: 0,
});

const mobileOverflow = css({
  _phone: {
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
});
