import { describe, expect, test } from "vitest";

import type { State } from "..";

import { Keybinds } from "./Keybinds";

describe("Keybinds store", () => {
  const store = new Keybinds({} as State);

  test("keeps valid overrides", () => {
    expect(
      store.clean({
        overrides: { voice_push_to_talk: ["Control", "`"] },
      } as never).overrides,
    ).toEqual({ voice_push_to_talk: ["Control", "`"] });
  });

  test("keeps codes only alongside an override", () => {
    const data = store.clean({
      overrides: { voice_toggle_mute: ["Alt", "Shift", "m"] },
      codes: {
        voice_toggle_mute: ["Alt", "Shift", "KeyM"],
        voice_toggle_deafen: ["KeyD"],
        voice_push_to_talk: [1],
      },
    } as never);
    expect(data.codes).toEqual({ voice_toggle_mute: ["Alt", "Shift", "KeyM"] });
  });

  test("loads old data without codes", () => {
    expect(
      store.clean({ overrides: { voice_toggle_mute: ["m"] } } as never).codes,
    ).toEqual({});
  });

  test("drops unknown actions and bad sequences", () => {
    expect(
      store.clean({
        overrides: {
          not_an_action: ["a"],
          voice_toggle_mute: "m",
          voice_toggle_deafen: [1],
        },
      } as never).overrides,
    ).toEqual({});
  });
});
