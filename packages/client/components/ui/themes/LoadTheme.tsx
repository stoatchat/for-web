import { createEffect, createMemo, createSignal, onCleanup } from "solid-js";

import { useClientLifecycle } from "@revolt/client";
import { State } from "@revolt/client/Controller";
import { useState } from "@revolt/state";

import {
  BUILTIN_PRESETS,
  createMaterialColourVariables,
  createMduiColourTriplets,
  createStoatWebVariables,
  getEnabledPresetRules,
} from ".";
import { SlideState } from "../components/navigation/SlideDrawer";
import { CustomCss } from "./CustomCss";
import { Masks } from "./Masks";
import { FONTS, MONOSPACE_FONTS } from "./fonts";
import { legacyThemeUnsetShim } from "./legacyThemeGeneratorCode";

/**
 * App shell surface colours, matching those in Interface.tsx
 */
const APP_BACKGROUND =
  "var(--app-background, var(--md-sys-color-surface-container-high))";
const APP_CONTENT_BACKGROUND =
  "var(--app-content-background, var(--md-sys-color-surface-container-low))";
const APP_CONTENT_INSET_BACKGROUND =
  "var(--app-content-inset-background, var(--md-sys-color-surface-container-lowest))";

/**
 * Component for loading theme variables into root
 *
 * Variables are written to an unlayered `:root` rule in a style element rather
 * than as inline styles, so that custom CSS placed after it can override them.
 */
export function LoadTheme() {
  const state = useState();
  const { lifecycle } = useClientLifecycle();

  const themeStyle = document.createElement("style");
  themeStyle.id = "stoat-theme";
  document.head.appendChild(themeStyle);
  onCleanup(() => themeStyle.remove());

  const [background, setBackground] = createSignal<string>();

  const bannerShown = createMemo(() =>
    [
      State.Connecting,
      State.Disconnected,
      State.Reconnecting,
      State.Offline,
    ].includes(lifecycle.state()),
  );

  const getCssProps = createMemo(() => {
    const activeTheme = state.theme.activeTheme;
    const enabledPresets = state.theme.enabledPresets;

    return {
      // create unset variables to indicate where colours need replacing
      ...Object.keys(legacyThemeUnsetShim().colours).reduce(
        (d, k) => ({
          ...d,
          [`--colours-${k}`]: k.includes("background")
            ? "var(--unset-bg)"
            : "var(--unset-fg)",
        }),
        {},
      ),
      // mount Stoat for Web variables
      ...createStoatWebVariables(activeTheme),
      // mount --md-sys-color variables
      ...createMaterialColourVariables(activeTheme, "--md-sys-color-"),
      // mount --mdui-color triplet variables
      ...createMduiColourTriplets(activeTheme, "--mdui-color-"),
      // apply enabled built-in presets in registry order
      ...BUILTIN_PRESETS.filter((preset) =>
        enabledPresets.includes(preset.id),
      ).reduce((vars, preset) => ({ ...vars, ...preset.variables }), {}),
    };
  });

  //Load fonts
  createEffect(() => {
    FONTS[state.theme.interfaceFont].load();
    MONOSPACE_FONTS[state.theme.monospaceFont].load();
  });

  createEffect(() => {
    const declarations = Object.entries(getCssProps())
      .map(([key, value]) => `${key}:${value};`)
      .join("");

    const colorScheme = state.theme.activeTheme.darkMode ? "dark" : "light";
    const bg = background();

    themeStyle.textContent =
      `:root{${declarations}color-scheme:${colorScheme};` +
      (bg ? `background:${bg};}body{background:${bg};}` : "}") +
      getEnabledPresetRules(state.theme.enabledPresets);
  });

  //Expose light/dark to custom CSS as :root[data-theme-mode="light|dark"]
  createEffect(() => {
    document.documentElement.dataset.themeMode = state.theme.activeTheme
      .darkMode
      ? "dark"
      : "light";
  });
  onCleanup(() => delete document.documentElement.dataset.themeMode);

  //Set PWA theme color
  let settledShown = false;
  createEffect(() => {
    const states = [state.appDrawer()?.state, state.diagDrawer()?.state];
    const moving = states.includes(SlideState.MOVING);
    const shown = states.some(
      (s) => s === SlideState.SHOWN || s === SlideState.SHOWING,
    );

    // Switch as soon as a drawer starts moving, a swipe heads to the other side
    const drawerShown = moving ? !settledShown : shown;
    if (!moving) settledShown = shown;

    const color =
      getCssProps()[
        bannerShown()
          ? "--md-sys-color-primary-container"
          : drawerShown
            ? "--md-sys-color-surface-container-low"
            : "--md-sys-color-surface-container-high"
      ];

    for (const meta of document.head.querySelectorAll("meta[name=theme-color]"))
      (meta as HTMLMetaElement).content = color;

    // Shows behind the status bar and home indicator, so match the app's top
    // and bottom edges (the chat when open, otherwise the sidebar), using the
    // same variables as those surfaces so custom CSS overrides carry through
    const top = drawerShown ? APP_CONTENT_BACKGROUND : APP_BACKGROUND;
    const bottom = drawerShown ? APP_CONTENT_INSET_BACKGROUND : APP_BACKGROUND;
    // iOS takes the status bar from the background colour, gradients don't count
    setBackground(`linear-gradient(${top} 50%, ${bottom} 50%) ${top}`);
  });

  return (
    <>
      <Masks />
      <CustomCss />
    </>
  );
}
