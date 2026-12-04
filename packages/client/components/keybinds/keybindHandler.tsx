import {
  type JSXElement,
  createContext,
  createEffect,
  createSignal,
  onCleanup,
  useContext,
} from "solid-js";

import { useState } from "@revolt/state";

import {
  ACTION_PRIORITY,
  HOLD_ACTIONS,
  isTypingContext,
  KeybindAction,
  matchesSequence,
  resolveKeybind,
  sequenceHasKey,
} from "./keybindActions";
import { DEFAULT_MAC_SEQUENCES, DEFAULT_SEQUENCES } from "./keybindSequences";

type KeybindContext = {
  createKeybind: (keybind: KeybindAction, callback: () => void) => void;
  createHoldKeybind: (
    keybind: KeybindAction,
    callback: (held: boolean) => void,
  ) => void;
  sequence: (keybind: KeybindAction) => (string | RegExp)[];
  defaultSequence: (keybind: KeybindAction) => (string | RegExp)[];
};

const keybindContext = createContext<KeybindContext>(null! as KeybindContext);

/**
 * Keybinds whose browser default must be suppressed
 * (e.g. Ctrl+K focuses the address/search bar in Firefox)
 */
const PREVENT_DEFAULT = new Set<KeybindAction>([
  KeybindAction.QUICK_SWITCH,
  KeybindAction.VOICE_TOGGLE_MUTE,
  KeybindAction.VOICE_TOGGLE_DEAFEN,
]);

/** Whether we're on a Mac */
export const isMac = () => navigator.platform.startsWith("Mac");

// the action whose keys are being recorded in settings, so global keys hold off
const [recordingKeybind, setRecordingKeybind] = createSignal<KeybindAction>();
export { recordingKeybind, setRecordingKeybind };
/** Whether any keybind is being recorded */
export const isRecordingKeybind = () => recordingKeybind() !== undefined;

export function KeybindContext(props: { children: JSXElement }) {
  const state = useState();

  /**
   * Keep track of active callbacks for each keybind action
   */
  const listeners = ACTION_PRIORITY.reduce(
    (d, k) => ({ ...d, [k]: new Set<{ callback: () => void }>() }),
    {} as Record<KeybindAction, Set<{ callback: () => void }>>,
  );

  const holdListeners = HOLD_ACTIONS.reduce(
    (d, k) => ({ ...d, [k]: new Set<{ callback: (held: boolean) => void }>() }),
    {} as Record<
      KeybindAction,
      Set<{ callback: (held: boolean) => void }> | undefined
    >,
  );

  const isBound = (action: KeybindAction) => listeners[action].size > 0;

  const defaults = isMac() ? DEFAULT_MAC_SEQUENCES : DEFAULT_SEQUENCES;

  /**
   * Sequence for an action, taking the user's overrides into account
   */
  const sequence = (action: KeybindAction) =>
    state.keybinds.getOverride(action) ?? defaults[action];

  const sequences = () =>
    Object.fromEntries(
      Object.values(KeybindAction).map((action) => [action, sequence(action)]),
    ) as Record<KeybindAction, (string | RegExp)[]>;

  /**
   * Hold actions that are currently down, with the keys they were pressed with
   * so a rebind mid hold still lets go on the old key
   */
  const held = new Map<KeybindAction, (string | RegExp)[]>();

  function setHeld(
    action: KeybindAction,
    value: boolean,
    keys: (string | RegExp)[] = [],
  ) {
    if (held.has(action) === value) return;
    if (value) held.set(action, keys);
    else held.delete(action);

    for (const entry of [...holdListeners[action]!]) {
      entry.callback(value);
    }
  }

  /**
   * Handle key down for hold actions
   * @returns Whether a hold action took the event
   */
  function onHoldKeyDown(event: KeyboardEvent) {
    // a longer combo wins, so M for push to mute doesn't swallow Shift+M for mute
    const press = resolveKeybind(event, sequences(), isBound);
    const pressLength = press ? sequence(press).length : 0;

    let matched = false;
    for (const action of HOLD_ACTIONS) {
      if (!holdListeners[action]!.size) continue;

      const seq = sequence(action);
      if (!sequenceHasKey(seq, event.key) || !matchesSequence(seq, event))
        continue;
      if (pressLength > seq.length) continue;

      matched = true;
      setHeld(action, true, seq);
    }

    // still let the key type in text boxes, but stop e.g. Space pressing a focused button
    if (matched && !isTypingContext(event.target)) event.preventDefault();

    return matched;
  }

  /**
   * Handle key down event by resolving and firing the highest-priority matching keybind
   */
  function onKeyDown(event: KeyboardEvent) {
    if (onHoldKeyDown(event)) return;

    const fired = resolveKeybind(event, sequences(), isBound);
    if (!fired) return;

    if (PREVENT_DEFAULT.has(fired)) {
      event.preventDefault();
    }

    if (event.repeat) return;

    if (import.meta.env.DEV) {
      console.debug("[keybinds] Fired", fired, {
        key: event.key,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        altKey: event.altKey,
        shiftKey: event.shiftKey,
      });
    }

    for (const entry of [...listeners[fired]]) {
      if (listeners[fired].has(entry)) {
        entry.callback();
      }
    }
  }

  function onKeyUp(event: KeyboardEvent) {
    for (const [action, keys] of [...held]) {
      if (sequenceHasKey(keys, event.key)) {
        setHeld(action, false);
      }
    }
  }

  // we won't see the key up once focus leaves, so let go of everything
  function releaseAll() {
    for (const action of [...held.keys()]) setHeld(action, false);
  }

  // recording swallows key events, including the key up for anything held
  createEffect(() => {
    if (isRecordingKeybind()) releaseAll();
  });

  function onVisibilityChange() {
    if (document.hidden) releaseAll();
  }

  document.body.addEventListener("keydown", onKeyDown);
  document.body.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", onVisibilityChange);

  onCleanup(() => {
    document.body.removeEventListener("keydown", onKeyDown);
    document.body.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", releaseAll);
    document.removeEventListener("visibilitychange", onVisibilityChange);
  });

  return (
    <keybindContext.Provider
      value={{
        createKeybind(keybind, callback) {
          const entry = { callback };
          listeners[keybind].add(entry);
          onCleanup(() => listeners[keybind].delete(entry));
        },
        createHoldKeybind(keybind, callback) {
          const entry = { callback };
          holdListeners[keybind]!.add(entry);
          onCleanup(() => {
            holdListeners[keybind]!.delete(entry);
            if (!holdListeners[keybind]!.size) held.delete(keybind);
          });
        },
        sequence,
        defaultSequence: (action) => defaults[action],
      }}
    >
      {props.children}
    </keybindContext.Provider>
  );
}

/**
 * Wrapper for contextual createKeybind function
 * @param keybind Keybind
 * @param callback Callback
 */
export function createKeybind(keybind: KeybindAction, callback: () => void) {
  const { createKeybind } = useContext(keybindContext);
  createKeybind(keybind, callback);
}

/**
 * Listen for a keybind being held down and let go
 * @param keybind Keybind, must be in HOLD_ACTIONS
 * @param callback Called with true on press and false on release
 */
export function createHoldKeybind(
  keybind: KeybindAction,
  callback: (held: boolean) => void,
) {
  const { createHoldKeybind } = useContext(keybindContext);
  createHoldKeybind(keybind, callback);
}

/**
 * Look up current and default sequences for any keybind
 */
export function useKeybindSequences() {
  const { sequence, defaultSequence } = useContext(keybindContext);
  return { sequence, defaultSequence };
}

/**
 * Declarative keybind component
 */
export function Keybind(props: {
  keybind: KeybindAction;
  onPressed: () => void;
}) {
  createEffect(() => createKeybind(props.keybind, props.onPressed));
  return null;
}
