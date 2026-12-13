import {
  Match,
  Show,
  Switch,
  createEffect,
  createMemo,
  createSignal,
  on,
  onMount,
  useContext,
} from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { VirtualContainer } from "@minht11/solid-virtual-container";
import { createResizeObserver } from "@solid-primitives/resize-observer";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import type { Channel, Emoji, Server } from "@stoat/lib";

import { EmojiContextMenu } from "@revolt/app/menus/EmojiContextMenu";
import { useClient } from "@revolt/client";
import { debounce, useDevice } from "@revolt/common";
import {
  UNICODE_EMOJI_PACK_PUA,
  UnicodeEmoji,
  isRegionalIndicator,
} from "@revolt/markdown/emoji/UnicodeEmoji";
import { UNICODE_ZWNJ } from "@revolt/markdown/emoji/util";
import { useState } from "@revolt/state";
import { Avatar, Ripple, TextField } from "@revolt/ui/components/design";
import { Row } from "@revolt/ui/components/layout";
import { Symbol } from "@revolt/ui/components/utils";
import {
  EMOJI_LIST,
  EMOJI_SET,
  getEmojiByShorthand,
  isCustomEmoji,
} from "@revolt/ui/emojis";

import {
  CompositionMediaPickerContext,
  compositionContent,
} from "./CompositionMediaPicker";

type Item =
  | {
      /**
       * Server header
       */
      t: 0;
      server: Server;
    }
  | {
      /**
       * Spacing element
       */
      t: 1;
    }
  | {
      /**
       * Custom emoji
       */
      t: 2;
      emoji: Emoji;
      favourited: boolean;
    }
  | {
      /**
       * Title header
       */
      t: 3;
      title: string;
      id: string;
      symbol?: string;
      fill?: boolean;
    }
  | {
      /**
       * Unicode emoji
       */
      t: 4;
      name: string;
      text: string;
      favourited: boolean;
    };

const [hoveredItem, setHoveredItem] = createSignal<Item | null>(null);

/**
 * Emoji picker
 */
export function EmojiPicker(props: { channel?: Channel }) {
  const client = useClient();
  const { favourites, ordering, settings } = useState();
  const { isMobile } = useDevice();
  const { t } = useLingui();

  const [filter, setFilter] = createSignal("");
  const [colCount, setColCount] = createSignal(0);

  let serverScrollTargetElement!: HTMLDivElement;
  let emojiScrollTargetElement!: HTMLDivElement;

  onMount(() =>
    createResizeObserver(emojiScrollTargetElement, ({ width }) =>
      setColCount(Math.floor(width / 40)),
    ),
  );

  // Fetch all favorite emojis on change
  createEffect(
    on(
      () => favourites.emojis(),
      (ids) => {
        for (const id of ids) {
          if (isCustomEmoji(id))
            client()
              .emojis.fetch(id)
              .catch(() => {});
        }
      },
    ),
  );

  // emoji from other servers need permission
  const servers = createMemo(() => {
    if (
      props.channel?.server &&
      !props.channel.havePermission("UseExternalEmojis")
    ) {
      return [props.channel.server];
    }

    const ordered = ordering.orderedServers(client());
    if (props.channel?.server) {
      return [
        props.channel.server,
        ...ordered.filter((server) => server.id !== props.channel!.server?.id),
      ];
    }
    return ordered;
  });

  const favouriteEmojis = () =>
    favourites.emojis().filter((id) => {
      if (isCustomEmoji(id)) {
        const emoji = client().emojis.get(id);
        if (!emoji) {
          // If the emoji doesn't exist anymore just ignore it, it'll go away eventually.
          return false;
        }
      }
      return true;
    });

  // faster lookups for items below (expensive operation)
  const favSet = createMemo(() => new Set(favouriteEmojis()));

  const topEmoji = () =>
    favourites.topEmoji(colCount() * 3).filter((id) => {
      if (isCustomEmoji(id)) {
        const emoji = client().emojis.get(id);
        if (!emoji) {
          // If the emoji doesn't exist anymore just ignore it, it'll go away eventually.
          return false;
        }
      }
      return true;
    });

  const items = createMemo(() => {
    const cols = colCount();
    if (!cols) return [];

    const filterText = filter().toLowerCase();

    const favEmojis = favSet();

    if (filterText) {
      return [
        ...servers().flatMap((server) =>
          server.emojis
            .filter((emoji) => emoji.name.toLowerCase().includes(filterText))
            .map((emoji) => ({
              t: 2,
              emoji,
              favourited: favEmojis.has(emoji.id),
            })),
        ),
        ...EMOJI_SET.filter(
          (ed) =>
            ed.shorthands.filter((sh) => sh.toLowerCase().includes(filterText))
              .length > 0,
        ).map((ed) => ({
          t: 4,
          name: ed.shorthands[0],
          text: ed.emoji,
          favourited: favEmojis.has(ed.shorthands[0]),
        })),
      ] as Item[];
    }

    const items: Item[] = [];

    if (favEmojis.size > 0) {
      items.push({
        t: 3,
        title: t`Favourites`,
        id: "favourites",
        symbol: "star",
        fill: true,
      });

      while (items.length % cols) {
        items.push({ t: 1 });
      }

      for (const id of favEmojis) {
        if (isCustomEmoji(id)) {
          const emoji = client().emojis.get(id);
          items.push({
            t: 2,
            emoji: emoji!,
            favourited: true,
          });
        } else {
          const emoji = getEmojiByShorthand(id);
          // Stale emoji shorthand detection
          if (!emoji) continue;
          items.push({
            t: 4,
            name: emoji.shorthands[0],
            text: emoji.emoji,
            favourited: true,
          });
        }
      }

      while (items.length % cols) {
        items.push({ t: 1 });
      }
    }

    const top = topEmoji();

    if (top.length > 0) {
      items.push({
        t: 3,
        title: t`Frequently Used`,
        id: "top",
        symbol: "history",
      });

      while (items.length % cols) {
        items.push({ t: 1 });
      }

      for (const id of top) {
        if (isCustomEmoji(id)) {
          const emoji = client().emojis.get(id);
          items.push({
            t: 2,
            emoji: emoji!,
            favourited: favEmojis.has(id),
          });
        } else {
          const emoji = getEmojiByShorthand(id)!;
          items.push({
            t: 4,
            name: emoji.shorthands[0],
            text: emoji.emoji,
            favourited: favEmojis.has(emoji.shorthands[0]),
          });
        }
      }

      while (items.length % cols) {
        items.push({ t: 1 });
      }
    }

    for (const server of servers()) {
      const emojis = server.emojis;

      if (emojis.length === 0) continue;

      items.push({
        t: 0,
        server,
      });

      while (items.length % cols) {
        items.push({ t: 1 });
      }

      for (const emoji of emojis) {
        items.push({
          t: 2,
          emoji,
          favourited: favEmojis.has(emoji.id),
        });
      }

      while (items.length % cols) {
        items.push({ t: 1 });
      }
    }

    items.push({
      t: 3,
      title: t`Default`,
      id: "default",
    });

    while (items.length % cols) {
      items.push({ t: 1 });
    }

    for (const emoji of EMOJI_LIST) {
      items.push({
        t: 4,
        name: emoji.shorthands[0],
        text: emoji.emoji,
        favourited: favEmojis.has(emoji.shorthands[0]),
      });
    }

    return items;
  });

  createEffect(() => {
    if (hoveredItem() !== null) return;
    const first = items().find((item) => item.t === 2 || item.t === 4) ?? null;
    setHoveredItem(first);
  });

  return (
    <Stack data-component="emoji-picker" data-part="root">
      <TextField
        data-component="emoji-picker"
        data-part="search"
        autoFocus={!isMobile}
        variant="outlined"
        placeholder={t`Search for emojis...`}
        value={filter()}
        onInput={(e) => setFilter(e.currentTarget.value)}
        class={searchBar}
      />
      <Row gap={"none"} class={compositionContent()}>
        <div
          ref={serverScrollTargetElement}
          use:invisibleScrollable={{
            class: scrollContainer({ component: "serverRail" }),
          }}
        >
          <VirtualContainer
            items={[
              ...(favouriteEmojis().length > 0
                ? [
                    {
                      type: "section",
                      id: "favourites",
                      symbol: "star",
                      fill: true,
                    } as SidebarSection,
                  ]
                : []),
              ...(topEmoji().length > 0
                ? [
                    {
                      type: "section",
                      id: "top",
                      symbol: "history",
                      fill: false,
                    } as SidebarSection,
                  ]
                : []),
              ...servers().filter((s) => s.emojis.length > 0),
              // TODO: Set up emoji groupings and put them in the scroller like other platforms do
              {
                type: "section",
                id: "default",
                symbol: "mood",
                fill: true,
              } as SidebarSection,
            ]}
            scrollTarget={serverScrollTargetElement}
            itemSize={{ height: 40 }}
          >
            {(props) => (
              <ServerItem
                style={props.style}
                tabIndex={props.tabIndex}
                item={props.item}
                onClick={() => {
                  setFilter("");
                  const asSection = props.item as SidebarSection;
                  const isSection = asSection.type === "section";
                  const asServer = props.item as Server;

                  const idx = items().findIndex((item) => {
                    if (isSection) {
                      return item.t === 3 && item.id === asSection.id;
                    }
                    return item.t === 0 && item.server.id === asServer.id;
                  });
                  if (idx !== -1 && emojiScrollTargetElement) {
                    emojiScrollTargetElement.scrollTop =
                      Math.floor(idx / colCount()) * 40;
                  }
                }}
              />
            )}
          </VirtualContainer>
        </div>

        <EmojiListColumn data-component="emoji-picker" data-part="list">
          <div
            ref={emojiScrollTargetElement}
            use:invisibleScrollable={{
              class: scrollContainer({ component: "emoji" }),
            }}
          >
            <VirtualContainer
              items={items()}
              scrollTarget={emojiScrollTargetElement}
              itemSize={{ height: 40, width: 40 }}
              crossAxisCount={colCount}
            >
              {EmojiItem}
            </VirtualContainer>
          </div>

          <EmojiPreviewBar data-component="emoji-picker" data-part="preview">
            <Show when={hoveredItem()}>
              {(item) => (
                <>
                  <Row align gap="sm" class={previewText}>
                    <PreviewEmoji>
                      <Switch>
                        <Match when={item().t === 2}>
                          <img src={(item() as Item & { t: 2 }).emoji.url} />
                        </Match>
                        <Match when={item().t === 4}>
                          <UnicodeEmoji
                            emoji={(item() as Item & { t: 4 }).text}
                            pack={settings.getValue("appearance:unicode_emoji")}
                          />
                        </Match>
                      </Switch>
                    </PreviewEmoji>
                    <div>
                      <PreviewName>
                        <Switch>
                          <Match when={item().t === 2}>
                            <Row align gap="sm">
                              <Show
                                when={(item() as Item & { t: 2 }).favourited}
                              >
                                <Symbol fill={true}>star</Symbol>
                              </Show>
                              <span>
                                :{(item() as Item & { t: 2 }).emoji.name}:
                              </span>
                            </Row>
                          </Match>
                          <Match when={item().t === 4}>
                            <Row align gap="sm">
                              <Show
                                when={(item() as Item & { t: 4 }).favourited}
                              >
                                <Symbol fill={true}>star</Symbol>
                              </Show>
                              <span>:{(item() as Item & { t: 4 }).name}:</span>
                            </Row>
                          </Match>
                        </Switch>
                      </PreviewName>
                      <Show when={item().t === 2}>
                        <PreviewFrom>
                          <Trans>from </Trans>
                          <strong>
                            {(() => {
                              const parent = (item() as Item & { t: 2 }).emoji
                                .parent;
                              return parent.type === "Server"
                                ? (client().servers.get(parent.id)?.name ??
                                    t`Unknown Server`)
                                : t`Unknown Server`;
                            })()}
                          </strong>
                        </PreviewFrom>
                      </Show>
                    </div>
                  </Row>

                  {/* Extracted Server Avatar logic */}
                  <Show
                    when={
                      item().t === 2 &&
                      (item() as Item & { t: 2 }).emoji.parent.type === "Server"
                    }
                  >
                    {(() => {
                      const parent = (item() as Item & { t: 2 }).emoji.parent;

                      const server =
                        parent.type === "Server"
                          ? client().servers.get(parent.id)
                          : null;

                      return (
                        <Avatar
                          size={24}
                          src={server?.animatedIconURL}
                          fallback={server?.name ?? ""}
                        />
                      );
                    })()}
                  </Show>
                </>
              )}
            </Show>
          </EmojiPreviewBar>
        </EmojiListColumn>
      </Row>
    </Stack>
  );
}

const Stack = styled("div", {
  base: {
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-md)",
  },
});

const searchBar = css({
  paddingInline: "var(--gap-md)",
});

const scrollContainer = cva({
  base: {},
  variants: {
    component: {
      serverRail: {
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        width: "40px",
        gap: "var(--gap-sm)",
      },
      emoji: {
        flexGrow: 1,
      },
    },
  },
});

type SidebarSection = {
  type: "section";
  id: string;
  symbol: string;
  fill: boolean;
};

const ServerItem = (props: {
  style: unknown;
  tabIndex: number;
  item: Server | SidebarSection;
  onClick: (e: MouseEvent) => void;
}) => {
  const asSection = () => props.item as SidebarSection;
  const asServer = () => props.item as Server;
  const isSection = () => asSection().type === "section";

  return (
    <ServerOption
      data-component="emoji-picker"
      data-part="server"
      style={props.style as never}
      tabIndex={props.tabIndex}
      role="listitem"
      onClick={(e) => {
        e.stopPropagation();
        props.onClick(e);
      }}
    >
      <Show
        when={isSection()}
        fallback={
          <Avatar
            size={32}
            src={asServer().animatedIconURL}
            fallback={asServer().name}
          />
        }
      >
        <Symbol fill={asSection().fill} size={32}>
          {asSection().symbol}
        </Symbol>
      </Show>
    </ServerOption>
  );
};

const ServerOption = styled("div", {
  base: {
    width: "100%",
    cursor: "pointer",
    display: "flex",
    justifyContent: "center",
  },
});

const EmojiPreviewBar = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "var(--gap-xs) var(--gap-md)",
    minHeight: "36px",
    flexShrink: 0,
    gap: "var(--gap-sm)",
  },
});

const EmojiListColumn = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    flex: 1,
    minWidth: 0,
    minHeight: 0,
  },
});

const PreviewEmoji = styled("div", {
  base: {
    width: "24px",
    height: "24px",
    flexShrink: 0,
    "--emoji-size": "24px",

    "& img": {
      width: "100%",
      height: "100%",
      objectFit: "contain",
    },
  },
});

const PreviewName = styled("span", {
  base: {
    display: "block",
    fontSize: "0.875rem",
    fontWeight: 600,
    color: "var(--colour-foreground)",
    lineHeight: 1.2,
  },
});

const PreviewFrom = styled("span", {
  base: {
    display: "block",
    fontSize: "0.75rem",
    color: "var(--colour-foreground-muted)",
    marginTop: "1px",

    "& strong": {
      color: "var(--colour-foreground-secondary)",
      fontWeight: 500,
    },
  },
});

/**
 * Selector hooks for a row in the emoji list, by item type
 * @param item List item
 * @returns Data attributes (none for spacers)
 */
function optionHooks(item: Item) {
  switch (item.t) {
    case 0:
    case 3:
      return { "data-component": "emoji-picker", "data-part": "category" };
    case 2:
      return {
        "data-component": "emoji-picker",
        "data-part": "emoji",
        "data-kind": "custom",
        "data-favourited": item.favourited || undefined,
      };
    case 4:
      return {
        "data-component": "emoji-picker",
        "data-part": "emoji",
        "data-kind": "unicode",
        "data-favourited": item.favourited || undefined,
      };
    default:
      return {};
  }
}

const EmojiItem = (props: { style: unknown; tabIndex: number; item: Item }) => {
  const { settings, favourites } = useState();
  const { onTextReplacement } = useContext(CompositionMediaPickerContext);

  // Debounce usage tracking to prevent spamclicks from counting as use
  const debouncedRecordUse = debounce(
    (id: string) => favourites.recordUse(id),
    1000,
  );

  return (
    <EmojiOption
      {...optionHooks(props.item)}
      style={props.style as never}
      type={props.item.t}
      tabIndex={props.tabIndex}
      role="listitem"
      onClick={(e) => {
        if (props.item.t === 2) {
          // Toggle favourability if alt is held down.
          if (e.altKey) {
            favourites.toggleEmoji(props.item.emoji.id);
            return;
          }
          onTextReplacement(`:${props.item.emoji.id}:`);
          debouncedRecordUse(props.item.emoji.id);
        }

        if (props.item.t === 4) {
          // Toggle favourability if alt is held down.
          if (e.altKey) {
            favourites.toggleEmoji(props.item.name);
            return;
          }
          onTextReplacement(
            `${UNICODE_EMOJI_PACK_PUA[settings.getValue("appearance:unicode_emoji")!] ?? ""}${isRegionalIndicator(props.item.text) ? UNICODE_ZWNJ + props.item.text : props.item.text}`,
          );
          debouncedRecordUse(props.item.name);
        }
      }}
      onMouseEnter={() => {
        if (props.item.t === 2 || props.item.t === 4)
          setHoveredItem(props.item);
      }}
    >
      <Switch>
        <Match when={props.item.t === 0}>
          <ServerHeader server={(props.item as Item & { t: 0 }).server} />
        </Match>
        <Match when={props.item.t === 2}>
          <Ripple />
          <Show keyed when={(props.item as Item & { t: 2 }).emoji}>
            {(emoji) => (
              <img
                use:floating={{
                  contextMenu: () => <EmojiContextMenu id={emoji.id} />,
                }}
                src={emoji.url}
              />
            )}
          </Show>
        </Match>
        <Match when={props.item.t === 3}>
          <Row align>
            <Show when={(props.item as Item & { t: 3 }).symbol}>
              <Symbol fill={(props.item as Item & { t: 3 }).fill}>
                {(props.item as Item & { t: 3 }).symbol}
              </Symbol>
            </Show>
            <span>{(props.item as Item & { t: 3 }).title}</span>
          </Row>
        </Match>
        <Match when={props.item.t === 4}>
          <Ripple />
          <Show keyed when={(props.item as Item & { t: 4 }).text}>
            <span
              use:floating={{
                contextMenu: () => (
                  <EmojiContextMenu id={(props.item as Item & { t: 4 }).name} />
                ),
              }}
            >
              <UnicodeEmoji
                emoji={(props.item as Item & { t: 4 }).text}
                pack={settings.getValue("appearance:unicode_emoji")}
              />
            </span>
          </Show>
        </Match>
      </Switch>
    </EmojiOption>
  );
};

const EmojiOption = styled("div", {
  base: {},
  variants: {
    type: {
      0: {},
      1: {},
      2: {},
      3: {},
      4: {},
    },
  },
  compoundVariants: [
    {
      type: [0, 3],
      css: {
        position: "absolute",
        left: 0,
        // Left as is: overrides the inline width VirtualContainer writes on
        // each row, so headers span the whole list
        width: "100% !important",
        display: "flex",
        alignItems: "center",
        paddingInline: "var(--gap-md)",
        zIndex: 1,
      },
    },
    {
      type: [2, 4],
      css: {
        width: "100%",
        cursor: "pointer",
        position: "relative",
        padding: "var(--gap-sm)",
        borderRadius: "var(--borderRadius-sm)",

        "--emoji-size": "100%",
        "& img": {
          width: "100%",
          height: "100%",
          objectFit: "contain",
        },
      },
    },
  ],
});

function ServerHeader(props: { server: Server }) {
  return (
    <Row align>
      <Avatar
        size={24}
        src={props.server.animatedIconURL}
        fallback={props.server.name}
      />
      <span>{props.server.name}</span>
    </Row>
  );
}

/**
 * Preview name and source, filling the preview bar
 */
const previewText = css({
  flex: 1,
  minWidth: 0,
});
