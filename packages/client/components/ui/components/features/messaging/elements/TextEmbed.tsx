import { For, Match, Show, Switch, createSignal } from "solid-js";

import {
  ImageEmbed,
  TextEmbed as TextEmbedClass,
  WebsiteEmbed,
} from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Markdown } from "@revolt/markdown";
import { RenderAnchor } from "@revolt/markdown/plugins/anchors";
import { useModals } from "@revolt/modal";
import { Text } from "@revolt/ui/components/design";
import { Column } from "@revolt/ui/components/layout";
import { OverflowingText, SizedContent } from "@revolt/ui/components/utils";

import { MessageContextMenu } from "@revolt/app";
import { Attachment } from "./Attachment";
import { SpecialEmbed } from "./SpecialEmbed";

const Base = styled("div", {
  base: {
    width: "fit-content",

    display: "flex",
    maxWidth: "calc(min(100%, 420px))",
    flexDirection: "row",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    borderRadius: "var(--borderRadius-md)",
    color: "var(--embed-foreground, var(--md-sys-color-on-primary-container))",
    background:
      "var(--embed-background, var(--md-sys-color-primary-container))",
    // the embed's own colour is passed in as --embed-color
    borderInlineStart:
      "var(--gap-sm) solid var(--embed-color, var(--embed-accent, var(--md-sys-color-primary)))",
  },
});

const InformationRow = styled("div", {
  base: {
    display: "flex",
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    gap: "var(--gap-md)",
  },
});

const Favicon = styled("img", {
  base: {
    width: "14px",
    height: "14px",
    flexShrink: 0,
  },
});

const PreviewImage = styled("img", {
  base: {
    maxWidth: "120px",
    maxHeight: "120px",
    borderRadius: "var(--borderRadius-md)",
  },
});

const Title = styled("span", {
  base: {
    minWidth: 0,
    flexShrink: 1,

    fontSize: "16px",
    color: "var(--embed-foreground, var(--md-sys-color-on-primary-container))",

    // more specific than the link's own colour, so no !important is needed
    "& a": {
      color:
        "var(--embed-foreground, var(--md-sys-color-on-primary-container))",
    },
  },
});

const Gallery = styled("div", {
  base: {
    width: "100%",
    display: "flex",
    flexDirection: "column",
    gap: "2px",
    overflow: "hidden",
    borderRadius: "var(--borderRadius-md)",
  },
});

const GalleryRow = styled("div", {
  base: {
    display: "flex",
    gap: "2px",
    overflow: "hidden",
  },
});

const GalleryCell = styled("div", {
  base: {
    position: "relative",
    minWidth: 0,
    overflow: "hidden",
    background: "rgba(0, 0, 0, 0.25)",

    "& img": {
      position: "absolute",
      inset: 0,
      display: "block",
      width: "100%",
      height: "100%",
      objectFit: "cover",
      cursor: "pointer",
    },
  },
});

/** Rows for a set of videos, like Discord: one big video when the count leaves one over, else 2, then 3 per row */
function videoRows<T>(items: T[]): T[][] {
  const n = items.length;
  const sizes: number[] = [];
  if (n === 3) sizes.push(1, 2);
  else {
    let left = n;
    if (n % 3 === 1) {
      sizes.push(1);
      left -= 1;
    } else if (n % 3 === 2) {
      sizes.push(2);
      left -= 2;
    }
    while (left > 0) {
      sizes.push(3);
      left -= 3;
    }
  }
  const rows: T[][] = [];
  let at = 0;
  for (const size of sizes) {
    rows.push(items.slice(at, at + size));
    at += size;
  }
  return rows;
}

const videoAspect = (video: { width?: number; height?: number }) =>
  video.width && video.height
    ? Math.min(Math.max(video.width / video.height, 0.5), 2)
    : 1;

const VideoCell = styled("div", {
  base: {
    position: "relative",
    minWidth: 0,
    overflow: "hidden",
    background: "#000",
    borderRadius: "var(--borderRadius-sm)",

    "& img, & video": {
      position: "absolute",
      inset: 0,
      display: "block",
      width: "100%",
      height: "100%",
      objectFit: "contain",
    },
    "& img": { cursor: "pointer" },
  },
});

const PlayButton = styled("div", {
  base: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: "44px",
    height: "44px",
    marginTop: "-22px",
    marginLeft: "-22px",
    borderRadius: "50%",
    background: "rgba(0, 0, 0, 0.6)",
    pointerEvents: "none",

    "&::after": {
      content: '""',
      position: "absolute",
      top: "12px",
      left: "17px",
      borderStyle: "solid",
      borderWidth: "10px 0 10px 16px",
      borderColor:
        "transparent transparent transparent rgba(255, 255, 255, 0.9)",
    },
  },
});

/** Width divided by height, never zero */
const aspect = (image: ImageEmbed) =>
  image.width && image.height
    ? Math.min(Math.max(image.width / image.height, 0.25), 4)
    : 1;

/** A lone image in a row is shown at least square, so it never becomes a tall strip */
const rowAspect = (row: ImageEmbed[], image: ImageEmbed) =>
  row.length === 1 ? Math.max(aspect(image), 1) : aspect(image);

/** Split a photo set into rows (2 on top, then 3 per row, like most chat apps) */
function galleryRows(images: ImageEmbed[]): ImageEmbed[][] {
  const n = images.length;
  const sizes: number[] = [];
  if (n === 3) {
    sizes.push(1, 2);
  } else if (n <= 5 && n !== 3) {
    sizes.push(...(n === 2 ? [2] : n === 4 ? [2, 2] : [2, 3]));
  } else {
    let left = n;
    if (n % 3 === 1) {
      sizes.push(2, 2);
      left -= 4;
    } else if (n % 3 === 2) {
      sizes.push(2);
      left -= 2;
    }
    while (left > 0) {
      sizes.push(3);
      left -= 3;
    }
  }

  const rows: ImageEmbed[][] = [];
  let at = 0;
  for (const size of sizes) {
    rows.push(images.slice(at, at + size));
    at += size;
  }
  return rows;
}

/** Ask the browser for the first frame so iOS draws a preview */
const videoSrc = (url?: string) => (url ? `${url}#t=0.001` : undefined);

/** X stores GIFs as looping mp4 files under /tweet_video/; play those like a GIF */
const isGifVideo = (url?: string) => !!url && url.includes("/tweet_video/");

/** Reddit post text arrives as Markdown (Discord renders it), so render it here too */
const isRedditPost = (embed: TextEmbedClass | WebsiteEmbed) => {
  const url =
    embed.type === "Website" ? ((embed as WebsiteEmbed).url ?? "") : "";
  return [
    "https://www.reddit.com/",
    "https://old.reddit.com/",
    "https://reddit.com/",
  ].some((prefix) => url.startsWith(prefix));
};

const Content = styled(Column, {
  base: {
    minWidth: 0,
  },
});

const Description = styled("div", {
  base: {
    fontSize: "12px",
    overflow: "hidden",
    wordWrap: "break-word",
  },
});

/**
 * Text Embed
 */
export function TextEmbed(props: { embed: TextEmbedClass | WebsiteEmbed }) {
  const { openModal } = useModals();
  const [playingVideo, setPlayingVideo] = createSignal<number>();
  const gallery = () =>
    props.embed.type === "Website"
      ? (props.embed as WebsiteEmbed).images
      : undefined;

  return (
    <Base
      data-component="message"
      data-part="embed"
      data-kind={props.embed.type === "Website" ? "website" : "text"}
      style={{
        "--embed-color": props.embed.colour,
        ...(gallery()?.length
          ? { width: "min(100%, 520px)", "max-width": "min(100%, 520px)" }
          : {}),
      }}
    >
      <Content gap="md" grow>
        <Show
          when={
            props.embed.type === "Website" &&
            (props.embed as WebsiteEmbed).siteName
          }
        >
          <InformationRow>
            <Show when={props.embed.iconUrl}>
              <Favicon
                loading="lazy"
                draggable={false}
                src={props.embed.proxiedIconURL}
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            </Show>
            <OverflowingText>
              <Text class="label" size="small">
                {(props.embed as WebsiteEmbed).siteName}
              </Text>
            </OverflowingText>
          </InformationRow>
        </Show>

        <Show when={props.embed.title}>
          <InformationRow>
            <Show when={props.embed.iconUrl && props.embed.type !== "Website"}>
              <Favicon
                loading="lazy"
                draggable={false}
                src={props.embed.proxiedIconURL}
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            </Show>
            <Title>
              <RenderAnchor href={props.embed.url}>
                <OverflowingText>{props.embed.title}</OverflowingText>
              </RenderAnchor>
            </Title>
          </InformationRow>
        </Show>

        <Show when={props.embed.description}>
          <Description>
            <Switch
              fallback={
                <span class={css({ whiteSpace: "pre-line" })}>
                  {props.embed.description}
                </span>
              }
            >
              <Match
                when={props.embed.type === "Text" || isRedditPost(props.embed)}
              >
                <div
                  class={css({
                    "& a": {
                      color:
                        "var(--embed-foreground, var(--md-sys-color-on-primary-container))",
                    },
                  })}
                >
                  <Markdown content={props.embed.description!} />
                </div>{" "}
              </Match>
            </Switch>
          </Description>
        </Show>

        <Show
          when={
            props.embed.type === "Text" && (props.embed as TextEmbedClass).media
          }
        >
          <Attachment file={(props.embed as TextEmbedClass).media!} />
        </Show>

        <Show when={props.embed.type === "Website"}>
          <Switch>
            <Match
              when={
                (props.embed as WebsiteEmbed).specialContent?.type &&
                (props.embed as WebsiteEmbed).specialContent?.type !== "None" &&
                (props.embed as WebsiteEmbed).embedURL
              }
            >
              <SpecialEmbed embed={props.embed as WebsiteEmbed} />
            </Match>
            <Match when={(props.embed as WebsiteEmbed).videos?.length}>
              <Gallery>
                <For each={videoRows(gallery()!)}>
                  {(row) => (
                    <GalleryRow>
                      <For each={row}>
                        {(image) => {
                          const index = () => gallery()!.indexOf(image);
                          const video = () =>
                            (props.embed as WebsiteEmbed).videos![index()];
                          const ratio = () =>
                            row.length === 1
                              ? Math.max(videoAspect(image), 1)
                              : videoAspect(image);
                          return (
                            <VideoCell
                              style={{
                                flex: `${ratio()} 1 0%`,
                                "aspect-ratio": `${ratio()}`,
                              }}
                            >
                              <Show
                                when={video()}
                                fallback={
                                  <img
                                    src={image.proxiedURL}
                                    loading="lazy"
                                    draggable={false}
                                    use:floating={{
                                      contextMenu: () => (
                                        <MessageContextMenu file={image} />
                                      ),
                                    }}
                                    onClick={() => {
                                      const photos = gallery()!.filter(
                                        (_, at) =>
                                          !(props.embed as WebsiteEmbed)
                                            .videos![at],
                                      );
                                      openModal({
                                        type: "image_viewer",
                                        images: photos,
                                        index: photos.indexOf(image),
                                      });
                                    }}
                                  />
                                }
                              >
                                <Show
                                  when={playingVideo() === index()}
                                  fallback={
                                    <>
                                      <img
                                        src={image.proxiedURL}
                                        loading="lazy"
                                        draggable={false}
                                        onClick={() => setPlayingVideo(index())}
                                      />
                                      <PlayButton />
                                    </>
                                  }
                                >
                                  <video
                                    controls
                                    autoplay
                                    playsinline
                                    use:floating={{
                                      contextMenu: () => (
                                        <MessageContextMenu file={video()!} />
                                      ),
                                    }}
                                    src={videoSrc(video()!.proxiedURL)}
                                  />
                                </Show>
                              </Show>
                            </VideoCell>
                          );
                        }}
                      </For>
                    </GalleryRow>
                  )}
                </For>
              </Gallery>
            </Match>
            <Match when={(props.embed as WebsiteEmbed).video}>
              <SizedContent
                width={(props.embed as WebsiteEmbed).video!.width}
                height={(props.embed as WebsiteEmbed).video!.height}
              >
                <video
                  controls={
                    !isGifVideo((props.embed as WebsiteEmbed).video!.url)
                  }
                  loop={isGifVideo((props.embed as WebsiteEmbed).video!.url)}
                  muted={isGifVideo((props.embed as WebsiteEmbed).video!.url)}
                  autoplay={isGifVideo(
                    (props.embed as WebsiteEmbed).video!.url,
                  )}
                  playsinline
                  preload="metadata"
                  use:floating={{
                    contextMenu: () => (
                      <MessageContextMenu
                        file={(props.embed as WebsiteEmbed).video!}
                      />
                    ),
                  }}
                  poster={(props.embed as WebsiteEmbed).image?.proxiedURL}
                  src={videoSrc(
                    (props.embed as WebsiteEmbed).video!.proxiedURL,
                  )}
                />
              </SizedContent>
            </Match>
            <Match when={gallery()?.length}>
              <Gallery>
                <For each={galleryRows(gallery()!)}>
                  {(row) => (
                    <GalleryRow>
                      <For each={row}>
                        {(image) => (
                          <GalleryCell
                            style={{
                              flex: `${rowAspect(row, image)} 1 0%`,
                              "aspect-ratio": `${rowAspect(row, image)}`,
                            }}
                          >
                            <img
                              src={image.proxiedURL}
                              loading="lazy"
                              draggable={false}
                              use:floating={{
                                contextMenu: () => (
                                  <MessageContextMenu file={image} />
                                ),
                              }}
                              onClick={() =>
                                openModal({
                                  type: "image_viewer",
                                  images: gallery()!,
                                  index: gallery()!.indexOf(image),
                                })
                              }
                            />
                          </GalleryCell>
                        )}
                      </For>
                    </GalleryRow>
                  )}
                </For>
              </Gallery>
            </Match>
            <Match when={(props.embed as WebsiteEmbed).image?.size === "Large"}>
              <SizedContent
                width={(props.embed as WebsiteEmbed).image!.width}
                height={(props.embed as WebsiteEmbed).image!.height}
              >
                <img
                  src={(props.embed as WebsiteEmbed).image!.proxiedURL}
                  loading="lazy"
                  class={css({ cursor: "pointer" })}
                  use:floating={{
                    contextMenu: () => (
                      <MessageContextMenu
                        file={(props.embed as WebsiteEmbed).image!}
                      />
                    ),
                  }}
                  onClick={() =>
                    openModal({
                      type: "image_viewer",
                      embed: (props.embed as WebsiteEmbed).image!,
                    })
                  }
                />
              </SizedContent>
            </Match>
          </Switch>
        </Show>
      </Content>

      <Show
        when={
          props.embed.type === "Website" &&
          (props.embed as WebsiteEmbed).image?.size === "Preview" &&
          !(props.embed as WebsiteEmbed).video
        }
      >
        <PreviewImage
          src={(props.embed as WebsiteEmbed).image!.proxiedURL}
          loading="lazy"
        />
      </Show>
    </Base>
  );
}
