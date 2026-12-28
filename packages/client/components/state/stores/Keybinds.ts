import { KeybindAction } from "../../keybinds/keybindActions";

import { State } from "..";

import { AbstractStore } from ".";

export type TypeKeybinds = {
  /**
   * Sequences the user has picked instead of the defaults
   */
  overrides: Partial<Record<KeybindAction, string[]>>;

  /**
   * Physical keys (`KeyboardEvent.code`) for the same overrides, used by the
   * desktop app's global keybinds so they don't depend on keyboard layout
   */
  codes: Partial<Record<KeybindAction, string[]>>;
};

/** Known action names, so stale overrides get dropped */
const ACTIONS = new Set<string>(Object.values(KeybindAction));

export class Keybinds extends AbstractStore<"keybinds", TypeKeybinds> {
  /**
   * Construct store
   * @param state State
   */
  constructor(state: State) {
    super(state, "keybinds");
  }

  /**
   * Hydrate external context
   */
  hydrate(): void {
    /** nothing needs to be done */
  }

  /**
   * Generate default values
   */
  default(): TypeKeybinds {
    return { overrides: {}, codes: {} };
  }

  /**
   * Validate the given data to see if it is compliant and return a compliant object
   */
  clean(input: Partial<TypeKeybinds>): TypeKeybinds {
    const data = this.default();

    if (typeof input.overrides === "object" && input.overrides) {
      for (const [action, sequence] of Object.entries(input.overrides)) {
        if (
          ACTIONS.has(action) &&
          Array.isArray(sequence) &&
          sequence.every((part) => typeof part === "string" && part)
        ) {
          data.overrides[action as KeybindAction] = sequence;
        }
      }
    }

    if (typeof input.codes === "object" && input.codes) {
      for (const [action, codes] of Object.entries(input.codes)) {
        if (
          data.overrides[action as KeybindAction] &&
          Array.isArray(codes) &&
          codes.every((part) => typeof part === "string" && part)
        ) {
          data.codes[action as KeybindAction] = codes;
        }
      }
    }

    return data;
  }

  /**
   * Get the user's sequence for an action, if they've changed it
   * @param action Action
   */
  getOverride(action: KeybindAction): string[] | undefined {
    return this.get().overrides[action];
  }

  /**
   * Get the physical keys for the user's sequence, if recorded
   * @param action Action
   */
  getCodes(action: KeybindAction): string[] | undefined {
    return this.get().codes[action];
  }

  /**
   * Set the user's sequence for an action, or undefined to go back to the default
   * @param action Action
   * @param sequence Sequence
   * @param codes Same keys as `KeyboardEvent.code` values
   */
  setOverride(
    action: KeybindAction,
    sequence: string[] | undefined,
    codes?: string[],
  ) {
    this.set("overrides", action, sequence);
    this.set("codes", action, sequence ? codes : undefined);
  }
}
