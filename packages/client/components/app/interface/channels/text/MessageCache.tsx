import {
  type JSX,
  createContext,
  createEffect,
  on,
  onCleanup,
  onMount,
  useContext,
} from "solid-js";

import { Channel, Client, Message } from "@stoat/lib";

import { useClientLifecycle } from "@revolt/client";
import { State } from "@revolt/client/Controller";

type ChannelState = {
  messages: Message[];
  atStart: boolean;
  atEnd: boolean;
  scrollTop?: number;
};

/**
 * Maximum number of channels kept in the message cache
 */
export const MAX_CACHE_CHANNELS = 20;

/**
 * Drop the oldest cached channels until the cache is within the cap,
 * notifying the caller for each evicted channel
 * @param cache Cache keyed by channel id, in least-recently-used order
 * @param onEvict Callback invoked with each evicted channel id
 */
export function evictOldest(
  cache: Record<string, ChannelState>,
  onEvict: (channelId: string) => void,
): void {
  while (Object.keys(cache).length > MAX_CACHE_CHANNELS) {
    const oldest = Object.keys(cache)[0];
    delete cache[oldest];
    onEvict(oldest);
  }
}

const CacheContext = createContext<{
  manage(channel: Channel, state: ChannelState): void;
  unmanage(channel: Channel): ChannelState | void;
  // preload(channel: Channel): void; :: future optimisation feature
}>();

/**
 * Persistent message & channel state cache
 */
export function MessageCache(props: { client: Client; children: JSX.Element }) {
  const lifecycle = useClientLifecycle();
  const cache: Record<string, ChannelState> = {};

  /**
   * Handle incoming messages
   * @param message Message object
   */
  function onMessage(message: Message) {
    const entry = cache[message.channelId];
    if (entry?.atEnd) {
      entry.messages = [message, ...entry.messages].slice(0, 50);
    }
  }

  /**
   * Handle deleted messages
   */
  function onMessageDelete(message: { id: string; channelId: string }) {
    const entry = cache[message.channelId];
    if (entry) {
      entry.messages = entry.messages.filter((msg) => msg.id !== message.id);
    }
  }

  // Add listener for messages
  onMount(() => {
    props.client.addListener("messageCreate", onMessage);
    props.client.addListener("messageDelete", onMessageDelete);
  });

  onCleanup(() => {
    props.client.removeListener("messageCreate", onMessage);
    props.client.removeListener("messageDelete", onMessageDelete);
  });

  // Clear cache when we reconnect
  createEffect(
    on(
      () => lifecycle.lifecycle.state(),
      (state) => {
        if (state === State.Connected) {
          for (const key of Object.keys(cache)) {
            delete cache[key];
          }
        }
      },
      { defer: true },
    ),
  );

  return (
    <CacheContext.Provider
      value={{
        manage(channel, state) {
          // Refresh recency so re-caching a channel makes it newest
          delete cache[channel.id];
          cache[channel.id] = state;

          // Evicted channels no longer have a focus
          // eslint-disable-next-line solid/reactivity -- client is stable for the component's lifetime
          evictOldest(cache, (channelId) =>
            props.client.messageController.clearFocus(channelId),
          );
        },
        unmanage(channel) {
          if (cache[channel.id]) {
            const state = cache[channel.id];
            delete cache[channel.id];
            return state;
          }
        },
      }}
    >
      {props.children}
    </CacheContext.Provider>
  );
}

export function useMessageCache() {
  return useContext(CacheContext);
}
