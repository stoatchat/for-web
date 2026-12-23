/**
 * Built-in theme presets that can be enabled independently.
 *
 * Each preset is a pure map of CSS variables written into the base `:root`
 * rule, before any user CSS, so custom CSS always wins.
 */
export interface BuiltinThemePreset {
  /** Stable id stored in the theme state */
  id: string;
  /** Display name */
  name: string;
  /** Short explanation shown under the toggle */
  description: string;
  /** CSS variables applied when the preset is enabled */
  variables: Record<string, string>;
  /** Optional CSS rules applied when the preset is enabled */
  css?: string;
}

export const BUILTIN_PRESETS: BuiltinThemePreset[] = [
  {
    id: "tinted-backgrounds",
    name: "Tinted Backgrounds",
    description:
      "Blend your accent colour into the app background and sidebar.",
    variables: {
      "--app-background":
        "color-mix(in srgb, var(--md-sys-color-surface-container-high) 85%, var(--md-sys-color-primary) 15%)",
      "--app-content-background":
        "color-mix(in srgb, var(--md-sys-color-surface-container-low) 88%, var(--md-sys-color-primary) 12%)",
      "--app-content-inset-background":
        "color-mix(in srgb, var(--md-sys-color-surface-container-lowest) 88%, var(--md-sys-color-primary) 12%)",
      "--channel-list-background": "var(--app-content-background)",
    },
  },
  {
    id: "transparent-backgrounds",
    name: "Transparent Backgrounds",
    description:
      "Make app surfaces fully transparent so a background image set through --app-background in Custom CSS shows through.",
    variables: {
      "--app-background": "transparent",
      "--app-content-background": "transparent",
      "--app-content-inset-background": "transparent",
      "--channel-list-background": "transparent",
      "--message-hover-background": "transparent",
      "--message-toolbar-background": "transparent",
      "--user-card-background": "transparent",
      "--app-background-blur": "16px",
    },
    css: `
      [data-component="channel"][data-part] {
        background: transparent;
      }
      [data-component="message"][data-part="root"]:hover,
      [data-component="user-card"][data-part="root"],
      [data-component="channel-list"][data-part="root"],
      [data-component="channel"][data-part="sidebar"] {
        -webkit-backdrop-filter: blur(var(--app-background-blur, 0px));
        backdrop-filter: blur(var(--app-background-blur, 0px));
      }
    `,
  },
];

export const BUILTIN_PRESET_IDS = BUILTIN_PRESETS.map((preset) => preset.id);

/** Concatenate the CSS rules of all enabled presets in registry order. */
export function getEnabledPresetRules(enabledPresets: string[]): string {
  return BUILTIN_PRESETS.filter((preset) => enabledPresets.includes(preset.id))
    .map((preset) => preset.css ?? "")
    .join("\n");
}
