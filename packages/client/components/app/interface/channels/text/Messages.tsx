import {
  Accessor,
  For,
  JSX,
  Match,
  Show,
  Signal,
  Switch,
  batch,
  createEffect,
  createMemo,
  createSignal,
  on,
  onCleanup,
  onMount,
  splitProps,
} from "solid-js";

import { Channel, Message as MessageInterface } from "@stoat/lib";
import isEqual from "lodash.isequal";
import { styled } from "styled-system/jsx";

import { useClient, useClientLifecycle } from "@revolt/client";
import { State } from "@revolt/client/Controller";
import { useTime } from "@revolt/i18n";
import { useState } from "@revolt/state";
import {
  BlockedMessage,
  ConversationStart,
  Deferred,
  JumpToBottom,
  MessageDivider,
} from "@revolt/ui";
import {
  ListView2,
  ListView2Update,
} from "@revolt/ui/components/utils/ListView2";

import { CompositionInfo } from "./CompositionInfo";
import { Message } from "./Message";
import { useMessageCache } from "./MessageCache";

/**
 * Initial fetch limit
 */
const INITIAL_FETCH_LIMIT = 30;

/**
 * Fetch limit
 */
const FETCH_LIMIT = 50;

/**
 * Display limit
 */
const DISPLAY_LIMIT = 150;

interface Props {
  /**
   * Channel to fetch messages from
   */
  channel: Channel;

  /**
   * Pending messages to render at the end of the list
   */
  pendingMessages?: (props: { tail: boolean; ids: string[] }) => JSX.Element;

  /**
   * Highlighted message id
   */
  highlightedMessageId: Accessor<string | undefined>;

  /**
   * Last read message id
   */
  lastReadId: Accessor<string | undefined>;

  /**
   * Clear the highlighted message
   */
  clearHighlightedMessage: () => void;

  /**
   * Bind the initial messages function to the parent component
   * @param fn Function
   */
  jumpToBottomRef?: (fn: (nearby?: string) => void) => void;

  atEndFor?: Signal<string>;
}

/**
 * Render messages in a Channel
 */
export function Messages(props: Props) {
  const cache = useMessageCache();
  const lifecycle = useClientLifecycle();
  const client = useClient();
  const state = useState();
  const dayjs = useTime();

  /**
   * Loaded messages
   */
  const [messages, setMessagesRaw] = createSignal<MessageInterface[]>([]);

  /**
   * Whether we've reached the start of the conversation
   */
  const [atStart, setStart] = createSignal(false);

  /**
   * Whether we've reached the end of the conversation
   */
  // eslint-disable-next-line solid/reactivity
  const [atEndFor, setAtEndFor] = props.atEndFor ?? createSignal("");

  const isAtEnd = () => atEndFor() === props.channel.id;

  /**
   * The current direction of fetching
   */
  const [fetching, setFetching] = createSignal<
    "initial" | "upwards" | "downwards" | "jump_end" | "jump_msg"
  >();

  /**
   * Whether the current fetch has failed
   */
  const [failure, setFailure] = createSignal(false);

  /**
   * Whether the first render pass has settled
   *
   * The skeletons in ListView2 are watching for intersections. This flag
   * prevents them from listening for the first render.
   */
  const [renderSettled, setRenderSettled] = createSignal(false);

  // Immediately set render settled to true after first render
  setTimeout(() => {
    setRenderSettled(true);
  });

  /**
   * Collect messages during fetches
   *
   * The new message handler should write into this if it
   * is defined as opposed to appending to messages[] list
   */
  let collectedMessages: MessageInterface[] | undefined;

  /**
   * Pre-empt the current fetch
   */
  let preemptFetch: () => void | undefined;

  /**
   * Reference for the list container so we can scroll to elements
   */
  const [listRef, setListRef] = createSignal<HTMLDivElement>();

  /**
   * Whether we're allowed to read messages in this channel
   */
  const canReadHistory = createMemo(() =>
    props.channel.havePermission("ReadMessageHistory"),
  );

  /**
   * Whether we can fetch
   * @returns Boolean
   */
  function canFetch() {
    return canReadHistory() && (!fetching() || failure());
  }

  /**
   * Pre-empt the current fetch
   */
  function preempt() {
    batch(() => {
      setFetching();
      setFailure(false);
      preemptFetch?.();
    });
  }

  /**
   * Helper for checking if we've been pre-empted
   * @returns Function to check if we have been pre-empted
   */
  function newPreempted() {
    const channel = props.channel;
    let preempted = false;
    preemptFetch = () => {
      preempted = true;
    };

    return () => preempted || channel !== props.channel;
  }

  /**
   * Update messages, capping the list at DISPLAY_LIMIT
   *
   * By default the oldest messages are dropped. Pass trimFromStart to drop the
   * newest instead.
   * @param next New message list, or an updater receiving the previous list
   * @param trimFromStart Drop from the start (newest) instead of the end (oldest)
   * @returns Whether the list was trimmed to the display limit
   */
  function setMessages(
    next:
      | MessageInterface[]
      | ((prev: MessageInterface[]) => MessageInterface[]),
    trimFromStart = false,
  ) {
    let trimmed = false;
    setMessagesRaw((prev) => {
      const nextMessages = typeof next === "function" ? next(prev) : next;
      if (nextMessages.length <= DISPLAY_LIMIT) return nextMessages;
      trimmed = true;
      return trimFromStart
        ? nextMessages.slice(nextMessages.length - DISPLAY_LIMIT)
        : nextMessages.slice(0, DISPLAY_LIMIT);
    });

    // Dropping from the end removes the oldest rows, so the view no
    // longer shows the start of the conversation
    if (trimmed && !trimFromStart) setStart(false);

    return trimmed;
  }

  /**
   * Safely update messages by applying consistency checks
   * @param messagesArr Array of message arrays
   * @param trimFromStart Drop from the start (newest) instead of the end (oldest)
   * @returns Whether the list was trimmed to the display limit
   */
  function setMessagesSafely(
    messagesArr: MessageInterface[][],
    trimFromStart = false,
  ) {
    return setMessages(
      messagesArr.flat().toSorted((a, b) => b.id.localeCompare(a.id)),
      trimFromStart,
    );
  }

  /**
   * Execute a trim in the message controller around the middle of the current
   * view.
   *
   * Must be called after the view list has been updated.
   */
  function trimMessages(channelId: string = props.channel.id) {
    const current = messages();
    if (!current.length) return;
    const controller = client().messageController;
    if (atEndFor() === channelId) {
      // Newest-keep already covers the view; drop the focus window
      controller.clearFocus(channelId);
    } else {
      controller.trim(channelId, current[Math.floor(current.length / 2)].id);
    }
  }

  /**
   * Helper function to find the closest parent scroll container
   * @param el Element
   * @returns Element
   */
  function findScrollContainer(el: Element | null | undefined) {
    if (!el) {
      return null;
    } else if (["scroll", "auto"].includes(getComputedStyle(el).overflowY)) {
      return el;
    } else {
      return findScrollContainer(el.parentElement);
    }
  }

  /**
   * Initial load subroutine
   * @param nearby Message we should load around (and then scroll to)
   */
  async function caseInitialLoad(nearby?: string) {
    // Pre-empt any fetches
    preempt();

    setFetching("initial");

    // Handle incoming pre-emptions
    const preempted = newPreempted();

    // Clear the messages list
    // NB. component does not remount on channel switch
    setMessages([]);

    // Set the initial position
    setStart(false);
    // Assume that nearby = not at end as most linked messages will be in the past
    setAtEndFor(nearby ? "" : props.channel.id);

    // Start collecting messages
    const collected: MessageInterface[] = [];
    collectedMessages = collected;

    try {
      // Fetch messages for channel
      let messages;

      const existingState = cache!.unmanage(props.channel);

      if (!canReadHistory()) {
        collectedMessages = undefined;
        batch(() => {
          setStart(true);
          setAtEndFor(props.channel.id);
          setFetching();
        });
        return;
      }

      const useExistingState = existingState && !nearby;

      if (useExistingState) {
        messages = existingState.messages;
      } else {
        messages = await props.channel
          .fetchMessagesWithUsers({ limit: INITIAL_FETCH_LIMIT, nearby })
          .then(({ messages }) => messages);
      }

      // Cancel if we've been pre-empted
      if (preempted()) {
        if (collectedMessages === collected) collectedMessages = undefined;
        return;
      }

      // Assume we are not at the end if we jumped to a message
      // NB. we set this late to not display the "jump to bottom" bar
      if (typeof nearby === "string") {
        setAtEndFor(
          // If the messages fetched include the latest message,
          // then we are at the end and mark the channel as such.
          messages.findIndex(
            (msg) => msg.id === props.channel.lastMessageId,
          ) !== -1
            ? props.channel.id
            : "",
        );
      }
      // Check if we're at the start of the conversation otherwise
      else if (!useExistingState && messages.length < INITIAL_FETCH_LIMIT) {
        setStart(true);
      }
      // Apply existing state if present
      else if (existingState) {
        setStart(existingState.atStart);
        setAtEndFor(existingState.atEnd ? props.channel.id : "");
      }

      // Merge list with any new ones that have come in if we are at the end
      if (isAtEnd()) {
        const knownIds = new Set(collected.map((x) => x.id));
        setMessagesSafely([
          collected,
          messages.filter((x) => !knownIds.has(x.id)),
        ]);
      }
      // Otherwise just replace the whole list
      else {
        setMessages(messages);
      }

      // Stop collecting messages
      if (collectedMessages === collected) collectedMessages = undefined;

      trimMessages();

      // Mark as fetching has ended
      setFetching();

      // If we're not at the end, restore scroll position
      if (existingState && !existingState.atEnd) {
        setTimeout(() =>
          findScrollContainer(listRef())?.scrollTo({
            top: existingState.scrollTop!,
            behavior: "instant",
          }),
        );
      }
      // Or... reset scroll to the end
      else if (isAtEnd()) {
        setTimeout(() =>
          findScrollContainer(listRef())?.scrollTo({
            top: 9999999,
            behavior: "instant",
          }),
        );
      }
    } catch {
      if (preempted()) return;

      // Keep track of any failures (and allow retry / other actions)
      setFailure(true);
      setFetching();
    }
  }

  /**
   * Fetch upwards from current position
   */
  async function caseFetchUpwards(): Promise<ListView2Update | undefined> {
    // Pre-conditions:
    // - Must not already be at the start
    // - Must not already be fetching (or otherwise the fetch must have failed)
    if (atStart() || !canFetch()) return;

    // In-case initial load failed and left us with an empty message list
    if (messages().length === 0) {
      caseInitialLoad(props.highlightedMessageId());
      return;
    }

    // Indicate we are fetching upwards
    setFetching("upwards");

    // Handle incoming pre-emptions
    const preempted = newPreempted();

    // Protect the currently displayed rows until the commit
    const displayedIds = messages().map((message) => message.id);
    for (const id of displayedIds) {
      client().messageController.protect(id);
    }
    const releaseDisplayed = () => {
      for (const id of displayedIds) {
        client().messageController.unprotect(id);
      }
    };

    try {
      // Fetch messages for channel
      const result = await props.channel.fetchMessagesWithUsers({
        limit: FETCH_LIMIT,
        // Take the id of the oldest message currently fetched
        before: messages().slice(-1)[0].id,
      });

      // Cancel if we've been pre-empted
      if (preempted()) {
        releaseDisplayed();
        return;
      }

      // If it's less than we expected, we are at the start
      if (result.messages.length < FETCH_LIMIT) {
        setStart(true);
      }

      // Prepend messages if we received any
      if (result.messages.length) {
        // Keep the fetched page from being trimmed before it is displayed;
        // commitToDOM may be deferred until scrolling settles
        const pendingIds = result.messages.map((message) => message.id);
        for (const id of pendingIds) {
          client().messageController.protect(id);
        }

        const msgs = messages();
        return {
          scrollAnchorId: msgs[msgs.length - 1].id,
          commitToDOM() {
            // The list may hold off committing until scrolling settles
            if (preempted()) {
              for (const id of pendingIds) {
                client().messageController.unprotect(id);
              }
              releaseDisplayed();
              return;
            }

            // Trimming drops the newest messages, so we are no longer at the end
            if (setMessagesSafely([messages(), result.messages], true)) {
              setAtEndFor("");
            }

            trimMessages();

            for (const id of pendingIds) {
              client().messageController.unprotect(id);
            }

            releaseDisplayed();

            setFetching();
          },
        };
      } else {
        releaseDisplayed();
        setFetching();
      }
    } catch {
      releaseDisplayed();
      if (preempted()) return;

      // Keep track of any failures (and allow retry / other actions)
      setFailure(true);
      setFetching();
    }
  }

  /**
   * Fetch downwards from current position
   */
  async function caseFetchDownwards(): Promise<ListView2Update | undefined> {
    // Pre-conditions:
    // - Must not already be at the end
    // - Must not already be fetching (or otherwise the fetch must have failed)
    if (isAtEnd() || !canFetch()) return;

    // In-case initial load failed and left us with an empty message list
    if (messages().length === 0) {
      caseInitialLoad(props.highlightedMessageId());
      return;
    }

    // Indicate we are fetching downwards
    setFetching("downwards");

    // Handle incoming pre-emptions
    const preempted = newPreempted();

    try {
      // Fetch messages after the newest message we have
      const result = await props.channel.fetchMessagesWithUsers({
        limit: FETCH_LIMIT,
        after: messages()[0].id,
        sort: "Oldest",
      });

      // Cancel if we've been pre-empted
      if (preempted()) return;

      // If it's less than we expected, we are at the end
      if (result.messages.length < FETCH_LIMIT) {
        setAtEndFor(props.channel.id);
      }

      // If we received any messages at all, append them to the bottom
      if (result.messages.length) {
        // Keep the fetched page from being trimmed before it is displayed;
        // commitToDOM may be deferred until scrolling settles
        const pendingIds = result.messages.map((message) => message.id);
        for (const id of pendingIds) {
          client().messageController.protect(id);
        }

        return {
          scrollAnchorId: messages()[0].id,
          commitToDOM() {
            // The list may hold off committing until scrolling settles
            if (preempted()) {
              for (const id of pendingIds) {
                client().messageController.unprotect(id);
              }
              return;
            }

            setMessages([...result.messages.reverse(), ...messages()]);

            trimMessages();

            for (const id of pendingIds) {
              client().messageController.unprotect(id);
            }

            setFetching();
          },
        };
      } else {
        // Mark as fetching has ended
        setFetching();
      }
    } catch {
      if (preempted()) return;

      // Keep track of any failures (and allow retry / other actions)
      setFailure(true);
      setFetching();
    }
  }

  /**
   * Jump to the present messages
   */
  async function caseJumpToBottom() {
    if (!canReadHistory()) return;

    // Scroll to the bottom if we're already at the end
    // Scroll the list itself, scrollIntoView drags the page up on iOS
    if (isAtEnd()) {
      // The list is reversed, so 0 is the bottom
      const el = findScrollContainer(listRef());
      el?.scrollTo({ top: 0, behavior: "smooth" });
    }
    // Otherwise fetch present messages
    else {
      // Pre-empty any fetches
      preempt();
      setFetching("jump_end");

      // Handle incoming pre-emptions
      const preempted = newPreempted();

      // Start collecting messages
      const collected: MessageInterface[] = [];
      collectedMessages = collected;

      try {
        // Fetch messages for channel
        const { messages } = await props.channel.fetchMessagesWithUsers({
          limit: FETCH_LIMIT,
        });

        // Cancel if we've been pre-empted
        if (preempted()) {
          if (collectedMessages === collected) collectedMessages = undefined;
          return;
        }

        // Check if we're at the start of the conversation
        // NB. this may be counter-intuitive because we are in history but,
        //     this could be a very rare edge case for large moderation actions
        if (messages.length < FETCH_LIMIT) {
          setStart(true);
        } else {
          setStart(false);
        }

        // Indicate we are at the end now
        setAtEndFor(props.channel.id);

        // Merge list with any new ones that have come in
        const knownIds = new Set(collected.map((x) => x.id));
        setMessagesSafely([
          collected,
          messages.filter((x) => !knownIds.has(x.id)),
        ]);

        // Stop collecting messages
        if (collectedMessages === collected) collectedMessages = undefined;

        trimMessages();

        // Animate scroll to bottom
        setTimeout(() => {
          const el = findScrollContainer(listRef());
          // The list is reversed, so 0 is the bottom and the top is negative
          el?.scrollTo({ top: -el.scrollHeight, behavior: "instant" });

          setTimeout(() => {
            el?.scrollTo({ top: 0, behavior: "smooth" });

            // Mark as fetching has ended
            setFetching();
          });
        });
      } catch {
        if (preempted()) return;

        // Keep track of any failures (and allow retry / other actions)
        setFailure(true);
        setFetching();
      }
    }
  }

  /**
   * Jump to a given message
   * @param messageId Message Id
   */
  async function caseJumpToMessage(messageId: string) {
    if (!canReadHistory()) return;

    /**
     * Scroll to the nearest message (to the id) in history
     */
    const scrollToNearestMessage = () => {
      const entries = messagesWithTail();

      // ULIDs sort by time, so take the first message at or after the id
      let index = entries.findIndex(
        (entry) =>
          entry.t === 0 && entry.message.id.localeCompare(messageId) >= 0,
      );

      // Everything is older than the id, so fall back to the newest message
      if (index === -1) {
        index = entries.findLastIndex((entry) => entry.t === 0);
      }

      if (index === -1) return;

      const target = listRef()!.children[index + (atStart() ? 1 : 0)];
      const el = findScrollContainer(listRef());
      if (!target || !el) return;

      const offset =
        target.getBoundingClientRect().top -
        el.getBoundingClientRect().top +
        el.scrollTop;

      el.scrollTo({
        top: offset - el.clientHeight / 2 + target.clientHeight / 2,
        behavior: "smooth",
      });
    };

    if (messages().find((message) => message.id === messageId)) {
      scrollToNearestMessage();
      return;
    }

    // Pre-empty any fetches
    preempt();
    setFetching("jump_msg");

    // Handle incoming pre-emptions
    const preempted = newPreempted();

    try {
      // Fetch messages for channel
      const { messages } = await props.channel.fetchMessagesWithUsers({
        limit: FETCH_LIMIT,
        nearby: messageId,
      });

      // Cancel if we've been pre-empted
      if (preempted()) return;

      // Assume we are somewhere in history
      // NB. we could be clever here, but best not to be
      setStart(false);
      setAtEndFor("");

      // Replace the messages
      setMessagesSafely([messages]);

      trimMessages();

      setTimeout(() => {
        // Scroll to the message
        scrollToNearestMessage();

        // Mark as fetching has ended
        setTimeout(() => {
          setFetching();
        }, 300 /* probably long enough for scroll to finish */);
      });
    } catch {
      if (preempted()) return;

      // Keep track of any failures (and allow retry / other actions)
      setFailure(true);
      setFetching();
    }
  }

  // Setup references if they exists
  onMount(() => {
    props.jumpToBottomRef?.(jumpToBottom);
  });

  /**
   * Fetch messages on channel mount
   */
  createEffect(
    on(
      () => props.channel,
      (channel) => {
        caseInitialLoad(props.highlightedMessageId());

        // move state into cache when navigating away
        onCleanup(() => {
          const wasInitial = fetching() === "initial";
          preempt();

          if (!wasInitial && channel.havePermission("ReadMessageHistory")) {
            trimMessages(channel.id);
            cache!.manage(channel, {
              messages: messages(),
              atStart: atStart(),
              atEnd: atEndFor() === channel.id, // Deliberately not isAtEnd as we want the cleanup channel, not the props channel
              scrollTop: findScrollContainer(listRef())?.scrollTop,
            });
          }
        });
      },
    ),
  );

  /**
   * Jump to highlighted message
   */
  createEffect(
    on(
      () => props.highlightedMessageId(),
      (messageId) => {
        // Jump only if messages are loaded
        if (messageId && messages()) {
          caseJumpToMessage(messageId);
        }
      },
    ),
  );

  /**
   * Protect the highlighted message from trimming while it is highlighted
   */
  createEffect(
    on(
      () => props.highlightedMessageId(),
      (messageId) => {
        if (!messageId) return;
        const controller = client().messageController;
        controller.protect(messageId);
        onCleanup(() => controller.unprotect(messageId));
      },
    ),
  );

  /**
   * Protect the message being edited from trimming while it is edited
   */
  createEffect(
    on(
      () => state.draft.editingMessageId,
      (editingId) => {
        if (typeof editingId !== "string") return;
        const controller = client().messageController;
        controller.protect(editingId);
        onCleanup(() => controller.unprotect(editingId));
      },
    ),
  );

  /*
   * Recover when permissions change
   */
  createEffect(
    on(
      canReadHistory,
      (allowed) => {
        if (allowed) caseInitialLoad(props.highlightedMessageId());
        else preempt();
      },
      { defer: true },
    ),
  );

  /**
   * Handle incoming messages
   * @param message Message object
   */
  function onMessage(message: MessageInterface) {
    if (message.channelId === props.channel.id) {
      if (collectedMessages) {
        collectedMessages.push(message);
        return;
      }
      if (isAtEnd()) {
        if (fetching() === "upwards") {
          // Keep the oldest rows until the pending upward fetch commits
          setMessagesRaw([message, ...messages()]);
        } else {
          setMessages([message, ...messages()]);
        }
        trimMessages();
      }
    }
  }

  /**
   * Handle deleted messages
   */
  function onMessageDelete(message: { id: string; channelId: string }) {
    if (
      message.channelId === props.channel.id &&
      messages().find((msg) => msg.id === message.id)
    ) {
      setMessages((messages) =>
        messages.filter((msg) => msg.id !== message.id),
      );
    }
  }
  /**
   * Handle bulk-deleted messages
   */
  function onMessageDeleteBulk(
    deleted_messages: { id: string; channelId: string }[],
    channel?: { id: string },
  ) {
    if (channel?.id === props.channel.id) {
      setMessages((messages) =>
        messages.filter(
          (msg) => !deleted_messages.find((m) => m.id === msg.id),
        ),
      );
    }
  }

  // Add listener for messages
  let c: ReturnType<typeof client> | undefined;
  onMount(() => {
    c = client();
    c.addListener("messageCreate", onMessage);
    c.addListener("messageDelete", onMessageDelete);
    c.addListener("messageDeleteBulk", onMessageDeleteBulk);
  });

  onCleanup(() => {
    if (!c) return;
    c.removeListener("messageCreate", onMessage);
    c.removeListener("messageDeleteBulk", onMessageDeleteBulk);
    c.removeListener("messageDelete", onMessageDelete);
  });

  // Ensure that we reload when lifecycle state changes
  createEffect(
    on(
      () => lifecycle.lifecycle.state(),
      (state) => {
        if (
          state === State.Connected &&
          isAtEnd() &&
          canReadHistory() &&
          !props.highlightedMessageId()
        ) {
          caseInitialLoad();
        }
      },
      { defer: true },
    ),
  );

  // We need to cache created objects to prevent needless re-rendering
  const objectCache = new Map();

  // Determine which messages have a tail and add message dividers
  const messagesWithTail = createMemo<ListEntry[]>(() => {
    const messagesWithTail: ListEntry[] = [];
    const lastReadId = props.lastReadId() ?? "0";

    let blockedMessages = 0;
    let insertedUnreadDivider = false;

    /**
     * Create blocked message divider
     */
    const createBlockedMessageCount = () => {
      if (blockedMessages) {
        messagesWithTail.push({
          t: 2,
          count: blockedMessages,
        });

        blockedMessages = 0;
      }
    };

    const arr = messages();
    arr.forEach((message, index) => {
      const next = arr[index + 1];
      let tail = true;

      // If there is a next message, compare it to the current message
      let date = null;
      if (next) {
        // Compare dates between messages
        const adate = message.createdAt,
          bdate = next.createdAt,
          atime = +adate,
          btime = +bdate;

        if (
          adate.getFullYear() !== bdate.getFullYear() ||
          adate.getMonth() !== bdate.getMonth() ||
          adate.getDate() !== bdate.getDate()
        ) {
          date = adate;
        }

        // Compare time and properties of messages
        if (
          // split up different authors
          message.authorId !== next.authorId ||
          // split up chains which are too far apart
          Math.abs(btime - atime) >= 420000 ||
          // treat masquerade as a change in author
          !isEqual(message.masquerade, next.masquerade) ||
          // ensure all system messages render independently
          message.systemMessage ||
          next.systemMessage ||
          // replies present on current message
          message.replyIds?.length ||
          // this message is the oldest unread one: the unread divider is
          // rendered between it and the (read) message above, so it must
          // not tail-attach to it
          (next.id.localeCompare(lastReadId) <= 0 &&
            message.id.localeCompare(lastReadId) > 0 &&
            !insertedUnreadDivider)
        ) {
          tail = false;
        }
      } else {
        tail = false;
      }

      // Try to add the unread divider
      if (!insertedUnreadDivider && message.id.localeCompare(lastReadId) <= 0) {
        insertedUnreadDivider = true;

        messagesWithTail.push(
          objectCache.get(true) ?? {
            t: 1,
            unread: true,
          },
        );
      }

      if (message.author?.relationship === "Blocked") {
        blockedMessages++;
      } else {
        // Push any blocked messages if they haven't been yet
        createBlockedMessageCount();

        // Add message to list, retrieve if it exists in the cache
        messagesWithTail.push(
          objectCache.get(`${message.id}:${tail}`) ?? {
            t: 0,
            message,
            tail,
          },
        );
      }

      // Add date to list, retrieve if it exists in the cache
      if (date) {
        const dateKey = dayjs(date).format("LL");
        messagesWithTail.push(
          objectCache.get(dateKey) ?? {
            t: 1,
            date: dateKey,
          },
        );
      }
    });

    // Push remainder of blocked messages
    createBlockedMessageCount();

    // Strip unread divider if it is the first item
    // (hence would show alone at the bottom of messages)
    if (messagesWithTail[0]?.t === 1) {
      messagesWithTail.shift();
    }

    // Flush cache
    objectCache.clear();

    // Populate cache with current objects
    for (const object of messagesWithTail) {
      if (object.t === 0) {
        objectCache.set(`${object.message.id}:${object.tail}`, object);
      } else if (object.t === 1) {
        objectCache.set(object.unread ?? object.date, object);
      }
    }

    return messagesWithTail.reverse();
  });

  /**
   * Jump to the bottom of the chat
   */
  function jumpToBottom() {
    caseJumpToBottom();

    if (props.highlightedMessageId()) {
      props.clearHighlightedMessage();
    }
  }

  /**
   * Select last message for editing if signal is true
   */
  createEffect(
    on(
      () => state.draft.editingMessageId,
      (shouldSetEditingMessageId) => {
        if (shouldSetEditingMessageId === true) {
          const chosenMessage = messages().find(
            (message) => message.author?.self,
          );
          state.draft.setEditingMessage(chosenMessage);
          if (chosenMessage) {
            // Wait until the next render pass to allow the edit message ui to
            // fill the messages screen. This prevents the message box from
            // jumping up the height of the edit message ui.
            setTimeout(() => caseJumpToMessage(chosenMessage?.id), 1);
          }
        }
      },
    ),
  );

  /**
   * Check whether to trail the currently pending messages
   * @returns Whether to trail pending message
   */
  function pendingMessageIsTrailing() {
    const messages = messagesWithTail();
    const lastMessage = messages[messages.length - 1];

    return lastMessage &&
      lastMessage.t === 0 &&
      // check if last message is authored by us
      lastMessage.message.author?.self &&
      // split up chains that are too far apart
      Math.abs(+new Date() - +lastMessage.message.createdAt) < 420000
      ? true
      : false;
  }

  /**
   * Message ids
   * @returns List of message ids
   */
  function sentMessageIdempotency() {
    return messages().map((msg) => msg.nonce!);
  }

  return (
    <>
      <ListView2
        fetchTop={caseFetchUpwards}
        fetchBottom={caseFetchDownwards}
        atStart={atStart}
        atEnd={isAtEnd}
        permitFetching={() =>
          canReadHistory() && typeof fetching() !== "string" && renderSettled()
        }
      >
        <Deferred>
          <div ref={setListRef}>
            <Show when={atStart()}>
              <ConversationStart channel={props.channel} />
            </Show>
            {/* TODO: else show (loading icon) OR (load more) */}
            <For each={messagesWithTail()}>
              {(entry) => (
                <Entry
                  {...entry}
                  highlightedMessageId={props.highlightedMessageId}
                  editingMessageId={
                    typeof state.draft.editingMessageId === "string"
                      ? state.draft.editingMessageId
                      : undefined
                  }
                />
              )}
            </For>
            {/* TODO: show (loading icon) OR (load more) */}
            <Show when={isAtEnd()}>
              {props.pendingMessages?.({
                tail: pendingMessageIsTrailing(),
                ids: sentMessageIdempotency(),
              })}
              <Padding />
            </Show>
          </div>
        </Deferred>
      </ListView2>
      <AnchorToEnd>
        <div>
          <Show when={!isAtEnd()}>
            <JumpToBottom onClick={jumpToBottom} />
          </Show>
          <CompositionInfo
            channel={props.channel}
            scrollRef={
              listRef()?.parentElement?.parentElement?.parentElement
                ?.parentElement
            }
          />
        </div>
      </AnchorToEnd>
    </>
  );
}

/**
 * Anchor to the end of the messages list
 */
const AnchorToEnd = styled("div", {
  base: {
    zIndex: 30,
    position: "relative",

    "& > div": {
      width: "100%",
      position: "absolute",
      bottom: 0,
    },
  },
});

/**
 * Container padding
 */
const Padding = styled("div", {
  base: {
    height: "26px",
  },
});

/**
 * List entries
 */
type ListEntry =
  | {
      // Message
      t: 0;
      message: MessageInterface;
      tail: boolean;
      highlight: boolean;
    }
  | {
      // Message Divider
      t: 1;
      date?: string;
      unread?: boolean;
    }
  | {
      // Blocked messages
      t: 2;
      count: number;
    };

/**
 * Render individual list entry
 */
function Entry(
  props: ListEntry &
    Pick<Props, "highlightedMessageId"> & { editingMessageId?: string },
) {
  const [local, other] = splitProps(props, [
    "t",
    "highlightedMessageId",
    "editingMessageId",
  ]);

  return (
    <Switch>
      <Match when={local.t === 0}>
        <Message
          {...(other as ListEntry & { t: 0 })}
          highlight={
            (other as ListEntry & { t: 0 }).message.id ===
            local.highlightedMessageId()
          }
          editing={
            (other as ListEntry & { t: 0 }).message.id ===
            local.editingMessageId
          }
        />
      </Match>
      <Match when={local.t === 1}>
        <MessageDivider {...(other as ListEntry & { t: 1 })} />
      </Match>
      <Match when={local.t === 2}>
        <BlockedMessage count={(other as ListEntry & { t: 2 }).count} />
      </Match>
    </Switch>
  );
}
