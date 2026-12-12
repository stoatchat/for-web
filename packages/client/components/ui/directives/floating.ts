import { useDevice } from "@revolt/common";
import {
  type Accessor,
  type JSX,
  createEffect,
  createSignal,
  on,
  onCleanup,
  untrack,
} from "solid-js";

import { addLongPressListener } from "./longPress";

type Props = JSX.Directives["floating"] & object;

export type FloatingElement = {
  config: () => Props;
  element: HTMLElement;
  hide: () => void;
  show: Accessor<Props | undefined>;
};

const [floatingElements, setFloatingElements] = createSignal<FloatingElement[]>(
  [],
);

export { floatingElements };

/**
 * Register a new floating element
 * Must be called inside a reactive owner, it is tracked until disposed
 * @param element element
 */
export function registerFloatingElement(element: FloatingElement) {
  createEffect(() => {
    if (!element.show()) return;

    untrack(() => {
      if (!floatingElements().includes(element)) {
        setFloatingElements((elements) => [...elements, element]);
      }
    });
  });
}

/**
 * Un register floating element
 * @param element DOM Element
 */
export function unregisterFloatingElement(element: HTMLElement) {
  if (!untrack(floatingElements).some((entry) => entry.element === element)) {
    return;
  }

  const removed: FloatingElement[] = [];
  setFloatingElements((elements) =>
    elements.filter((entry) => {
      if (entry.element !== element) return true;
      removed.push(entry);
      return false;
    }),
  );

  // SolidJS <For> can keep stale snapshots of this list, so empty it out to make sure it no longer pins the detached elements
  for (const entry of removed) {
    entry.config = () => ({}) as Props;
    entry.show = () => undefined;
    entry.hide = () => {};
    entry.element = null!;
  }
}

/**
 * Add floating elements
 * @param element Element
 * @param accessor Parameters
 */
export function floating(element: HTMLElement, accessor: Accessor<Props>) {
  if (!accessor()) return;

  const { isIOSTouch } = useDevice();

  const [show, setShow] = createSignal<Props | undefined>();
  // DEBUG: createEffect(() => console.info("show:", show()));

  registerFloatingElement({
    config: accessor,
    element,
    show,
    /**
     * Hide the element
     */
    hide() {
      setShow(undefined);
    },
  });

  /**
   * Trigger a floating element
   */
  function trigger(
    target: keyof Props,
    desiredState?: boolean,
    pointerType?: string,
  ) {
    const current = show();
    const config = accessor();

    if (target === "userCard" && config.userCard) {
      if (current?.userCard) {
        setShow(undefined);
      } else if (!current) {
        setShow({ userCard: config.userCard });
      } else {
        setShow(undefined);
        setShow({ userCard: config.userCard });
      }
    }

    if (target === "tooltip" && config.tooltip) {
      if (current?.tooltip) {
        if (desiredState !== true) {
          setShow(undefined);
        }
      } else if (!current) {
        if (desiredState !== false) {
          setShow({ tooltip: config.tooltip });
        }
      }
    }

    if (target === "contextMenu" && config.contextMenu) {
      const state = {
        contextMenu: config.contextMenu,
        contextMenuPointerType: pointerType,
      };

      if (current?.contextMenu) {
        setShow(undefined);
      } else if (!current) {
        setShow(state);
      } else {
        setShow(undefined);
        setShow(state);
      }
    }
  }

  /**
   * Handle click events
   */
  function onClick() {
    // TODO: handle shift+click for mention
    trigger("userCard");
  }

  /**
   * Handle context menu click
   */
  function onContextMenu(event: Event) {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    trigger(
      "contextMenu",
      undefined,
      event instanceof PointerEvent ? event.pointerType : undefined,
    );
  }

  /**
   * Handle pointer entering
   *
   * Touch is ignored, iOS sends a compatibility mouseenter after a tap
   * that never gets a matching mouseleave, leaving the tooltip stuck open
   */
  function onPointerEnter(event: PointerEvent) {
    if (event.pointerType !== "touch") trigger("tooltip", true);
  }

  /**
   * Handle pointer leaving
   */
  function onPointerLeave(event: PointerEvent) {
    // Touch leaves on lift, long press tooltips stay until the next tap instead
    if (event.pointerType !== "touch") trigger("tooltip", false);
  }

  let touchActive = false;

  function onTouchDown(event: PointerEvent) {
    if (event.pointerType === "touch") touchActive = true;
  }

  function onTouchEnd() {
    touchActive = false;
  }

  /**
   * Show the tooltip from a long press and hide it on the next tap anywhere
   */
  function showFromLongPress() {
    trigger("tooltip", true);
    document.addEventListener("pointerdown", dismissLongPress, true);
  }

  function dismissLongPress() {
    trigger("tooltip", false);
    document.removeEventListener("pointerdown", dismissLongPress, true);
  }

  /**
   * Android fires a native contextmenu on long press, keep it from reaching the parent
   */
  function onTouchContextMenu(event: Event) {
    const fromTouch =
      touchActive || (event as PointerEvent).pointerType === "touch";
    if (!fromTouch) return;

    event.preventDefault();
    event.stopPropagation();
    showFromLongPress();
  }

  createEffect(
    on(
      () => accessor().userCard,
      (userCard) => {
        if (userCard) {
          element.style.cursor = "pointer";
          element.style.userSelect = "none";
          element.addEventListener("click", onClick);

          onCleanup(() => element.removeEventListener("click", onClick));
        }
      },
    ),
  );

  createEffect(
    on(
      () => accessor().tooltip,
      (tooltip) => {
        if (tooltip) {
          element.ariaLabel =
            typeof tooltip.content === "string"
              ? tooltip.content
              : tooltip!.aria!;

          element.addEventListener("pointerenter", onPointerEnter);
          element.addEventListener("pointerleave", onPointerLeave);

          onCleanup(() => {
            element.removeEventListener("pointerenter", onPointerEnter);
            element.removeEventListener("pointerleave", onPointerLeave);
          });

          if (tooltip.longPress) {
            element.addEventListener("pointerdown", onTouchDown);
            element.addEventListener("pointerup", onTouchEnd);
            element.addEventListener("pointercancel", onTouchEnd);
            element.addEventListener("contextmenu", onTouchContextMenu);
            onCleanup(addLongPressListener(element, showFromLongPress));

            onCleanup(() => {
              element.removeEventListener("pointerdown", onTouchDown);
              element.removeEventListener("pointerup", onTouchEnd);
              element.removeEventListener("pointercancel", onTouchEnd);
              element.removeEventListener("contextmenu", onTouchContextMenu);
              document.removeEventListener(
                "pointerdown",
                dismissLongPress,
                true,
              );
            });
          }
        }
      },
    ),
  );

  createEffect(
    on(
      () => accessor().contextMenu,
      (contextMenu) => {
        if (contextMenu) {
          const handler = accessor().contextMenuHandler ?? "contextmenu";

          element.addEventListener(handler, onContextMenu);
          onCleanup(() => element.removeEventListener(handler, onContextMenu));

          // iOS Safari never fires contextmenu for touch, so emulate it with a long press
          if (handler === "contextmenu" && isIOSTouch) {
            onCleanup(addLongPressListener(element, onContextMenu));
          }
        }
      },
    ),
  );

  onCleanup(() => unregisterFloatingElement(element));
}
