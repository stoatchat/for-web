export enum KeybindAction {
  /**
   * Navigate to channel above current channel
   */
  NAVIGATION_CHANNEL_UP = "navigation_channel_up",

  /**
   * Navigate to channel below current channel
   */
  NAVIGATION_CHANNEL_DOWN = "navigation_channel_down",

  /**
   * Navigate to server above current server
   */
  NAVIGATION_SERVER_UP = "navigation_server_up",

  /**
   * Navigate to server below current server
   */
  NAVIGATION_SERVER_DOWN = "navigation_server_down",

  /**
   * Mark channel as read, jump to the end of conversation, and focus composition
   */
  CHAT_JUMP_END = "chat_jump_end",

  /**
   * Mark server as read
   */
  CHAT_MARK_SERVER_AS_READ = "chat_mark_server_as_read",

  /**
   * Focus the message composition
   */
  CHAT_FOCUS_COMPOSITION = "chat_focus_composition",

  /**
   * Remove attachment or reply from message composition
   */
  CHAT_REMOVE_COMPOSITION_ELEMENT = "chat_remove_composition_element",

  /**
   * Cancel editing the current message
   */
  CHAT_CANCEL_EDITING = "chat_cancel_editing",

  /**
   * Close the currently active modal
   */
  CLOSE_MODAL = "close_modal",

  /**
   * Close the currently floating element
   */
  CLOSE_FLOATING = "close_floating",

  /**
   * Close the open and ephemeral sidebar
   */
  CLOSE_SIDEBAR = "close_sidebar",

  /**
   * Quick Switch
   */
  QUICK_SWITCH = "quick_switch",

  /**
   * Toggle microphone mute while in a call
   */
  VOICE_TOGGLE_MUTE = "voice_toggle_mute",

  /**
   * Toggle deafen while in a call
   */
  VOICE_TOGGLE_DEAFEN = "voice_toggle_deafen",

  /**
   * Hold to transmit while push to talk is on
   */
  VOICE_PUSH_TO_TALK = "voice_push_to_talk",

  /**
   * Hold to mute while using voice activity
   */
  VOICE_PUSH_TO_MUTE = "voice_push_to_mute",
}

/**
 * Actions that are held down rather than pressed, these fire on both key down and key up
 */
export const HOLD_ACTIONS: KeybindAction[] = [
  KeybindAction.VOICE_PUSH_TO_TALK,
  KeybindAction.VOICE_PUSH_TO_MUTE,
];

/**
 * Pairs that are never active at the same time, so they can share keys.
 * Push to talk only works in push to talk mode and push to mute only in voice activity.
 */
const EXCLUSIVE_PAIRS: [KeybindAction, KeybindAction][] = [
  [KeybindAction.VOICE_PUSH_TO_TALK, KeybindAction.VOICE_PUSH_TO_MUTE],
];

/** Whether two actions are never active together */
function exclusive(a: KeybindAction, b: KeybindAction) {
  return EXCLUSIVE_PAIRS.some(
    ([x, y]) => (x === a && y === b) || (x === b && y === a),
  );
}

/**
 * Priority of actions relative to each other
 */
export const ACTION_PRIORITY: KeybindAction[] = [
  // 'Escape' bindings
  KeybindAction.CLOSE_FLOATING,
  KeybindAction.CLOSE_MODAL,
  KeybindAction.CLOSE_SIDEBAR,
  KeybindAction.CHAT_CANCEL_EDITING,
  KeybindAction.CHAT_REMOVE_COMPOSITION_ELEMENT,
  KeybindAction.CHAT_MARK_SERVER_AS_READ,
  KeybindAction.CHAT_JUMP_END,

  // Navigation conflicts
  KeybindAction.NAVIGATION_SERVER_UP,
  KeybindAction.NAVIGATION_SERVER_DOWN,
  KeybindAction.NAVIGATION_CHANNEL_UP,
  KeybindAction.NAVIGATION_CHANNEL_DOWN,

  // ... all others
  KeybindAction.VOICE_TOGGLE_MUTE,
  KeybindAction.VOICE_TOGGLE_DEAFEN,
  KeybindAction.QUICK_SWITCH,
  KeybindAction.CHAT_FOCUS_COMPOSITION,
];

export type KeybindEvent = Pick<
  KeyboardEvent,
  "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey" | "target"
>;

export function normalizeKey(key: string) {
  return key.length === 1 ? key.toLowerCase() : key;
}

export function matchesSequence(
  sequence: (string | RegExp)[],
  event: Pick<
    KeyboardEvent,
    "key" | "ctrlKey" | "metaKey" | "altKey" | "shiftKey"
  >,
) {
  // an empty sequence means the action is unbound
  if (!sequence.length) return false;

  const key = normalizeKey(event.key);
  return sequence.every((part) => {
    if (part instanceof RegExp) return part.test(key);
    switch (part) {
      case "Control":
        return event.ctrlKey;
      case "Meta":
        return event.metaKey;
      case "Alt":
        return event.altKey;
      case "Shift":
        return event.shiftKey;
      default:
        return key === part;
    }
  });
}

/**
 * Filter keybinds with special logic
 * @param keybind Keybind to filter
 * @param event Keyboard event
 * @param key Normalized event key
 * @param isBound Check whether a keybind is currently bound
 * @param target Event target
 * @returns Whether to include this keybind
 */
export function keybindFilter(
  keybind: KeybindAction,
  event: Pick<KeyboardEvent, "ctrlKey" | "metaKey">,
  key: string,
  isBound: (action: KeybindAction) => boolean,
  target: EventTarget | null,
) {
  if (keybind === KeybindAction.CHAT_FOCUS_COMPOSITION) {
    // don't allow focusing if modal/floating is open
    // or if we're editing a message
    if (
      isBound(KeybindAction.CLOSE_FLOATING) ||
      isBound(KeybindAction.CLOSE_MODAL) ||
      isBound(KeybindAction.CHAT_CANCEL_EDITING)
    )
      return false;

    // don't allow focusing if another input element is currently being typed into
    if (isTypingContext(target)) return false;

    // don't allow focusing if modifier key is pressed... except for paste
    if ((event.ctrlKey || event.metaKey) && key !== "v" && key !== "a")
      return false;
  }

  return true;
}

/**
 * Resolve the highest-priority bound keybind matching the given keyboard event
 */
export function resolveKeybind(
  event: KeybindEvent,
  sequences: Record<KeybindAction, (string | RegExp)[]>,
  isBound: (action: KeybindAction) => boolean,
): KeybindAction | undefined {
  if (!event.key) return undefined;

  const target = event.target;
  const isInput = isTypingContext(target);
  const key = normalizeKey(event.key);

  return ACTION_PRIORITY.find((keybind) => {
    if (!isBound(keybind)) return false;
    if (!keybindFilter(keybind, event, key, isBound, target)) return false;

    // prevent standard character keybinds from firing inside inputs
    if (
      isInput &&
      !sequences[keybind].some(
        (k) =>
          k === "Control" ||
          k === "Meta" ||
          k === "Alt" ||
          k === "Escape" ||
          k === "Enter",
      )
    ) {
      return false;
    }

    return matchesSequence(sequences[keybind], event);
  });
}

/**
 * Whether this key is one of the keys in a sequence
 */
export function sequenceHasKey(sequence: (string | RegExp)[], key: string) {
  const normalized = normalizeKey(key);
  return sequence.some((part) =>
    part instanceof RegExp ? part.test(normalized) : part === normalized,
  );
}

/**
 * Whether two sequences need the same keys, order doesn't matter
 */
export function sameSequence(a: (string | RegExp)[], b: (string | RegExp)[]) {
  if (!a.length || a.length !== b.length) return false;
  const keys = new Set(a.map(String));
  return b.every((part) => keys.has(String(part)));
}

/**
 * Other actions out of `actions` that use the same keys as `action`
 */
export function findConflicts(
  action: KeybindAction,
  actions: KeybindAction[],
  sequence: (action: KeybindAction) => (string | RegExp)[],
) {
  return actions.filter(
    (other) =>
      other !== action &&
      !exclusive(action, other) &&
      sameSequence(sequence(action), sequence(other)),
  );
}

// Apple lists modifiers in this order, e.g. ⌃⌥⇧⌘
const MAC_MODIFIER_ORDER = ["Control", "Alt", "Shift", "Meta"];

/**
 * Human readable label for each key in a sequence, e.g. ["Ctrl", "Shift", "M"].
 * Option on Mac types other characters, so there the recorded code names the key
 */
export function formatKeys(
  sequence: (string | RegExp)[],
  mac: boolean,
  codes?: string[],
) {
  // only for Option on Mac, other layouts already type the key's own letter
  const physical = mac && sequence.includes("Alt");
  const pairs = sequence.map((part, i) => ({
    part,
    code: physical && codes?.length === sequence.length ? codes[i] : undefined,
  }));
  if (mac) pairs.sort((a, b) => macOrder(a.part) - macOrder(b.part));

  return pairs.map(({ part, code }) => {
    if (part instanceof RegExp) return "…";
    const key = code?.match(/^(?:Key([A-Z])|Digit([0-9]))$/);
    if (key && part.length === 1) return key[1] ?? key[2];
    switch (part) {
      case "Control":
        return mac ? "⌃" : "Ctrl";
      case "Meta":
        return mac ? "⌘" : "Meta";
      case "Alt":
        return mac ? "⌥" : "Alt";
      case "Shift":
        return mac ? "⇧" : "Shift";
      case " ":
        return "Space";
      case "ArrowUp":
        return "↑";
      case "ArrowDown":
        return "↓";
      case "ArrowLeft":
        return "←";
      case "ArrowRight":
        return "→";
      default:
        return part.length === 1 ? part.toUpperCase() : part;
    }
  });
}

/** Position of a modifier in Apple's order, other keys go last */
function macOrder(part: string | RegExp) {
  const i = typeof part === "string" ? MAC_MODIFIER_ORDER.indexOf(part) : -1;
  return i === -1 ? MAC_MODIFIER_ORDER.length : i;
}

/**
 * Human readable form of a sequence, "Ctrl + Shift + M" or "⌃⇧M" on Mac
 */
export function formatSequence(sequence: (string | RegExp)[], mac: boolean) {
  return formatKeys(sequence, mac).join(mac ? "" : " + ");
}

export function isTypingContext(target: EventTarget | null): boolean {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement))
    return false;
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target.isContentEditable ||
    target.nodeName === "MDUI-TEXT-FIELD"
  );
}
