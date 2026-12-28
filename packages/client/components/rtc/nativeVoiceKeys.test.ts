import { describe, expect, test } from "vitest";

import { KeybindAction } from "../keybinds/keybindActions";

import { desktopBindings } from "./nativeVoiceKeys";

describe("desktopBindings", () => {
  const keys =
    (
      map: Partial<
        Record<
          KeybindAction,
          { sequence: (string | RegExp)[]; codes?: string[] }
        >
      >,
    ) =>
    (action: KeybindAction) =>
      map[action] ?? { sequence: [] };

  test("prefers recorded codes and falls back to keys", () => {
    expect(
      desktopBindings(
        keys({
          [KeybindAction.VOICE_TOGGLE_MUTE]: {
            sequence: ["Alt", "Shift", "µ"],
            codes: ["Alt", "Shift", "KeyM"],
          },
          [KeybindAction.VOICE_TOGGLE_DEAFEN]: {
            sequence: ["Alt", "Shift", "d"],
          },
        }),
        false,
      ),
    ).toEqual({
      [KeybindAction.VOICE_TOGGLE_MUTE]: ["Alt", "Shift", "KeyM"],
      [KeybindAction.VOICE_TOGGLE_DEAFEN]: ["Alt", "Shift", "d"],
    });
  });

  test("only sends the hold action for the current input mode", () => {
    const both = keys({
      [KeybindAction.VOICE_PUSH_TO_TALK]: { sequence: ["`"] },
      [KeybindAction.VOICE_PUSH_TO_MUTE]: { sequence: ["`"] },
    });
    expect(Object.keys(desktopBindings(both, true))).toEqual([
      KeybindAction.VOICE_PUSH_TO_TALK,
    ]);
    expect(Object.keys(desktopBindings(both, false))).toEqual([
      KeybindAction.VOICE_PUSH_TO_MUTE,
    ]);
  });

  test("skips unbound and pattern sequences", () => {
    expect(
      desktopBindings(
        keys({
          [KeybindAction.VOICE_TOGGLE_MUTE]: { sequence: [] },
          [KeybindAction.VOICE_TOGGLE_DEAFEN]: { sequence: [/^[0-9]$/] },
        }),
        true,
      ),
    ).toEqual({});
  });
});
