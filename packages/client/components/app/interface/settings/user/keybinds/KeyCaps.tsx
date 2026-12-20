import { For } from "solid-js";
import { styled } from "styled-system/jsx";

import { useDevice } from "@revolt/common";
import { formatKeys } from "@revolt/keybinds";

/**
 * A sequence drawn as keycaps, no + needed since each key has its own cap
 */
export function KeyCaps(props: {
  sequence: (string | RegExp)[];
  codes?: string[];
}) {
  const { isMac } = useDevice();

  return (
    <Keys>
      <For each={formatKeys(props.sequence, isMac, props.codes)}>
        {(key) => <Kbd symbol={SYMBOLS.has(key)}>{key}</Kbd>}
      </For>
    </Keys>
  );
}

// these render small next to letters in most fonts
const SYMBOLS = new Set(["⌃", "⌥", "⇧", "⌘", "↑", "↓", "←", "→"]);

/** Row of keycaps */
const Keys = styled("span", {
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
  },
});

// same look as the keys in the quick switcher
const Kbd = styled("kbd", {
  base: {
    fontFamily: "inherit",
    // fixed size so the bigger symbols don't make their caps taller
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    boxSizing: "border-box",
    height: "24px",
    minWidth: "24px",
    padding: "0 6px",
    borderRadius: "var(--borderRadius-sm)",
    background: "var(--md-sys-color-surface-container-highest)",
    color: "var(--md-sys-color-on-surface)",
    boxShadow: "inset 0 -1px 0 var(--md-sys-color-outline-variant)",
  },
  variants: {
    symbol: {
      true: { fontSize: "1.2em", lineHeight: 1, fontWeight: 600 },
    },
  },
});
