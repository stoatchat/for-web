import { KeybindAction } from "../keybinds/keybindActions";

/**
 * Global voice keybinds from the desktop app (for-desktop `voiceKeys`)
 */
export type NativeVoiceKeys = {
  setBindings(
    bindings: Partial<Record<KeybindAction, string[]>> | null,
  ): Promise<NativeVoiceKeyStatus>;
  getStatus(): Promise<NativeVoiceKeyStatus>;
  requestPermission(): Promise<boolean>;
  onEvent(
    callback: (event: { action: KeybindAction; pressed: boolean }) => void,
  ): () => void;
  onStatus(callback: (status: NativeVoiceKeyStatus) => void): () => void;
};

/** What the desktop app is doing with the binds */
export type NativeVoiceKeyStatus = {
  backend: "uiohook" | "portal" | "shortcuts" | "off";
  /** actions the desktop app will fire right now */
  active: KeybindAction[];
  /** macOS Accessibility permission */
  permission?: "granted" | "denied";
  error?: string;
};

/** The desktop app's voice keys bridge, when running in it */
export const nativeVoiceKeys = (): NativeVoiceKeys | undefined =>
  typeof window === "undefined" ? undefined : window.native?.voiceKeys;

/**
 * Binds to hand to the desktop app. Only one of push to talk / push to mute
 * is sent since they can share a key and only one works per input mode.
 */
export function desktopBindings(
  keys: (action: KeybindAction) => {
    sequence: (string | RegExp)[];
    codes?: string[];
  },
  pushToTalk: boolean,
) {
  const actions = [
    KeybindAction.VOICE_TOGGLE_MUTE,
    KeybindAction.VOICE_TOGGLE_DEAFEN,
    pushToTalk
      ? KeybindAction.VOICE_PUSH_TO_TALK
      : KeybindAction.VOICE_PUSH_TO_MUTE,
  ];

  const bindings: Partial<Record<KeybindAction, string[]>> = {};
  for (const action of actions) {
    const { sequence, codes } = keys(action);
    // older binds have no codes, desktop makes a best guess from the keys
    const value =
      codes ??
      (sequence.every((part) => typeof part === "string")
        ? (sequence as string[])
        : []);
    if (value.length) bindings[action] = value;
  }

  return bindings;
}
