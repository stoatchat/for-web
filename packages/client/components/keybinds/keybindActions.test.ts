import { describe, expect, test } from "vitest";

import {
  findConflicts,
  formatKeys,
  formatSequence,
  KeybindAction,
  matchesSequence,
  sameSequence,
  sequenceHasKey,
} from "./keybindActions";

const key = (key: string, mods: Partial<KeyboardEvent> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  shiftKey: false,
  ...mods,
});

describe("keybinds", () => {
  test("an empty sequence never matches", () => {
    expect(matchesSequence([], key("a"))).toBe(false);
  });

  test("shifted letters still match their lower case key", () => {
    expect(
      matchesSequence(
        ["Alt", "Shift", "m"],
        key("M", { altKey: true, shiftKey: true }),
      ),
    ).toBe(true);
  });

  test("a lone modifier is part of its own sequence", () => {
    expect(sequenceHasKey(["Control"], "Control")).toBe(true);
    expect(sequenceHasKey(["Control"], "k")).toBe(false);
    expect(sequenceHasKey(["Control", "`"], "`")).toBe(true);
  });

  test("formats sequences for display", () => {
    expect(formatSequence(["Alt", "Shift", "m"], false)).toBe(
      "Alt + Shift + M",
    );
    expect(formatSequence(["Control", "Shift", "d"], true)).toBe("⌃⇧D");
    // Apple's modifier order, whatever order they were pressed in
    expect(formatSequence(["Meta", "Shift", "Alt", "Control", "k"], true)).toBe(
      "⌃⌥⇧⌘K",
    );
    expect(formatSequence([" "], false)).toBe("Space");
    expect(formatSequence(["Alt", "ArrowUp"], false)).toBe("Alt + ↑");
    // Option changes the typed character on Mac, the code has the real key
    expect(
      formatKeys(["Shift", "Alt", "∂"], true, ["Shift", "Alt", "KeyD"]),
    ).toEqual(["⌥", "⇧", "D"]);
    expect(formatKeys(["Alt", "1"], false, ["Alt", "Digit1"])).toEqual([
      "Alt",
      "1",
    ]);
    // other layouts type the key's own letter, e.g. A on AZERTY is KeyQ
    expect(formatKeys(["Control", "a"], false, ["Control", "KeyQ"])).toEqual([
      "Ctrl",
      "A",
    ]);
    expect(formatKeys(["Control", "a"], true, ["Control", "KeyQ"])).toEqual([
      "⌃",
      "A",
    ]);
    // codes that don't line up are ignored
    expect(formatKeys(["Alt", "∂"], true, ["KeyD"])).toEqual(["⌥", "∂"]);
    expect(formatKeys(["Control", "Shift", "m"], false)).toEqual([
      "Ctrl",
      "Shift",
      "M",
    ]);
  });

  test("sequences match regardless of order but not when unbound", () => {
    expect(sameSequence(["Shift", "Alt", "m"], ["Alt", "Shift", "m"])).toBe(
      true,
    );
    expect(sameSequence(["Alt", "m"], ["Alt", "Shift", "m"])).toBe(false);
    expect(sameSequence([], [])).toBe(false);
  });

  test("finds other actions bound to the same keys", () => {
    const binds: Partial<Record<KeybindAction, string[]>> = {
      [KeybindAction.VOICE_TOGGLE_MUTE]: ["Alt", "m"],
      [KeybindAction.VOICE_TOGGLE_DEAFEN]: ["m", "Alt"],
      [KeybindAction.QUICK_SWITCH]: ["Control", "k"],
      [KeybindAction.VOICE_PUSH_TO_TALK]: [],
    };
    const actions = Object.keys(binds) as KeybindAction[];
    const sequence = (action: KeybindAction) => binds[action] ?? [];

    expect(
      findConflicts(KeybindAction.VOICE_TOGGLE_MUTE, actions, sequence),
    ).toEqual([KeybindAction.VOICE_TOGGLE_DEAFEN]);
    expect(
      findConflicts(KeybindAction.VOICE_PUSH_TO_TALK, actions, sequence),
    ).toEqual([]);
  });

  test("push to talk and push to mute can share a key", () => {
    const binds: Partial<Record<KeybindAction, string[]>> = {
      [KeybindAction.VOICE_PUSH_TO_TALK]: ["`"],
      [KeybindAction.VOICE_PUSH_TO_MUTE]: ["`"],
      [KeybindAction.VOICE_TOGGLE_MUTE]: ["`"],
    };
    const actions = Object.keys(binds) as KeybindAction[];
    const sequence = (action: KeybindAction) => binds[action] ?? [];

    expect(
      findConflicts(KeybindAction.VOICE_PUSH_TO_TALK, actions, sequence),
    ).toEqual([KeybindAction.VOICE_TOGGLE_MUTE]);
    expect(
      findConflicts(KeybindAction.VOICE_PUSH_TO_MUTE, actions, sequence),
    ).toEqual([KeybindAction.VOICE_TOGGLE_MUTE]);
  });
});
