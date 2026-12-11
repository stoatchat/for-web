import { Column, IconButton, Symbol } from "@revolt/ui";
import {
  createEffect,
  createSignal,
  JSX,
  mergeProps,
  onCleanup,
  Show,
  splitProps,
} from "solid-js";
import { Portal } from "solid-js/web";
import { cva } from "styled-system/css";

import {
  canAncestorScrollHorizontally,
  computeSwipeVelocity,
  getOutwardSwipeOffset,
  getSignedTranslateX,
  hasTouchActionNone,
  shouldDismissSideSheet,
  shouldStartSideSheetSwipe,
  VELOCITY_SAMPLE_INTERVAL_MS,
} from "./sideSheetSwipe";

type CommonProps = {
  title?: JSX.Element;
  withDivider?: boolean;
  children: JSX.Element;
};

/**
 * Either the flag is omitted/false and the extra props are forbidden,
 * or the flag is true and the extra props are required.
 */
type Flagged<Flag extends string, WhenTrue> =
  | ({ [K in Flag]?: false } & { [K in keyof WhenTrue]?: never })
  | ({ [K in Flag]: true } & WhenTrue);

type CloseButtonProps = Flagged<"withCloseButton", { onClose: () => void }>;
type BackButtonProps = Flagged<"withBackButton", { onBackButton: () => void }>;

type ModalSideSheetProps = CommonProps & {
  variant: "modal";
  type?: "docked" | "detached";
  show: boolean;
  onClose: () => void;
  withCloseButton?: boolean;
} & BackButtonProps;

type StdSideSheetProps = CommonProps & {
  variant: "standard";
} & CloseButtonProps;

type SideSheetProps = ModalSideSheetProps | StdSideSheetProps;

export function SideSheet(props: SideSheetProps) {
  const merged = mergeProps({ variant: "standard" }, props);
  const [local, remote] = splitProps(merged, ["variant"]);

  return (
    <Show
      when={local.variant === "modal"}
      fallback={<SideSheet.Standard {...(remote as StdSideSheetProps)} />}
    >
      <SideSheet.Modal {...(remote as ModalSideSheetProps)} />
    </Show>
  );
}

SideSheet.Modal = (
  props: Omit<ModalSideSheetProps, "variant"> & {
    show: boolean;
    onClose: () => void;
  },
) => {
  const [dragOffset, setDragOffset] = createSignal(0);
  const [dragging, setDragging] = createSignal(false);
  const [isRtl, setIsRtl] = createSignal(false);
  const [sheetWidth, setSheetWidth] = createSignal(400);

  let containerRef: HTMLDivElement | undefined;
  let pointerId: number | undefined;
  let gestureRejected = false;
  let startX = 0;
  let startY = 0;
  let dragOriginX = 0;
  let prevSampleX = 0;
  let prevSampleT = 0;
  let lastSampleX = 0;
  let lastSampleT = 0;
  let clickCleanupTimer: ReturnType<typeof setTimeout> | undefined;

  function clearClickSuppression() {
    clearTimeout(clickCleanupTimer);
    clickCleanupTimer = undefined;
    window.removeEventListener("click", swallowClick, { capture: true });
  }

  function swallowClick(e: MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    clearClickSuppression();
  }

  function armClickSuppression() {
    clearClickSuppression();
    window.addEventListener("click", swallowClick, { capture: true });
    clickCleanupTimer = setTimeout(clearClickSuppression, 0);
  }

  function releaseCapture(id: number | undefined) {
    if (id === undefined || !containerRef) return;
    try {
      if (containerRef.hasPointerCapture(id)) {
        containerRef.releasePointerCapture(id);
      }
    } catch {
      // Ignore if pointer capture is already lost or unsupported
    }
  }

  function resetGesture() {
    releaseCapture(pointerId);
    pointerId = undefined;
    gestureRejected = false;
    setDragging(false);
    setDragOffset(0);
  }

  function onPointerDown(e: PointerEvent) {
    if (!props.show || e.pointerType !== "touch" || !e.isPrimary) return;
    if (!containerRef || hasTouchActionNone(e.target, containerRef)) return;

    resetGesture();
    pointerId = e.pointerId;
    startX = prevSampleX = lastSampleX = e.clientX;
    startY = e.clientY;
    prevSampleT = lastSampleT = e.timeStamp;
    setIsRtl(getComputedStyle(containerRef).direction === "rtl");
  }

  function onPointerMove(e: PointerEvent) {
    if (e.pointerId !== pointerId || gestureRejected || !containerRef) return;

    const rtl = isRtl();

    if (!dragging()) {
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const decision = shouldStartSideSheetSwipe({ dx, dy, isRtl: rtl });

      if (decision === "reject") {
        gestureRejected = true;
        return;
      }
      if (decision === "pending") return;

      if (canAncestorScrollHorizontally(e.target, containerRef, dx)) {
        gestureRejected = true;
        return;
      }

      dragOriginX = e.clientX;
      prevSampleX = lastSampleX = e.clientX;
      prevSampleT = lastSampleT = e.timeStamp;
      setSheetWidth(
        containerRef.getBoundingClientRect().width ||
          containerRef.offsetWidth ||
          400,
      );
      setDragging(true);
      try {
        containerRef.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if synthetic or inactive pointer cannot be captured
      }
      return;
    }

    setDragOffset(getOutwardSwipeOffset(e.clientX - dragOriginX, rtl));

    if (e.timeStamp - lastSampleT >= VELOCITY_SAMPLE_INTERVAL_MS) {
      prevSampleX = lastSampleX;
      prevSampleT = lastSampleT;
      lastSampleX = e.clientX;
      lastSampleT = e.timeStamp;
    }
  }

  function onPointerUp(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;

    const wasDragging = dragging();
    const rtl = isRtl();
    const offset = wasDragging
      ? getOutwardSwipeOffset(e.clientX - dragOriginX, rtl)
      : 0;
    const velocity = wasDragging
      ? computeSwipeVelocity({
          currentX: e.clientX,
          currentTime: e.timeStamp,
          prevX: prevSampleX,
          prevTime: prevSampleT,
          lastTime: lastSampleT,
          isRtl: rtl,
        })
      : 0;
    const width = sheetWidth();

    resetGesture();

    if (!wasDragging) return;
    armClickSuppression();

    if (shouldDismissSideSheet({ offset, width, velocity })) {
      props.onClose();
    }
  }

  function onPointerCancel(e: PointerEvent) {
    if (e.pointerId !== pointerId) return;
    resetGesture();
  }

  createEffect(() => {
    if (!props.show) {
      resetGesture();
    }
  });

  onCleanup(() => {
    resetGesture();
    clearClickSuppression();
  });

  const dragProgress = () =>
    dragging() ? Math.min(1, dragOffset() / sheetWidth()) : undefined;

  const containerStyle = () => {
    if (!dragging()) return undefined;
    const x = getSignedTranslateX(dragOffset(), isRtl());
    return {
      transform: `translateX(${x}px)`,
      transition: "none",
    };
  };

  return (
    <Portal mount={document.getElementById("floating")!}>
      <SideSheet.Scrim
        show={props.show}
        onClose={() => props.onClose()}
        dragProgress={dragProgress()}
      >
        <div
          ref={containerRef}
          role="dialog"
          aria-modal="true"
          data-component="side-sheet"
          data-part="root"
          data-variant="modal"
          data-type={props.type === "detached" ? "detached" : "docked"}
          data-state={props.show ? "open" : "closed"}
          class={`${Container({ variant: "modal", type: props.type, show: props.show })} md-sidesheet`}
          style={containerStyle()}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerCancel}
        >
          <Column minHeight={0} grow>
            <Show when={props.title}>
              <div
                data-component="side-sheet"
                data-part="header"
                class={SideSheetHeader()}
              >
                <Show when={props.withBackButton}>
                  <IconButton
                    data-component="side-sheet"
                    data-part="action"
                    data-action="back"
                    onPress={
                      props.withBackButton ? props.onBackButton : undefined
                    }
                  >
                    <Symbol>arrow_back</Symbol>
                  </IconButton>
                </Show>
                <Show when={props.title}>{props.title}</Show>
                <Show when={props.withCloseButton}>
                  <IconButton
                    data-component="side-sheet"
                    data-part="action"
                    data-action="close"
                    style={{ "margin-inline-start": "auto" }}
                    onPress={props.withCloseButton ? props.onClose : undefined}
                  >
                    <Symbol>close</Symbol>
                  </IconButton>
                </Show>
              </div>
            </Show>
            <div
              data-component="side-sheet"
              data-part="content"
              class={SideSheetContent()}
            >
              {props.children}
            </div>
          </Column>
        </div>
      </SideSheet.Scrim>
    </Portal>
  );
};

SideSheet.Standard = (props: Omit<StdSideSheetProps, "variant">) => (
  <aside
    data-component="side-sheet"
    data-part="root"
    data-variant="standard"
    class={`${Container({ variant: "standard" })} md-sidesheet`}
  >
    <Column minHeight={0} grow>
      <Show when={props.title}>
        <div
          data-component="side-sheet"
          data-part="header"
          class={SideSheetHeader()}
        >
          <Show when={props.title}>{props.title}</Show>
          <Show when={props.withCloseButton}>
            <IconButton
              data-component="side-sheet"
              data-part="action"
              data-action="close"
              style={{ "margin-inline-start": "auto" }}
              onPress={props.withCloseButton ? props.onClose : undefined}
            >
              <Symbol>close</Symbol>
            </IconButton>
          </Show>
        </div>
      </Show>
      <div
        data-component="side-sheet"
        data-part="content"
        class={SideSheetContent()}
      >
        {props.children}
      </div>
    </Column>
  </aside>
);

SideSheet.Scrim = (props: {
  show: boolean;
  onClose: () => void;
  dragProgress?: number;
  children: JSX.Element;
}) => {
  const scrimStyle = () => {
    if (!props.show || props.dragProgress === undefined) return undefined;
    const alpha = 0.32 * (1 - props.dragProgress);
    return {
      "--_side-sheet-scrim": `rgba(from var(--md-sys-color-scrim) r g b / ${alpha})`,
      transition: "none",
    };
  };

  return (
    <div
      data-component="side-sheet"
      data-part="scrim"
      data-state={props.show ? "open" : "closed"}
      class={`${Scrim({ show: props.show })} md-sidesheet-scrim`}
      style={scrimStyle()}
      inert={!props.show}
      // eslint-disable-next-line solid/reactivity
      onClick={props.onClose}
    >
      <div
        data-component="side-sheet"
        data-part="scrim-surface"
        class={ScrimSurface({ show: props.show })}
      >
        {props.children}
      </div>
    </div>
  );
};

const Scrim = cva({
  base: {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    position: "fixed",
    zIndex: "100", // The scrim doesn't need to be that high on the z axis
    maxHeight: "100%",
    overflow: "hidden",
    paddingTop: "var(--inset-top)",
    paddingInline: "var(--inset-left) var(--inset-right)",
    paddingBottom: "max(var(--inset-bottom), env(keyboard-inset-height, 0px))",

    backgroundColor: "var(--_side-sheet-scrim)",
    transition: "background-color var(--transitions-fast)",
    "--_side-sheet-scrim":
      "var(--side-sheet-scrim, rgba(from var(--md-sys-color-scrim) r g b / 0.32))",
  },
  variants: {
    show: {
      false: {
        pointerEvents: "none",
        backgroundColor: "transparent",
      },
    },
  },
  defaultVariants: {
    show: true,
  },
});

const ScrimSurface = cva({
  base: {
    width: "100%",
    height: "100%",
    display: "grid",
    userSelect: "none",
    gridTemplateColumns: "1fr var(--side-sheet-width, 400px)",
    pointerEvents: "all",
  },
  variants: {
    show: {
      false: {
        pointerEvents: "none",
      },
    },
  },
  defaultVariants: {
    show: true,
  },
});

const Container = cva({
  base: {
    height: "100%",
    width: "100%",
    maxWidth: "var(--side-sheet-width, 400px)",
    minHeight: 0,
    gridArea: "1 / 2",
    display: "flex",
    flexDirection: "column",
    color: "var(--side-sheet-foreground, var(--md-sys-color-on-surface))",
    paddingInline: "var(--side-sheet-padding, 24px)",
    "--sidesheet-offset": "100%",
    _rtl: {
      "--sidesheet-offset": "-100%",
    },
    translate: "0",
    _motionSafe: {
      transition:
        "translate var(--transitions-medium), transform var(--transitions-medium)",
      // Only needed for the first render; later show/hide transitions
      // are driven by the `show` variant below.
      _starting: {
        translate: "var(--sidesheet-offset)",
      },
    },
  },
  variants: {
    variant: {
      modal: {
        backgroundColor:
          "var(--side-sheet-background, var(--md-sys-color-surface-container-low))",
        boxShadow: "var(--side-sheet-shadow, var(--md-sys-elevation-1))",
        touchAction: "pan-y",
      },
      standard: {
        backgroundColor:
          "var(--side-sheet-background, var(--md-sys-color-surface))",
        borderInlineStart:
          "1px solid var(--side-sheet-border-color, var(--md-sys-color-outline))",
      },
    },
    type: {
      docked: {},
      detached: {},
    },
    show: {
      false: {},
    },
  },
  compoundVariants: [
    {
      variant: "modal",
      type: "docked",
      css: {
        borderStartStartRadius:
          "var(--side-sheet-radius, var(--borderRadius-lg))",
        borderEndStartRadius:
          "var(--side-sheet-radius, var(--borderRadius-lg))",
      },
    },
    {
      variant: "modal",
      type: "detached",
      css: {
        borderRadius: "var(--side-sheet-radius, var(--borderRadius-lg))",
        height: "calc(100% - 2rem)",
        translate: "-2rem",
        margin: "1rem",
      },
    },
    {
      variant: "modal",
      show: false,
      css: {
        translate: "var(--sidesheet-offset)",
      },
    },
  ],
  defaultVariants: {
    variant: "standard",
    type: "docked",
    show: true,
  },
});

const SideSheetHeader = cva({
  base: {
    height: "var(--side-sheet-header-height, 4.75rem)",
    width: "100%",
    display: "flex",
    gap: "0.75rem",
    alignItems: "center",
    flexShrink: 0,
  },
});

const SideSheetContent = cva({
  base: {
    overflowY: "auto",
    minHeight: "0",
    scrollbarWidth: "none",
  },
});
