import { useLingui } from "@lingui/solid/macro";

import { KeybindAction } from "@revolt/keybinds";

/**
 * Actions shown on the keybinds page, grouped by section.
 * Escape and typing-to-focus stay fixed since they depend on context.
 */
export const KEYBIND_SECTIONS = {
  voice: [
    KeybindAction.VOICE_PUSH_TO_TALK,
    KeybindAction.VOICE_PUSH_TO_MUTE,
    KeybindAction.VOICE_TOGGLE_MUTE,
    KeybindAction.VOICE_TOGGLE_DEAFEN,
  ],
  navigation: [
    KeybindAction.QUICK_SWITCH,
    KeybindAction.NAVIGATION_CHANNEL_UP,
    KeybindAction.NAVIGATION_CHANNEL_DOWN,
    KeybindAction.NAVIGATION_SERVER_UP,
    KeybindAction.NAVIGATION_SERVER_DOWN,
  ],
  chat: [KeybindAction.CHAT_JUMP_END, KeybindAction.CHAT_MARK_SERVER_AS_READ],
};

/** Every action shown on the keybinds page */
export const EDITABLE_ACTIONS = Object.values(KEYBIND_SECTIONS).flat();

/**
 * Material Symbol shown next to each action
 */
export function keybindIcon(action: KeybindAction): string {
  switch (action) {
    case KeybindAction.VOICE_PUSH_TO_TALK:
      return "record_voice_over";
    case KeybindAction.VOICE_PUSH_TO_MUTE:
      return "voice_over_off";
    case KeybindAction.VOICE_TOGGLE_MUTE:
      return "mic_off";
    case KeybindAction.VOICE_TOGGLE_DEAFEN:
      return "headset_off";
    case KeybindAction.QUICK_SWITCH:
      return "search";
    case KeybindAction.NAVIGATION_CHANNEL_UP:
      return "keyboard_arrow_up";
    case KeybindAction.NAVIGATION_CHANNEL_DOWN:
      return "keyboard_arrow_down";
    case KeybindAction.NAVIGATION_SERVER_UP:
      return "keyboard_double_arrow_up";
    case KeybindAction.NAVIGATION_SERVER_DOWN:
      return "keyboard_double_arrow_down";
    case KeybindAction.CHAT_JUMP_END:
      return "vertical_align_bottom";
    case KeybindAction.CHAT_MARK_SERVER_AS_READ:
      return "mark_chat_read";
    default:
      return "keyboard";
  }
}

/**
 * Translated names for keybind actions
 */
export function useKeybindLabel() {
  const { t } = useLingui();

  return (action: KeybindAction): string => {
    switch (action) {
      case KeybindAction.VOICE_PUSH_TO_TALK:
        return t`Push to talk`;
      case KeybindAction.VOICE_PUSH_TO_MUTE:
        return t`Push to mute`;
      case KeybindAction.VOICE_TOGGLE_MUTE:
        return t`Toggle mute`;
      case KeybindAction.VOICE_TOGGLE_DEAFEN:
        return t`Toggle deafen`;
      case KeybindAction.QUICK_SWITCH:
        return t`Quick switcher`;
      case KeybindAction.NAVIGATION_CHANNEL_UP:
        return t`Previous channel`;
      case KeybindAction.NAVIGATION_CHANNEL_DOWN:
        return t`Next channel`;
      case KeybindAction.NAVIGATION_SERVER_UP:
        return t`Previous server`;
      case KeybindAction.NAVIGATION_SERVER_DOWN:
        return t`Next server`;
      case KeybindAction.CHAT_JUMP_END:
        return t`Jump to latest messages`;
      case KeybindAction.CHAT_MARK_SERVER_AS_READ:
        return t`Mark server as read`;
      default:
        return action;
    }
  };
}
