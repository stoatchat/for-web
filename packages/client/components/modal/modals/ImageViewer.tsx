import {
  For,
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

  // Gallery mode: `images` is every photo of a post, `index` the one shown
  const [index, setIndex] = createSignal(props.index ?? 0);
  const current = () => (props.images ? props.images[index()] : props.embed);

  /** Ask January for the untouched image (older builds ignore the flag) */
  const originalSrc = (url?: string) =>
    url?.includes("/proxy?url=") ? `${url}&original=1` : url;

  function pick(i: number) {
    setIndex(i);
    panzoom?.reset({ animate: false });
  }

  function go(delta: number) {
    const count = props.images?.length ?? 0;
    if (count > 1) pick((index() + delta + count) % count);
  }

  let swipeStart: { x: number; y: number } | undefined;

  function onSwipeEnd(e: PointerEvent) {
    const start = swipeStart;
    swipeStart = undefined;
    if (!start || !props.images || (panzoom?.getScale() ?? 1) > 1.05) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      go(dx < 0 ? 1 : -1);
    }
  }

  function onKey(e: KeyboardEvent) {
    if (!props.images) return;
    if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "ArrowRight") go(1);
  }

  document.addEventListener("keydown", onKey);
  document.addEventListener("pointerup", onSwipeEnd);
  onCleanup(() => {
    document.removeEventListener("keydown", onKey);
    document.removeEventListener("pointerup", onSwipeEnd);
  });

  /** Save the shown embed image, untouched where January allows it */
  async function downloadCurrent() {
    const image = current();
    const href = originalSrc(image?.proxiedURL);
    if (!image || !href) return;
    try {
      const res = await fetch(href);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const ext =
        (blob.type.split("/")[1] ?? "")
          .split(";")[0]
          .replace(/[^a-z0-9]/gi, "")
          .replace("jpeg", "jpg") || "jpg";
      const base =
        (image.url.split("?")[0].split("/").pop() ?? "")
          .replace(/\.[A-Za-z0-9]{1,5}$/, "")
          .replace(/[^A-Za-z0-9._-]/g, "_")
          .slice(0, 60) || "image";
      const name = `${base}.${ext}`;
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    } catch {
      window.open(href, "_blank", "noopener");
    }
  }

  function onPointerDown(e: PointerEvent) {
    if (e.button !== 2) {
      swipeStart = { x: e.clientX, y: e.clientY };
      panzoom.handleDown(e);
      return;
    }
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

          ref.addEventListener("pointerdown", onPointerDown);
          document.addEventListener("pointermove", panzoom.handleMove);
          document.addEventListener("pointerup", panzoom.handleUp);
          document.addEventListener("pointerleave", panzoom.handleUp);
          document.addEventListener("pointercancel", panzoom.handleUp);
          document.addEventListener("wheel", onMouseWheel as never);

          onCleanup(() => {
            ref.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("pointercancel", panzoom.handleUp);
            document.removeEventListener("pointermove", panzoom.handleMove);
            document.removeEventListener("pointerup", panzoom.handleUp);
            document.removeEventListener("pointerleave", panzoom.handleUp);
            document.removeEventListener("wheel", onMouseWheel as never);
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
                  <Switch
                    fallback={
                      <Show when={props.images} fallback={<div />}>
                        <Card onClick={(e) => e.stopPropagation()}>
                          <Text class="label">
                            {index() + 1} / {props.images!.length}
                          </Text>
                        </Card>
                      </Show>
                    }
                  >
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
                    <Show when={!props.file && current()}>
                      <IconButton onPress={downloadCurrent}>
                        <Symbol>download</Symbol>
                      </IconButton>
                    </Show>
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
                    <Show when={current() || props.gif}>
                      <a
                        target="_blank"
                        rel="noreferrer"
                        href={
                          props.originalUrl || current()?.url || props.gif?.url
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
                <Match when={current()}>
                  <img
                    class={Image()}
                    data-component="dialog"
                    data-part="media"
                    data-kind="image"
                    ref={setRef}
                    use:floating={{
                      contextMenu: () => (
                        <MessageContextMenu file={current()} />
                      ),
                    }}
                    style={{
                      "aspect-ratio": `${current()!.width}/${current()!.height}`,
                      width: `min(100%, calc((100vh - ${props.images ? 230 : 150}px) * ${current()!.width / current()!.height}))`,
                    }}
                    src={originalSrc(current()!.proxiedURL)}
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
              <Show when={props.images} fallback={<div />}>
                <Thumbs onClick={(e) => e.stopPropagation()}>
                  <For each={props.images}>
                    {(image, i) => (
                      <img
                        src={image.proxiedURL}
                        loading="lazy"
                        draggable={false}
                        onClick={() => pick(i())}
                        style={{
                          opacity: i() === index() ? 1 : 0.55,
                          outline:
                            i() === index()
                              ? "2px solid var(--md-sys-color-primary)"
                              : "none",
                        }}
                      />
                    )}
                  </For>
                </Thumbs>
                <Arrow
                  style={{ left: "8px" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <IconButton onPress={() => go(-1)}>
                    <Symbol>chevron_left</Symbol>
                  </IconButton>
                </Arrow>
                <Arrow
                  style={{ right: "8px" }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <IconButton onPress={() => go(1)}>
                    <Symbol>chevron_right</Symbol>
                  </IconButton>
                </Arrow>
              </Show>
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

const Thumbs = styled("div", {
  base: {
    zIndex: 999,
    alignSelf: "center",
    maxWidth: "100%",
    display: "flex",
    gap: "6px",
    padding: "8px",
    overflowX: "auto",
    justifyContent: "safe center",
    borderRadius: "var(--borderRadius-lg)",
    background: "rgba(0, 0, 0, 0.5)",

    "& img": {
      flexShrink: 0,
      width: "64px",
      height: "64px",
      objectFit: "cover",
      borderRadius: "var(--borderRadius-md)",
      cursor: "pointer",
    },
  },
});

const Arrow = styled("div", {
  base: {
    position: "fixed",
    top: "50%",
    transform: "translateY(-50%)",
    zIndex: 999,
    display: "flex",
    borderRadius: "var(--borderRadius-lg)",
    background: "var(--md-sys-color-surface)",
    color: "var(--md-sys-color-on-surface)",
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
