import {
  For,
  Index,
  Match,
  Setter,
  Show,
  Suspense,
  Switch,
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
  useContext,
} from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { createViewportObserver } from "@solid-primitives/intersection-observer";
import { ImageEmbed, VideoEmbed, WebsiteEmbed } from "@stoat/lib";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/solid-query";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { debounce, useDevice } from "@revolt/common";
import {
  GifboxApi,
  GifboxCategory,
  GifboxCategoryList,
  GifboxPage,
  gifboxIdFromUrl,
  gifboxPosterUrl,
  gifboxPreviewMedia,
} from "@revolt/common/lib/gifbox";
import { useInstance } from "@revolt/instance";
import { useState } from "@revolt/state";
import {
  Button,
  CircularProgress,
  IconButton,
  Text,
  TextField,
  typography,
} from "@revolt/ui/components/design";
import { Gif, releaseVideo } from "@revolt/ui/components/utils/GifEmbed";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { CompositionMediaPickerContext } from "./CompositionMediaPicker";

/**
 * Section ID used to persist permanent dismissal of the Gifbox explainer
 */
const GIFBOX_EXPLAINER_DISMISS_KEY = "gifbox-explainer-dismissed";

/**
 * Link to more information about Gifbox
 */
const GIFBOX_LEARN_MORE_URL = "https://stoat.gg/meet-gifbox";

/**
 * Link to upload GIFs to Gifbox
 */
const GIFBOX_UPLOAD_URL = "https://gifbox.me/upload";

/**
 * Filter value used to show featured GIFs instead of searching
 */
const FEATURED_FILTER = "trending";

/**
 * Number of GIFs to request per page
 */
const PAGE_SIZE = 30;

/**
 * Tallest a tile may be relative to its width, very tall GIFs get cropped so
 * they don't take over a masonry column
 */
const MAX_TILE_HEIGHT_RATIO = 2;

/**
 * Number of columns in the GIF masonry
 */
const MASONRY_COLUMNS = 2;

/**
 * Space under each tile (4px --gap-sm) as a fraction of a column's width
 * (~190px in the 400px picker), so columns of many short GIFs aren't
 * underestimated
 */
const TILE_GAP_RATIO = 0.02;

/**
 * GIF shown in the picker grid
 */
type PickerGif = {
  /**
   * URL sent as the message
   */
  url: string;
  /**
   * Gifbox GIF ID, used to report shares
   */
  id?: string;
  title?: string;
  /**
   * Still frame shown while the preview loads
   */
  poster?: string;
  preview: {
    type: "video" | "image";
    url: string;
    /**
     * Dimensions, or 0 if unknown
     */
    width: number;
    height: number;
  };
  /**
   * Preview URL saved when favourited, playable on every device
   */
  favouritePreview?: string;
  /**
   * WebM preview saved with the favourite
   */
  favouriteWebm?: string;
};

/**
 * Preview media for a category tile
 */
type TilePreview = { type: "video" | "image"; url: string; poster?: string };

/**
 * Shared observer for everything inside one scroller
 */
type ScrollerObserver = ReturnType<typeof createViewportObserver>;

/**
 * Observe which elements are near the visible part of a scroller
 * @param root Scroll container, must already exist as the root is fixed on creation
 */
function createScrollerObserver(root: Element): ScrollerObserver {
  // load a bit ahead of time so scrolling doesn't show empty tiles
  return createViewportObserver({ root, rootMargin: "400px 0px" });
}

/**
 * Call a function whenever an element comes near the visible part of a scroller
 * @param observer Scroller observer
 * @param element Element to watch
 * @param listener Called with the latest intersection entry
 */
function observeElement(
  [add, { remove }]: ScrollerObserver,
  element: Element,
  listener: (entry: IntersectionObserverEntry) => void,
) {
  add(element, (entry) => void listener(entry));
  onCleanup(() => remove(element));
}

/**
 * Whether a tile should currently have its media loaded
 * @param observer Scroller observer
 * @returns ref callback, visibility and the height to hold while unloaded
 */
function useTileVisibility(observer: ScrollerObserver) {
  const [visible, setVisible] = createSignal(false);
  const [height, setHeight] = createSignal<number>();

  let element: HTMLElement | undefined;
  onMount(() =>
    observeElement(observer, element!, (entry) => {
      const lastHeight = entry.boundingClientRect.height;
      if (lastHeight) setHeight(lastHeight);
      setVisible(entry.isIntersecting);
    }),
  );

  return {
    ref: (el: HTMLElement) => (element = el),
    visible,
    height,
  };
}

/**
 * Gifbox client for this instance: the generic picker API when an API key is
 * configured, otherwise the Stoat picker API with the user's session
 */
function useGifboxApi() {
  const client = useClient();
  const instance = useInstance();

  return new GifboxApi(
    instance.gifboxUrl,
    instance.gifboxApiKey
      ? { apiKey: instance.gifboxApiKey }
      : { sessionToken: () => client()!.authenticationHeader[1] },
  );
}

export function GifPicker() {
  const { isMobile, canPlayVp9 } = useDevice();
  const { favourites } = useState();
  const { t } = useLingui();
  const [filter, setFilter] = createSignal("");
  const [debouncedFilter, setDebouncedFilter] = createSignal("");
  const [showFavourites, setShowFavourites] = createSignal(false);
  const queryClient = useQueryClient();

  const clearFilter = () => {
    setFilter("");
    setDebouncedFilter("");
    setShowFavourites(false);
  };
  const delayedSetFilter = debounce(setDebouncedFilter, 250);
  createEffect(() => {
    delayedSetFilter(filter());
  });

  const debouncedFilterLowercase = () => debouncedFilter().toLowerCase();

  // Clear the search queries on unmount
  onCleanup(() => {
    queryClient.removeQueries({ queryKey: ["gifboxGifs"] });
  });

  return (
    <Stack data-component="gif-picker" data-part="root">
      <GifboxExplainer />
      <SearchArea data-component="gif-picker" data-part="search">
        <Show when={filter() || showFavourites()}>
          <span
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              e.stopImmediatePropagation();
            }}
          >
            <IconButton
              variant="standard"
              aria-label="Back to categories"
              onPress={clearFilter}
            >
              <Symbol>arrow_back</Symbol>
            </IconButton>
          </span>
        </Show>
        <Show
          when={!showFavourites()}
          fallback={
            <Text class="title" size="medium">
              <Trans>Favourites</Trans>
            </Text>
          }
        >
          <TextField
            autoFocus={!isMobile}
            variant="outlined"
            placeholder={t`Search for GIFs...`}
            value={filter()}
            onInput={(e) => setFilter(e.currentTarget.value)}
          />
        </Show>
      </SearchArea>
      <Suspense fallback={<Loader />}>
        <Switch
          fallback={
            <Categories
              setFilter={setFilter}
              setShowFavourites={setShowFavourites}
            />
          }
        >
          <Match when={debouncedFilterLowercase()}>
            <GifSearch query={debouncedFilterLowercase()} />
          </Match>
          <Match when={showFavourites()}>
            <GifLayout
              data={favourites.gifs().map(
                (gif): PickerGif => ({
                  url: gif.url,
                  id: gifboxIdFromUrl(gif.url),
                  preview: {
                    type: gif.image ? "image" : "video",
                    url: (canPlayVp9 && gif.webm) || gif.preview,
                    width: 0,
                    height: 0,
                  },
                  favouritePreview: gif.preview,
                  favouriteWebm: gif.webm,
                }),
              )}
              showingFavourites={showFavourites()}
            />
          </Match>
        </Switch>
      </Suspense>
    </Stack>
  );
}

const Stack = styled("div", {
  base: {
    minHeight: 0,
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-md)",
  },
});

/**
 * One-time explainer letting people know GIFs are powered by Gifbox now.
 */
function GifboxExplainer() {
  const state = useState();

  // state can briefly be null while the picker is animating out and its reactive scope is being disposed, guard it!
  const dismissed = () =>
    state?.layout.getSectionState(GIFBOX_EXPLAINER_DISMISS_KEY, false) ?? false;

  return (
    <Show when={!dismissed()}>
      <Explainer
        data-component="gif-picker"
        data-part="explainer"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }}
      >
        <Text class="title" size="small">
          <Trans>GIFs are now powered by Gifbox</Trans>
        </Text>
        <ExplainerBody>
          <Trans>
            Gifbox is our own GIF service, so you can keep sharing GIFs right
            here on Stoat.
          </Trans>
        </ExplainerBody>
        <ExplainerActions>
          <Button
            variant="text"
            onPress={() =>
              window.open(
                GIFBOX_LEARN_MORE_URL,
                "_blank",
                "noopener,noreferrer",
              )
            }
          >
            <Trans>Learn more</Trans>
          </Button>
          <Button
            variant="filled"
            onPress={() =>
              state?.layout.setSectionState(GIFBOX_EXPLAINER_DISMISS_KEY, true)
            }
          >
            <Trans>Got it</Trans>
          </Button>
        </ExplainerActions>
      </Explainer>
    </Show>
  );
}

const Explainer = styled("div", {
  base: {
    flexShrink: 0,
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-sm)",

    marginInline: "var(--gap-md)",
    padding: "var(--gap-l)",

    borderRadius: "var(--borderRadius-md)",
    background:
      "var(--gif-picker-explainer-background, var(--md-sys-color-surface-container-high))",
    color: "var(--md-sys-color-on-surface)",
  },
});

const ExplainerBody = styled("span", {
  base: {
    ...typography.raw({ class: "body", size: "small" }),
    color: "var(--md-sys-color-on-surface-variant)",
  },
});

const ExplainerActions = styled("div", {
  base: {
    display: "flex",
    justifyContent: "end",
    gap: "var(--gap-sm)",
    marginTop: "var(--gap-xs)",
  },
});

const SearchArea = styled("div", {
  base: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-sm)",
    paddingInline: "var(--gap-md)",
    // Size of text field, put here to make favourites title take same height
    minHeight: "54px",

    "& > *:last-child": {
      flexGrow: 1,
    },
  },
});

/**
 * Scrollable region that fills the remaining height of the picker
 * Really wish we just had a Modifier.weight(1f) like on Android
 */
const Scroller = styled("div", {
  base: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: "auto",
    paddingInline: "var(--gap-md)",

    scrollbarWidth: "none",
    "&::-webkit-scrollbar": {
      display: "none",
    },
  },
});

function Loader() {
  return (
    <Centered>
      <CircularProgress />
    </Centered>
  );
}

const Centered = styled("div", {
  base: {
    ...typography.raw({ class: "label" }),
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "var(--gap-md)",
    padding: "var(--gap-x)",
    textAlign: "center",
    color: "var(--md-sys-color-on-surface-variant)",
  },
});

/**
 * M3-style interactive media surface w/ state layer
 * See https://m3.material.io/foundations/interaction/states/state-layers
 */
const tileInteractive = {
  position: "relative",
  boxSizing: "border-box",

  borderRadius: "var(--borderRadius-md)",
  overflow: "hidden",
  cursor: "pointer",

  backgroundColor:
    "var(--gif-picker-tile-background, var(--md-sys-color-surface-container-highest))",

  transition: "transform 200ms cubic-bezier(0.2, 0, 0, 1)",

  "&::after": {
    content: '""',
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    backgroundColor: "transparent",
    transition: "background-color 150ms cubic-bezier(0.2, 0, 0, 1)",
  },

  "&:hover::after": {
    backgroundColor:
      "color-mix(in srgb, 8% var(--md-sys-color-on-surface), transparent)",
  },

  "&:focus-visible": {
    outline:
      "2px solid var(--gif-picker-focus-color, var(--md-sys-color-primary))",
    outlineOffset: "2px",
  },

  "&:active": {
    transform: "scale(0.97)",
  },

  "&:active::after": {
    backgroundColor:
      "color-mix(in srgb, 12% var(--md-sys-color-on-surface), transparent)",
  },
} as const;

type CategoryItem =
  | {
      /**
       * Category entry
       */
      t: 0;
      category: GifboxCategory;
    }
  | {
      /**
       * Trending
       */
      t: 1;
    }
  | {
      /**
       * Favourites
       */
      t: 2;
    };

function Categories(props: {
  setFilter: Setter<string>;
  setShowFavourites: Setter<boolean>;
}) {
  const gifbox = useGifboxApi();
  const { favourites } = useState();
  const { canPlayVp9 } = useDevice();

  const categoryList = useQuery<GifboxCategoryList>(() => ({
    queryKey: ["gifboxCategories"],
    queryFn: () => gifbox.categories(),
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  }));

  const items = createMemo(
    () =>
      [
        ...(favourites.gifs().length > 0 ? [{ t: 2 }] : []),
        { t: 1 },
        ...(categoryList.data?.categories ?? []).map((category) => ({
          t: 0,
          category,
        })),
      ] as CategoryItem[],
  );

  const [scroller, setScroller] = createSignal<HTMLDivElement>();

  return (
    <Scroller ref={setScroller}>
      <Show when={scroller()}>
        {(root) => {
          const observer = createScrollerObserver(root());

          return (
            <CategoryGrid
              data-component="gif-picker"
              data-part="categories"
              role="list"
            >
              <For each={items()}>
                {(item) => {
                  // favourites show the most recent favourite, categories their top
                  // result and the featured tile the top featured GIF
                  const preview = (): TilePreview | undefined => {
                    if (item.t === 2) {
                      const gif = favourites.mostRecentGif();
                      return (
                        gif && {
                          type: gif.image ? "image" : "video",
                          url: (canPlayVp9 && gif.webm) || gif.preview,
                        }
                      );
                    }

                    const media =
                      item.t === 0
                        ? item.category.preview
                        : categoryList.data?.featured?.preview;
                    const best = gifboxPreviewMedia(media, canPlayVp9);
                    return (
                      best && {
                        type: best.type,
                        url: best.media.url,
                        poster: gifboxPosterUrl(media),
                      }
                    );
                  };

                  return (
                    <Category
                      item={item}
                      setFilter={props.setFilter}
                      setShowFavourites={props.setShowFavourites}
                      preview={preview()}
                      observer={observer}
                    />
                  );
                }}
              </For>
            </CategoryGrid>
          );
        }}
      </Show>
    </Scroller>
  );
}

function Category(props: {
  item: CategoryItem;
  setFilter: Setter<string>;
  setShowFavourites: Setter<boolean>;
  preview?: TilePreview;
  observer: ScrollerObserver;
}) {
  // tiles have a fixed aspect ratio, so no need to hold the height
  // eslint-disable-next-line solid/reactivity -- observer never changes
  const tile = useTileVisibility(props.observer);

  return (
    <CategoryBox
      data-component="gif-picker"
      data-part="category"
      ref={tile.ref}
      trending={props.item.t === 1 && !props.preview}
      role="listitem"
      tabIndex={0}
      onClick={() =>
        props.item.t === 2
          ? props.setShowFavourites(true)
          : props.setFilter(
              props.item.t === 0 ? props.item.category.query : FEATURED_FILTER,
            )
      }
      onMouseDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }}
    >
      <Show when={props.preview}>
        {(preview) => (
          <>
            <Switch>
              <Match when={!tile.visible() && preview().poster}>
                <img
                  class={tileMedia}
                  loading="lazy"
                  alt=""
                  src={preview().poster}
                />
              </Match>
              <Match when={!tile.visible()}>{null}</Match>
              <Match when={preview().type === "video"}>
                <video
                  ref={(el) => onCleanup(() => releaseVideo(el))}
                  class={tileMedia}
                  playsinline
                  loop
                  autoplay
                  muted
                  poster={preview().poster}
                  src={preview().url}
                />
              </Match>
              <Match when={preview().type === "image"}>
                <img
                  class={tileMedia}
                  loading="lazy"
                  alt=""
                  src={preview().url}
                />
              </Match>
            </Switch>
            <Scrim />
          </>
        )}
      </Show>
      <Label>
        <Switch fallback={<Trans>Trending GIFs</Trans>}>
          <Match when={props.item.t === 0}>
            {(props.item as CategoryItem & { t: 0 }).category.name}
          </Match>
          <Match when={props.item.t === 2}>
            <Trans>Favourites</Trans>
          </Match>
        </Switch>
      </Label>
    </CategoryBox>
  );
}

const CategoryGrid = styled("div", {
  base: {
    display: "grid",
    gridTemplateColumns: "repeat(2, 1fr)",
    gap: "var(--gap-sm)",
    paddingBlock: "var(--gap-sm)",
  },
});

const CategoryBox = styled("div", {
  base: {
    ...tileInteractive,

    width: "100%",
    aspectRatio: "16 / 10",

    display: "flex",
    alignItems: "end",
    justifyContent: "start",
    padding: "var(--gap-md)",
  },
  variants: {
    trending: {
      true: {
        background:
          "var(--gif-picker-trending-background, linear-gradient(135deg, var(--md-sys-color-primary), var(--md-sys-color-tertiary)))",
      },
      false: {},
    },
  },
});

/**
 * Animated preview filling a category tile
 */
const tileMedia = css({
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
  pointerEvents: "none",
});

/**
 * Darkens the bottom of a tile, so the label stays properly readable
 */
const Scrim = styled("div", {
  base: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    boxShadow:
      "inset 0 -56px 48px -16px var(--gif-picker-label-scrim, rgba(0, 0, 0, 0.7))",
  },
});

const Label = styled("span", {
  base: {
    ...typography.raw({ class: "title", size: "small" }),
    position: "relative",
    zIndex: 1,
    color: "white",
  },
});

function GifSearch(props: { query: string }) {
  const gifbox = useGifboxApi();
  const { canPlayVp9 } = useDevice();

  const search = useInfiniteQuery(() => ({
    queryKey: ["gifboxGifs", props.query],
    queryFn: ({ pageParam }: { pageParam?: string }): Promise<GifboxPage> =>
      props.query === FEATURED_FILTER
        ? gifbox.featured(pageParam, PAGE_SIZE)
        : gifbox.search(props.query, pageParam, PAGE_SIZE),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage: GifboxPage) =>
      lastPage.nextCursor ?? undefined,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  }));

  const built = createMemo(() => {
    void props.query; // start over for every new search
    return new Map<string, PickerGif>();
  });

  const gifs = createMemo(() => {
    const cache = built();

    return (
      search.data?.pages
        .flatMap((page) => page.results)
        .flatMap((gif): PickerGif[] => {
          const cached = cache.get(gif.id);
          if (cached) return [cached];

          const preview = gifboxPreviewMedia(gif.media, canPlayVp9);
          if (!preview) return [];

          // favourites sync to other devices, so keep the MP4 and save the WebM too
          const favourite = gifboxPreviewMedia(gif.media, false);

          const entry: PickerGif = {
            url: gif.url,
            id: gif.id,
            title: gif.title,
            poster: gifboxPosterUrl(gif.media),
            preview: {
              type: preview.type,
              url: preview.media.url,
              width: preview.media.width,
              height: preview.media.height,
            },
            favouritePreview: favourite?.media.url,
            favouriteWebm: gif.media.webm?.url,
          };

          cache.set(gif.id, entry);
          return [entry];
        }) ?? []
    );
  });

  return (
    <Show
      when={gifs().length}
      fallback={
        <Centered
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
          }}
        >
          <Text class="title" size="small">
            <Trans>No GIFs found</Trans>
          </Text>
          <ExplainerBody>
            <Trans>
              Can't find the perfect GIF? Head to Gifbox and upload your own for
              everyone to use.
            </Trans>
          </ExplainerBody>
          <ButtonSpacing>
            <Button
              variant="filled"
              onPress={() =>
                window.open(GIFBOX_UPLOAD_URL, "_blank", "noopener,noreferrer")
              }
            >
              <Trans>Upload to Gifbox</Trans>
            </Button>
          </ButtonSpacing>
        </Centered>
      }
    >
      <GifLayout
        data={gifs()}
        onEndReached={() => {
          if (search.hasNextPage && !search.isFetchingNextPage) {
            search.fetchNextPage();
          }
        }}
        loadingMore={search.isFetchingNextPage}
      />
    </Show>
  );
}

function GifLayout(props: {
  data: PickerGif[];
  showingFavourites?: boolean;
  /**
   * Called when the end of the list scrolls into view
   */
  onEndReached?: () => void;
  loadingMore?: boolean;
}) {
  const { onMessage, channel } = useContext(CompositionMediaPickerContext);
  const client = useClient();
  const gifbox = useGifboxApi();

  function toEmbed(gif: PickerGif, url = gif.preview.url) {
    return new WebsiteEmbed(client(), {
      original_url: gif.url,
      ...(gif.preview.type === "image"
        ? {
            image: new ImageEmbed(client(), {
              url,
              width: gif.preview.width,
              height: gif.preview.height,
              size: "Preview",
            }),
          }
        : {
            video: new VideoEmbed(client(), {
              url,
              width: gif.preview.width,
              height: gif.preview.height,
            }),
          }),
    });
  }

  /**
   * Send a GIF and report the share to Gifbox for popularity ranking
   */
  function sendGif(gif: PickerGif) {
    onMessage(gif.url);

    // Nothing gets sent while previewing a role, so don't count the share
    if (gif.id && !channel?.server?.readOnly) {
      gifbox.share(gif.id).catch(() => {});
    }
  }

  const [scroller, setScroller] = createSignal<HTMLDivElement>();

  const columns = createMemo(() => {
    const columns: PickerGif[][] = Array.from(
      { length: MASONRY_COLUMNS },
      () => [],
    );

    // heights relative to column width, unknown sizes are assumed square
    const heights: number[] = new Array(MASONRY_COLUMNS).fill(0);

    for (const gif of props.data) {
      const ratio =
        gif.preview.width && gif.preview.height
          ? gif.preview.height / gif.preview.width
          : 1;

      const shortest = heights.indexOf(Math.min(...heights));
      columns[shortest].push(gif);
      heights[shortest] +=
        Math.min(ratio, MAX_TILE_HEIGHT_RATIO) + TILE_GAP_RATIO;
    }

    return columns;
  });

  return (
    <Scroller ref={setScroller}>
      <Show when={scroller()}>
        {(root) => {
          const observer = createScrollerObserver(root());

          return (
            <>
              <Masonry role="list">
                <Index each={columns()}>
                  {(column) => (
                    <MasonryColumn>
                      <For each={column()}>
                        {(gif) => {
                          const tile = useTileVisibility(observer);
                          const hasSize = !!(
                            gif.preview.width && gif.preview.height
                          );

                          const embed = toEmbed(gif);
                          const favourite =
                            gif.favouritePreview &&
                            gif.favouritePreview !== gif.preview.url
                              ? toEmbed(gif, gif.favouritePreview)
                              : undefined;

                          return (
                            <GifTile
                              data-component="gif-picker"
                              data-part="tile"
                              ref={tile.ref}
                              role="listitem"
                              tabIndex={0}
                              title={gif.title}
                              style={
                                hasSize
                                  ? {
                                      "aspect-ratio": `${gif.preview.width} / ${Math.min(
                                        gif.preview.height,
                                        gif.preview.width *
                                          MAX_TILE_HEIGHT_RATIO,
                                      )}`,
                                    }
                                  : {
                                      // only while unloaded, loaded GIFs size themselves
                                      "min-height": tile.visible()
                                        ? undefined
                                        : `${tile.height() ?? 120}px`,
                                    }
                              }
                              onClick={() => sendGif(gif)}
                              onMouseDown={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                e.stopImmediatePropagation();
                              }}
                            >
                              <Show
                                when={tile.visible()}
                                fallback={
                                  <Show when={gif.poster}>
                                    <img
                                      loading="lazy"
                                      alt=""
                                      src={gif.poster}
                                    />
                                  </Show>
                                }
                              >
                                <Gif
                                  gif={embed}
                                  favourite={favourite}
                                  favouriteWebm={gif.favouriteWebm}
                                  picker
                                  poster={gif.poster}
                                />
                              </Show>
                            </GifTile>
                          );
                        }}
                      </For>
                    </MasonryColumn>
                  )}
                </Index>
              </Masonry>
              <Show when={props.onEndReached}>
                <div
                  ref={(el) =>
                    onMount(() =>
                      // eslint-disable-next-line solid/reactivity -- observer callback, read on each intersection
                      observeElement(observer, el, (entry) => {
                        if (entry.isIntersecting) props.onEndReached?.();
                      }),
                    )
                  }
                />
              </Show>
            </>
          );
        }}
      </Show>
      <Show when={props.loadingMore}>
        <Loader />
      </Show>
      <EndOfResults
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
        }}
      >
        <Show
          when={!props.showingFavourites}
          fallback={
            <ExplainerBody>
              <Trans>Click the star on GIFs to stash them here.</Trans>
            </ExplainerBody>
          }
        >
          <ExplainerBody>
            <Trans>Got a better GIF? Share it with everyone on Gifbox.</Trans>
          </ExplainerBody>
          <ButtonSpacing>
            <Button
              variant="text"
              onPress={() =>
                window.open(GIFBOX_UPLOAD_URL, "_blank", "noopener,noreferrer")
              }
            >
              <Trans>Upload to Gifbox</Trans>
            </Button>
          </ButtonSpacing>
        </Show>
      </EndOfResults>
    </Scroller>
  );
}

const ButtonSpacing = styled("div", {
  base: {
    marginTop: "var(--gap-s)",
  },
});

const EndOfResults = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "var(--gap-sm)",
    paddingBlock: "var(--gap-l)",
    textAlign: "center",
  },
});

/**
 * Masonry of GIF columns — keeps each GIF's natural aspect ratio
 */
const Masonry = styled("div", {
  base: {
    display: "flex",
    alignItems: "start",
    gap: "var(--gap-sm)",
    paddingBlock: "var(--gap-sm)",
  },
});

const MasonryColumn = styled("div", {
  base: {
    flex: 1,
    minWidth: 0,
    display: "flex",
    flexDirection: "column",
  },
});

const GifTile = styled("div", {
  base: {
    ...tileInteractive,

    width: "100%",
    marginBottom: "var(--gap-sm)",
    // lets media size itself against the tile width (cqw) below
    containerType: "inline-size",

    "& video, & img": {
      width: "100%",
      height: "100%",
      // caps GIFs without a known size (favourites), keep in sync with
      // MAX_TILE_HEIGHT_RATIO
      maxHeight: "200cqw",
      objectFit: "cover",
      display: "block",
    },
  },
});
