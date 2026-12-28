import { createEffect, createSignal, on, onCleanup, onMount } from "solid-js";

import { useLingui } from "@lingui/solid/macro";

import { useClientLifecycle } from "@revolt/client";
import { useModals } from "@revolt/modal";
import { State, useState } from "@revolt/state";

import { useSnackbar } from "../components/design/Snackbar";
import { clearStarts, isAppUsable, recordStart } from "./customCssGuard";

/**
 * URL search parameter which disables custom CSS for this page load
 */
const SAFE_MODE_PARAM = "safe";

/**
 * Whether the client was loaded in safe mode (`?safe`)
 *
 * Read once at startup since the router drops the query string on navigation.
 */
export const isSafeMode = new URLSearchParams(window.location.search).has(
  SAFE_MODE_PARAM,
);

/**
 * Reload the client without the safe mode parameter
 *
 * Pending changes are written first, so a custom CSS fix made just before
 * exiting isn't lost to the delayed disk write.
 * @param state Global state
 */
export async function exitSafeMode(state: State) {
  await state.flush();

  const url = new URL(window.location.href);
  url.searchParams.delete(SAFE_MODE_PARAM);
  window.location.replace(url);
}

/**
 * Time between checks, gives animations in the CSS a chance to finish
 */
const CHECK_INTERVAL_MS = 1000;

/**
 * Checks in a row that have to fail before custom CSS is turned off
 */
const MAX_FAILED_CHECKS = 3;

/**
 * Injects the user's custom CSS as the last stylesheet in the document
 *
 * The CSS is deliberately not placed in any cascade layer so that it takes
 * precedence over all of the app's layered styles without !important.
 * Nothing is injected in safe mode.
 *
 * Custom CSS is turned off again if it breaks the app. Not everyone can reach
 * `?safe`, as the desktop app and PWAs have no address bar.
 */
export function CustomCss() {
  const state = useState();
  const snackbar = useSnackbar();
  const { lifecycle } = useClientLifecycle();
  const { isOpen } = useModals();
  const { t } = useLingui();

  if (isSafeMode) {
    onMount(() =>
      snackbar.show({
        message: t`Safe mode is on, custom CSS is disabled`,
        action: t`Exit`,
        onAction: () => exitSafeMode(state),
        closeable: true,
        autoCloseDelay: 15000,
      }),
    );

    return null;
  }

  const style = document.createElement("style");
  style.id = "stoat-custom-css";
  document.head.appendChild(style);
  onCleanup(() => style.remove());

  const css = () => (state.theme.customCssEnabled ? state.theme.customCss : "");

  // held back until the start is recorded
  const [recorded, setRecorded] = createSignal(false);

  createEffect(() => {
    if (!css() || recorded()) return;

    recordStart().then((isRestarting) => {
      if (isRestarting)
        turnOff(
          t`Custom CSS was turned off because the app was restarted several times in a row`,
        );
      setRecorded(true);
    });
  });

  createEffect(() => {
    style.textContent = recorded() ? css() : "";
  });

  let timer: ReturnType<typeof setTimeout>;
  onCleanup(() => clearTimeout(timer));

  /**
   * Turn custom CSS off if the app stays unusable with it
   * @param failed Checks that have failed so far
   */
  function check(failed = 0) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      // animations are paused in the background, so a theme that fades in would
      // look broken
      if (document.hidden) return check(failed);
      if (!css() || isAppUsable()) return;
      if (failed + 1 < MAX_FAILED_CHECKS) return check(failed + 1);

      // only blame the CSS if the app is fine without it
      style.disabled = true;
      const isAtFault = isAppUsable();
      style.disabled = false;

      if (isAtFault)
        turnOff(t`Custom CSS was turned off because it was hiding the app`);
    }, CHECK_INTERVAL_MS);
  }

  createEffect(
    on([css, lifecycle.loadedOnce, () => isOpen("settings")], () => check()),
  );
  // also fires once anything the CSS imports has loaded
  style.addEventListener("load", () => check());

  /**
   * Turn custom CSS off and tell the user why
   */
  function turnOff(message: string) {
    state.theme.toggleCustomCss();

    // the desktop app may be about to reload, so write this now and only forget
    // the starts once it's saved
    state.flush().then(clearStarts);

    snackbar.show({
      message,
      action: t`Turn back on`,
      onAction: () => {
        if (!state.theme.customCssEnabled) state.theme.toggleCustomCss();
      },
      closeOnAction: true,
      closeable: true,
      autoCloseDelay: 15000,
    });
  }

  return null;
}
