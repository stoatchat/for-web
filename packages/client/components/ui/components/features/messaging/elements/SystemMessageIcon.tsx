import {
  BiRegularAlignLeft,
  BiRegularLeftArrowAlt,
  BiRegularMinus,
  BiRegularPhone,
  BiRegularPin,
  BiRegularPlus,
  BiRegularRightArrowAlt,
  BiRegularX,
  BiSolidImage,
  BiSolidInfoCircle,
  BiSolidKey,
  BiSolidPurchaseTag,
  BiSolidShieldX,
  BiSolidXCircle,
} from "solid-icons/bi";
import { Match, Switch } from "solid-js";

import { SystemMessage } from "@stoat/lib";
import { styled } from "styled-system/jsx";

import { useTime } from "@revolt/i18n";
import { Tooltip } from "@revolt/ui/components/floating";
import { Time, formatTime } from "@revolt/ui/components/utils";

/**
 * System Message Icon
 */
export function SystemMessageIcon(props: {
  createdAt: Date;
  isServer: boolean;
  systemMessage: SystemMessage;
}) {
  const dayjs = useTime();

  return (
    <Base
      data-component="message"
      data-part="system-icon"
      data-type={props.systemMessage.type}
      type={props.systemMessage.type}
    >
      <Tooltip
        content={() => <Time format="relative" value={props.createdAt} />}
        aria={
          formatTime(dayjs, {
            format: "relative",
            value: props.createdAt,
          }) as string
        }
        placement="top"
      >
        <Switch fallback={<BiSolidInfoCircle size={16} />}>
          <Match when={props.systemMessage.type === "user_added"}>
            <BiRegularPlus size={16} />
          </Match>
          <Match
            when={props.systemMessage.type === "user_left" && !props.isServer}
          >
            <BiRegularMinus size={16} />
          </Match>
          <Match when={props.systemMessage.type === "user_remove"}>
            <BiRegularX size={16} />
          </Match>
          <Match when={props.systemMessage.type === "user_kicked"}>
            <BiSolidXCircle size={16} />
          </Match>
          <Match when={props.systemMessage.type === "user_banned"}>
            <BiSolidShieldX size={16} />
          </Match>
          <Match when={props.systemMessage.type === "user_joined"}>
            <BiRegularRightArrowAlt size={16} />
          </Match>
          <Match
            when={props.systemMessage.type === "user_left" && props.isServer}
          >
            <BiRegularLeftArrowAlt size={16} />
          </Match>
          <Match when={props.systemMessage.type === "channel_renamed"}>
            <BiSolidPurchaseTag size={16} />
          </Match>
          <Match
            when={props.systemMessage.type === "channel_description_changed"}
          >
            <BiRegularAlignLeft size={16} />
          </Match>
          <Match when={props.systemMessage.type === "channel_icon_changed"}>
            <BiSolidImage size={16} />
          </Match>
          <Match
            when={props.systemMessage.type === "channel_ownership_changed"}
          >
            <BiSolidKey size={16} />
          </Match>
          <Match
            when={
              props.systemMessage.type === "message_pinned" ||
              props.systemMessage.type === "message_unpinned"
            }
          >
            <BiRegularPin size={16} />
          </Match>
          <Match when={props.systemMessage.type === "call_started"}>
            <BiRegularPhone size={16} />
          </Match>
        </Switch>
      </Tooltip>
    </Base>
  );
}

const Base = styled("div", {
  base: {
    width: "62px",
    display: "grid",
    placeItems: "center",
  },
  variants: {
    type: {
      user_added: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      user_joined: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      channel_ownership_changed: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      user_left: {
        color:
          "var(--system-message-icon-negative-color, var(--md-sys-color-error))",
      },
      user_kicked: {
        color:
          "var(--system-message-icon-negative-color, var(--md-sys-color-error))",
      },
      user_banned: {
        color:
          "var(--system-message-icon-negative-color, var(--md-sys-color-error))",
      },
      text: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      user_remove: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      channel_renamed: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      channel_description_changed: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      channel_icon_changed: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      message_pinned: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      message_unpinned: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
      call_started: {
        color: "var(--system-message-icon-color, var(--md-sys-color-primary))",
      },
    },
  },
});
