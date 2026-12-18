import { Component, Match, Show, Switch, createMemo } from "solid-js";

import { Channel } from "@stoat/lib";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { useDevice } from "@revolt/common";
import { Navigate, useParams } from "@revolt/routing";

import { ViewAsBanner } from "../navigation/channels/ViewAsBanner";
import { AgeGate } from "./AgeGate";
import { TextChannel } from "./text/TextChannel";

/**
 * Channel layout
 */
const Base = styled("div", {
  base: {
    minWidth: 0,
    flexGrow: 1,
    display: "flex",
    position: "relative",
    flexDirection: "column",
  },
});

export interface ChannelPageProps {
  channel: Channel;
}

/**
 * Channel type names exposed to custom CSS as data-channel-type
 */
const CHANNEL_TYPE_NAMES: Record<Channel["type"], string> = {
  TextChannel: "text",
  DirectMessage: "dm",
  Group: "group",
  SavedMessages: "saved",
};

const TEXT_CHANNEL_TYPES: Channel["type"][] = [
  "TextChannel",
  "DirectMessage",
  "Group",
  "SavedMessages",
];

/**
 * Channel component
 */
export const ChannelPage: Component = () => {
  const params = useParams();
  const client = useClient();
  const device = useDevice();
  const channel = createMemo(() => client()!.channels.get(params.channel)!);

  return (
    <Base
      data-component="channel"
      data-part="root"
      data-channel-type={
        channel() ? CHANNEL_TYPE_NAMES[channel().type] : undefined
      }
    >
      <Show when={device.layout() === "phone" && channel()?.server}>
        <ViewAsBanner server={channel().server!} compact />
      </Show>
      <Switch fallback="Unknown channel type!">
        <Match when={!channel()}>
          <Navigate href={"../.."} />
        </Match>
        <Match when={!channel().isVisible}>
          <Navigate href={`/server/${channel().serverId}`} />
        </Match>
        <Match when={TEXT_CHANNEL_TYPES.includes(channel()!.type)}>
          <AgeGate
            enabled={channel().mature}
            contentId={channel().id}
            contentName={"#" + channel().name}
            contentType="channel"
          >
            <TextChannel channel={channel()} />
          </AgeGate>
        </Match>
        {/* <Match when={channel()!.type === "VoiceChannel"}>
            <Header placement="primary">
              <ChannelHeader channel={channel()} />
            </Header>
          </Match> */}
      </Switch>
    </Base>
  );
};
