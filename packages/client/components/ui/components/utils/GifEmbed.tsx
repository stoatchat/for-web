import { useLingui } from "@lingui/solid/macro";
import {
  createEffect,
  createSignal,
  JSX,
  Match,
  onCleanup,
  Show,
  Switch,
} from "solid-js";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { WebsiteEmbed } from "@stoat/lib";

import { MessageContextMenu, useMessage } from "@revolt/app";
import { useModals } from "@revolt/modal";
import { useState } from "@revolt/state";
import { SizedContent, Symbol } from "@revolt/ui/components/utils";

/**
 * Free a video's media player straight away instead of waiting for GC,
 * browsers cap how many can exist at once (Chrome's WebMediaPlayer limit)
 * @param video Video that is being removed
 */
export function releaseVideo(video: HTMLVideoElement) {
  try {
    video.pause();
    video.removeAttribute("src");
    video.load();
  } catch {
    // swallow
  }
}

export function Gif(props: {
  gif: WebsiteEmbed;
  /**
   * Embed saved when favourited, if different from the one shown
   */
  favourite?: WebsiteEmbed;
  /**
   * WebM preview saved with the favourite
   */
  favouriteWebm?: string;
  picker?: boolean;
  /**
   * Still frame shown while a video loads
   */
  poster?: string;
}) {
  const { openModal } = useModals();
  const { message, reactPicker } = useMessage();
  const { settings } = useState();

  const [isHovering, setIsHovering] = createSignal(false);
  const [videoRef, setVideoRef] = createSignal<HTMLVideoElement | undefined>();

  /**
   * Link to the page the embed came from (not the raw media)
   */
  const pageUrl = () =>
    props.gif.type === "Website"
      ? props.gif.originalUrl || props.gif.url
      : undefined;

  const hoverOnly = () =>
    !props.picker &&
    (settings.getValue("accessibility:autoplay_gif_on_hover") ?? false);

  createEffect(() => {
    const r = videoRef();
    if (!r) return;

    // This effect swallows all errors

    if (hoverOnly()) {
      if (isHovering()) {
        r.play().catch(() => {});
      } else {
        try {
          r.pause();
        } catch {
          // swallow
        }
      }
      return;
    }
    r.play().catch(() => {});
  });

  onCleanup(() => {
    const r = videoRef();
    if (r) releaseVideo(r);
  });

  return (
    <GifFavouriterHolder
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      // TODO: Add IsHovering with keyboard, requires fixing keyboard navigation for messages.
    >
      <GifFavouriter
        gif={props.favourite ?? props.gif}
        webm={props.favouriteWebm}
      />
      <Switch>
        <Match when={props.gif.image}>
          <MaybeSizedContent
            preSized={props.picker}
            width={props.gif.image!.width}
            height={props.gif.image!.height}
          >
            {/* This is dead code, and doesn't support hover playing/pausing. Add support for it if this is ever used again. */}
            <img
              src={props.gif.image!.url}
              use:floating={{
                contextMenu: () => (
                  <MessageContextMenu
                    message={message}
                    reactPicker={reactPicker}
                    file={props.gif.image}
                    gif={props.favourite ?? props.gif}
                    gifWebm={props.favouriteWebm}
                  />
                ),
              }}
              loading="lazy"
              class={css({ cursor: "pointer" })}
              onClick={() =>
                !props.picker &&
                openModal({
                  type: "image_viewer",
                  gif: props.gif,
                  originalUrl: pageUrl(),
                })
              }
            />
          </MaybeSizedContent>
        </Match>
        <Match when={props.gif.video}>
          <MaybeSizedContent
            preSized={props.picker}
            width={props.gif.video!.width}
            height={props.gif.video!.height}
          >
            <video
              ref={setVideoRef}
              playsinline
              loop
              muted
              autoplay={!hoverOnly()}
              preload="metadata"
              poster={props.poster}
              src={props.gif.video!.url}
              use:floating={{
                contextMenu: () => (
                  <MessageContextMenu
                    message={message}
                    reactPicker={reactPicker}
                    file={props.gif.video}
                    gif={props.favourite ?? props.gif}
                    gifWebm={props.favouriteWebm}
                  />
                ),
              }}
              class={css({ cursor: "pointer" })}
              onClick={() =>
                !props.picker &&
                openModal({
                  type: "image_viewer",
                  gif: props.gif,
                  originalUrl: pageUrl(),
                })
              }
            />
          </MaybeSizedContent>
        </Match>
      </Switch>
    </GifFavouriterHolder>
  );
}

function MaybeSizedContent(props: {
  preSized?: boolean;
  children: JSX.Element;
  width: number;
  height: number;
}) {
  return (
    <Show
      when={props.preSized}
      fallback={
        <SizedContent width={props.width} height={props.height}>
          {props.children}
        </SizedContent>
      }
    >
      {props.children}
    </Show>
  );
}

export function GifFavouriter(props: { gif: WebsiteEmbed; webm?: string }) {
  const { favourites } = useState();
  const { t } = useLingui();

  return (
    <Show when={props.gif}>
      {(gif) => (
        <GifFavouriterSpan
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              favourites.toggleGif(gif(), props.webm);
            }
          }}
          aria-label={
            favourites.hasGif(gif()) ? t`Unfavourite GIF` : t`Favourite GIF`
          }
          onClick={(e) => {
            e.stopPropagation();
            favourites.toggleGif(gif(), props.webm);
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
          }}
        >
          <Symbol fill={favourites.hasGif(gif())}>star</Symbol>
        </GifFavouriterSpan>
      )}
    </Show>
  );
}

const GifFavouriterSpan = styled("span", {
  base: {
    position: "absolute",
    margin: "var(--gap-lg)",
    padding: "var(--gap-sm)",
    backgroundColor: "var(--md-sys-color-surface-container-high)",
    borderRadius: "var(--borderRadius-sm)",
  },
});

export const GifFavouriterHolder = styled("div", {
  base: {
    position: "relative",
    "& > span": {
      display: "none",
    },
    _hover: {
      "& > span": {
        display: "inline-block",
      },
    },
    _focusWithin: {
      "& > span": {
        display: "inline-block",
      },
    },
  },
});
