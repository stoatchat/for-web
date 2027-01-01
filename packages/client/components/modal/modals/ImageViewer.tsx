import {
  Match,
  Show,
  Switch,
  createEffect,
  createSignal,
  on,
  onCleanup,
} from "solid-js";
import { Portal } from "solid-js/web";
import { Motion, Presence } from "solid-motionone";

import Panzoom, { PanzoomObject } from "@panzoom/panzoom";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Column, Dialog, DialogProps, IconButton, Text } from "@revolt/ui";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

import { MessageContextMenu } from "@revolt/app";
import { Modals } from "../types";

export function ImageViewerModal(
  props: DialogProps & Modals & { type: "image_viewer" },
) {
  const [ref, setRef] = createSignal<HTMLElement>();

  let panzoom: PanzoomObject;

  const pointers = new Set<number>();
  let tapStart: { x: number; y: number } | undefined,
    lastTap: { x: number; y: number; time: number } | undefined;

  function onPointerDown(e: PointerEvent) {
    if (e.button === 2) return;
    // Let the second finger land anywhere so small images can be pinched
    if (e.target !== ref() && !pointers.size) return;

    pointers.add(e.pointerId);
    tapStart = pointers.size === 1 ? { x: e.clientX, y: e.clientY } : undefined;
    panzoom.handleDown(e);
  }

  function onPointerMove(e: PointerEvent) {
    // Anything past a small wobble is a pan, not a tap
    if (
      tapStart &&
      Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 10
    )
      tapStart = undefined;
    panzoom.handleMove(e);
  }

  function onPointerUp(e: PointerEvent) {
    if (!pointers.delete(e.pointerId)) return;
    panzoom.handleUp(e);

    if (e.type !== "pointerup" || pointers.size || !tapStart) return;

    // One click on desktop, double tap on touch
    if (e.pointerType === "mouse") return toggleZoom(e);

    const now = performance.now();
    if (
      lastTap &&
      now - lastTap.time < 300 &&
      Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40
    ) {
      lastTap = undefined;
      toggleZoom(e);
    } else {
      lastTap = { x: e.clientX, y: e.clientY, time: now };
    }
  }

  // Zoom in on that spot, or back out if already zoomed
  function toggleZoom(e: PointerEvent) {
    if (panzoom.getScale() > 1) {
      panzoom.reset();
      return;
    }

    // zoomToPoint expects the image in the top left, but ours is centred
    const image = ref()!;
    const rect = image.getBoundingClientRect();
    const moved = new DOMMatrix(getComputedStyle(image).transform);
    const x = e.clientX - (rect.left + rect.width / 2 - moved.e);
    const y = e.clientY - (rect.top + rect.height / 2 - moved.f);
    panzoom.zoom(2.5, { focal: { x: x * 2.5, y: y * 2.5 } });
  }

  function onMouseWheel(event: WheelEvent) {
    panzoom.zoom(panzoom.getScale() - event.deltaY / 1000);
  }

  createEffect(
    on(
      () => ref(),
      (ref) => {
        if (ref) {
          const zoom = Panzoom(ref, {
            minScale: 0.1,
            maxScale: 5,
            noBind: true,
          });

          panzoom = zoom;
          const area = ref.parentElement!;

          area.addEventListener("pointerdown", onPointerDown);
          document.addEventListener("pointermove", onPointerMove);
          document.addEventListener("pointerup", onPointerUp);
          document.addEventListener("pointerleave", onPointerUp);
          document.addEventListener("pointercancel", onPointerUp);
          document.addEventListener("wheel", onMouseWheel as never);

          onCleanup(() => {
            area.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("pointercancel", onPointerUp);
            document.removeEventListener("pointermove", onPointerMove);
            document.removeEventListener("pointerup", onPointerUp);
            document.removeEventListener("pointerleave", onPointerUp);
            document.removeEventListener("wheel", onMouseWheel as never);
            pointers.clear();
          });
        }
      },
    ),
  );

  return (
    <Portal mount={document.getElementById("floating")!}>
      <Dialog.Scrim
        dark
        padding={false}
        overflow={false}
        show={props.show}
        onClick={props.onClose}
      >
        <Presence>
          <Show when={props?.show}>
            <Motion.div
              class={css({
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",

                minHeight: 0,
                width: "100%",
                height: "100%",

                paddingInline: "20px",
              })}
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.1 }}
              transition={{
                duration: 0.3,
                easing: [0.17, 0.67, 0.58, 0.98],
              }}
            >
              <Relative>
                <Bar>
                  <Switch fallback={<div />}>
                    <Match when={props.file}>
                      <Card onClick={(e) => e.stopPropagation()}>
                        <Column>
                          <Text class="title">{props.file!.filename}</Text>
                          <Text class="label">
                            {props.file!.humanReadableSize}
                          </Text>
                        </Column>
                      </Card>
                    </Match>
                  </Switch>
                  <Card onClick={(e) => e.stopPropagation()}>
                    <IconButton onPress={() => panzoom?.zoomOut()}>
                      <Symbol>zoom_out</Symbol>
                    </IconButton>
                    <IconButton onPress={() => panzoom?.zoomIn()}>
                      <Symbol>zoom_in</Symbol>
                    </IconButton>
                    <Show when={props.file}>
                      <a
                        target="_blank"
                        href={props.file?.originalUrl}
                        download={props.file?.filename}
                      >
                        <IconButton>
                          <Symbol>download</Symbol>
                        </IconButton>
                      </a>
                    </Show>
                    <Show when={props.embed || props.gif}>
                      <a
                        target="_blank"
                        rel="noreferrer"
                        href={
                          props.originalUrl ||
                          props.embed?.url ||
                          props.gif?.url
                        }
                      >
                        <IconButton>
                          <Symbol>open_in_new</Symbol>
                        </IconButton>
                      </a>
                    </Show>
                    <IconButton onPress={props.onClose}>
                      <Symbol>close</Symbol>
                    </IconButton>
                  </Card>
                </Bar>
              </Relative>
              <Switch>
                <Match when={props.file}>
                  <img
                    class={Image()}
                    data-component="dialog"
                    data-part="media"
                    data-kind="image"
                    use:floating={{
                      contextMenu: () => (
                        <MessageContextMenu file={props.file} />
                      ),
                    }}
                    ref={setRef}
                    style={{
                      "aspect-ratio": `${(props.file!.metadata as { width: number }).width}/${(props.file!.metadata as { height: number }).height}`,
                    }}
                    src={props.file!.originalUrl}
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                  />
                </Match>
                <Match when={props.embed}>
                  <img
                    class={Image()}
                    data-component="dialog"
                    data-part="media"
                    data-kind="image"
                    ref={setRef}
                    use:floating={{
                      contextMenu: () => (
                        <MessageContextMenu file={props.embed} />
                      ),
                    }}
                    style={{
                      "aspect-ratio": `${props.embed!.width}/${props.embed!.height}`,
                    }}
                    src={props.embed!.proxiedURL}
                    onClick={(e) => e.stopPropagation()}
                  />
                </Match>
                <Match when={props.gif}>
                  {(gif) => (
                    <Switch>
                      <Match when={gif().video}>
                        {(video) => (
                          <video
                            class={Video()}
                            data-component="dialog"
                            data-part="media"
                            data-kind="video"
                            ref={setRef}
                            use:floating={{
                              contextMenu: () => (
                                <MessageContextMenu
                                  file={video()}
                                  gif={gif()}
                                />
                              ),
                            }}
                            playsinline
                            loop
                            muted
                            autoplay
                            style={{
                              "aspect-ratio": `${video().width}/${video().height}`,
                            }}
                            src={video().url}
                            onClick={(e) => e.stopPropagation()}
                          />
                        )}
                      </Match>
                      <Match when={gif().image}>
                        {(image) => (
                          <img
                            class={Image()}
                            data-component="dialog"
                            data-part="media"
                            data-kind="image"
                            ref={setRef}
                            use:floating={{
                              contextMenu: () => (
                                <MessageContextMenu
                                  file={image()}
                                  gif={gif()}
                                />
                              ),
                            }}
                            style={{
                              "aspect-ratio": `${image().width}/${image().height}`,
                            }}
                            src={image().url}
                            onClick={(e) => e.stopPropagation()}
                          />
                        )}
                      </Match>
                    </Switch>
                  )}
                </Match>
              </Switch>
              <div />
            </Motion.div>
          </Show>
        </Presence>
      </Dialog.Scrim>
    </Portal>
  );
}

const Image = cva({
  base: {
    minHeight: 0,
    alignSelf: "center",
    objectFit: "contain",

    background: "var(--image-viewer-media-background, rgba(0, 0, 0, 0.6))",
  },
});

const Video = cva({
  base: {
    minHeight: 0,
    alignSelf: "center",
    objectFit: "contain",

    background: "var(--image-viewer-media-background, rgba(0, 0, 0, 0.6))",
  },
});

const Relative = styled("div", {
  base: {
    position: "relative",
  },
});

const Bar = styled("div", {
  base: {
    width: "100%",
    position: "absolute",

    height: "120px",
    flexShrink: 0,

    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
  },
});

const Card = styled("div", {
  base: {
    zIndex: 999,
    display: "flex",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    borderRadius: "var(--borderRadius-lg)",
    background: "var(--md-sys-color-surface)",
    color: "var(--md-sys-color-on-surface)",
  },
});
