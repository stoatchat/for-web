import { createEffect, onCleanup, onMount } from "solid-js";

import { useLingui } from "@lingui/solid/macro";

import { State, useState } from "@revolt/state";

import { useSnackbar } from "../components/design/Snackbar";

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
 * Injects the user's custom CSS as the last stylesheet in the document
 *
 * The CSS is deliberately not placed in any cascade layer so that it takes
 * precedence over all of the app's layered styles without !important.
 * Nothing is injected in safe mode.
 */
export function CustomCss() {
  const state = useState();
  const snackbar = useSnackbar();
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

  createEffect(() => {
    style.textContent = state.theme.customCssEnabled
      ? state.theme.customCss
      : "";
  });

  return null;
}
