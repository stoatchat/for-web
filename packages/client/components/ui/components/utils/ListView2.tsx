import {
  Accessor,
  batch,
  createEffect,
  For,
  JSX,
  on,
  onCleanup,
  Show,
} from "solid-js";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";
import { Column, Row } from "../layout";

export interface ListView2Update {
  /**
   * Element that we should anchor scroll position to
   */
  scrollAnchorId: string | null;

  /**
   * Callback to apply changes to DOM
   */
  commitToDOM(): void;
}

interface Props {
  /**
   * Handle when the top of the list is reached
   * @returns Update hints and callback
   */
  fetchTop(): Promise<ListView2Update | undefined>;

  /**
   * Handle when the bottom of the list is reached
   * @returns Update hints and callback
   */
  fetchBottom(): Promise<ListView2Update | undefined>;

  /**
   * Render the list itself
   */
  children: JSX.Element;

  /**
   * Whether we've reached the start of the list
   */
  atStart: Accessor<boolean>;

  /**
   * Whether we've reached the end of the list
   */
  atEnd: Accessor<boolean>;

  /**
   * Whether the skeletons should be listening
   */
  permitFetching: Accessor<boolean>;

  /**
   * Keep short lists at the top instead of the bottom
   */
  alignTop?: boolean;
}

const SCROLL_SETTLE_MS = 150;

/**
 * Dynamic list view with ability to move through history
 *
 * This component only provides the scrolling behaviour
 */
export function ListView2(props: Props) {
  let ref: HTMLDivElement | undefined;

  // Track touch scrolling to avoid programmatic scroll corrections mid-momentum on iOS
  let activeTouches = 0;
  let lastTouchScroll = 0;

  function isTouchScrolling() {
    return (
      activeTouches > 0 ||
      performance.now() - lastTouchScroll < SCROLL_SETTLE_MS
    );
  }

  async function waitForTouchScrollToSettle() {
    while (isTouchScrolling()) {
      await new Promise((resolve) => setTimeout(resolve, SCROLL_SETTLE_MS));
    }
  }

  // Stop any pending settle wait from outliving the component
  onCleanup(() => (activeTouches = 0));

  async function consumeDOMUpdate(update?: ListView2Update) {
    if (!update) return;

    await waitForTouchScrollToSettle();

    const currentRect = update.scrollAnchorId
      ? document.getElementById(update.scrollAnchorId)?.getBoundingClientRect()
      : null;

    batch(() => {
      update.commitToDOM();
    });

    if (currentRect) {
      queueMicrotask(() => {
        const updatedRect = update.scrollAnchorId
          ? document
              .getElementById(update.scrollAnchorId)
              ?.getBoundingClientRect()
          : null;

        if (updatedRect) {
          ref?.scrollTo({
            top: ref.scrollTop + (updatedRect.top - currentRect.top),
          });
        }
      });
    }
  }

  async function loadStart() {
    consumeDOMUpdate(await props.fetchTop());
  }

  async function loadEnd() {
    consumeDOMUpdate(await props.fetchBottom());
  }

  return (
    <div
      ref={ref}
      use:scrollable={{
        direction: "y",
        class: container({
          parent: true,
        }),
      }}
      // Account for https://issues.chromium.org/issues/40829494
      // Chromium based browsers (read: Chrome and Electron) will overscroll on reverse column flexboxes
      // breaking automatic scrolling when adding new messages. This caps the scrolltop at 0 (it's negative.)
      onTouchStart={(e) => (activeTouches = e.touches.length)}
      onTouchEnd={(e) => {
        activeTouches = e.touches.length;
        lastTouchScroll = performance.now();
      }}
      onTouchCancel={(e) => (activeTouches = e.touches.length)}
      onScroll={(e) => {
        if (isTouchScrolling()) {
          // keep extending the settle window while momentum continues,
          // and leave the scroll position alone so iOS can rubber-band
          lastTouchScroll = performance.now();
          return;
        }

        if (e.target.scrollTop > 0) {
          e.target.scrollTop = 0;
        }
      }}
    >
      <div class={container({ alignTop: props.alignTop })}>
        <div>
          <Show when={!props.atStart()}>
            <Skeleton
              align="end"
              onVisible={loadStart}
              containerRef={ref}
              permitFetching={props.permitFetching}
            />
          </Show>
          {props.children}
          <Show when={!props.atEnd()}>
            <Skeleton
              align="start"
              onVisible={loadEnd}
              containerRef={ref}
              permitFetching={props.permitFetching}
            />
          </Show>
        </div>
      </div>
    </div>
  );
}

function Skeleton(props: {
  onVisible(): void;
  containerRef: HTMLDivElement | undefined;
  permitFetching: Accessor<boolean>;
  align: "start" | "end";
}) {
  let ref: HTMLDivElement | undefined;

  function onEvent([entry]: IntersectionObserverEntry[]) {
    if (entry) {
      if (entry.isIntersecting) {
        props.onVisible();
      }
    }
  }

  createEffect(
    on(
      () => [ref, props.containerRef, props.permitFetching()] as const,
      ([ref, containerRef, permitFetching]) => {
        if (ref && containerRef && permitFetching) {
          const observer = new IntersectionObserver(onEvent, {
            root: containerRef,
          });

          observer.observe(ref);

          onCleanup(() => observer.disconnect());
        }
      },
    ),
  );

  return (
    <SkeletonBase ref={ref} align={props.align}>
      <For each={new Array(30).fill(0)}>
        {() => (
          <Column gap="none">
            <Row>
              <AvatarFrame>
                <Frame shape="avatar" />
              </AvatarFrame>
              <Column gap="sm">
                <Frame
                  shape="username"
                  style={{
                    width: `${Math.floor(Math.random() * 5 + 5)}em`,
                  }}
                />
                <For each={new Array(Math.ceil(Math.random() * 3)).fill(0)}>
                  {() => (
                    <Frame
                      shape="content"
                      style={{
                        width: `${Math.floor(Math.random() * 10 + 15)}em`,
                      }}
                    />
                  )}
                </For>
              </Column>
            </Row>
          </Column>
        )}
      </For>
    </SkeletonBase>
  );
}

const SkeletonBase = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "var(--message-group-spacing)",

    height: "100rem",
    overflow: "hidden",
    pointerEvents: "none",
  },
  variants: {
    align: {
      start: {
        justifyContent: "start",
      },
      end: {
        justifyContent: "end",
      },
    },
  },
});

const AvatarFrame = styled("div", {
  base: {
    width: "52px",
    alignSelf: "start",

    display: "flex",
    justifyContent: "end",
    paddingInline: "var(--gap-sm)",
  },
});

const Frame = styled("div", {
  base: {
    background:
      "linear-gradient(90deg, var(--md-sys-color-surface-container-highest) 25%, var(--md-sys-color-surface-container-high) 50%, var(--md-sys-color-surface-container-highest) 75%)",
    backgroundSize: "200% 100%",
    backgroundAttachment: "fixed",
    animation: "skeletonShimmer 1.5s infinite",
  },
  variants: {
    shape: {
      avatar: {
        width: "36px",
        height: "36px",
        borderRadius: "var(--borderRadius-full)",
      },
      username: {
        height: "0.8em",
        borderRadius: "var(--borderRadius-sm)",
      },
      content: {
        height: "var(--message-size)",
        marginTop: "var(--gap-sm)",
        borderRadius: "var(--borderRadius-sm)",
      },
    },
  },
});

const container = cva({
  base: {
    display: "flex",
    flexDirection: "column-reverse",
  },
  variants: {
    parent: {
      true: {
        height: "100%",
        maxHeight: "100dvh",
        minHeight: 0,
        flexGrow: 1,
        overscrollBehaviorY: "contain",
      },
    },
    alignTop: {
      true: {
        marginBottom: "auto",
      },
    },
  },
});
