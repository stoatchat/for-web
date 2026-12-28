import {
  createEffect,
  createSignal,
  on,
  onCleanup,
  Show,
  untrack,
} from "solid-js";

import {
  createHoldKeybind,
  createKeybind,
  isRecordingKeybind,
  KeybindAction,
  useKeybindSequences,
} from "@revolt/keybinds";
import { useState } from "@revolt/state";

import { useVoice } from "..";
import { desktopBindings, nativeVoiceKeys } from "../nativeVoiceKeys";

/**
 * Mute, deafen and push to talk keybinds, only mounted while in a call
 */
export function VoiceKeybinds() {
  const voice = useVoice();
  const native = useNativeVoiceKeys();

  return (
    <>
      <Show when={!native(KeybindAction.VOICE_TOGGLE_MUTE)}>
        <WindowToggle
          action={KeybindAction.VOICE_TOGGLE_MUTE}
          onPress={() => voice.speakingPermission && voice.toggleMute()}
        />
      </Show>
      <Show when={!native(KeybindAction.VOICE_TOGGLE_DEAFEN)}>
        <WindowToggle
          action={KeybindAction.VOICE_TOGGLE_DEAFEN}
          onPress={() => voice.listenPermission && voice.toggleDeafen()}
        />
      </Show>
      <Show
        when={voice.pushToTalk()}
        fallback={
          <Show when={!native(KeybindAction.VOICE_PUSH_TO_MUTE)}>
            <WindowPushToMute />
          </Show>
        }
      >
        <Show when={!native(KeybindAction.VOICE_PUSH_TO_TALK)}>
          <WindowPushToTalk />
        </Show>
      </Show>
    </>
  );
}

/**
 * Hand the binds to the desktop app so they work while Stoat isn't focused.
 * Returns whether desktop is handling an action, so we don't fire it twice.
 */
function useNativeVoiceKeys() {
  const voiceKeys = nativeVoiceKeys();
  const [active, setActive] = createSignal<KeybindAction[]>([]);
  if (!voiceKeys) return () => false;

  const voice = useVoice();
  const { keybinds } = useState();
  const { sequence } = useKeybindSequences();

  // paused while recording a key, so the desktop lets go of it and settings can see it
  const bindings = () =>
    isRecordingKeybind()
      ? "null"
      : JSON.stringify(
          desktopBindings(
            (action) => ({
              sequence: sequence(action),
              codes: keybinds.getCodes(action),
            }),
            voice.pushToTalk(),
          ),
        );

  createEffect(
    on(bindings, (json) =>
      voiceKeys
        .setBindings(JSON.parse(json))
        .then((status) => setActive(status.active))
        .catch(() => setActive([])),
    ),
  );

  const offStatus = voiceKeys.onStatus((status) => setActive(status.active));
  const offEvent = voiceKeys.onEvent(({ action, pressed }) => {
    // recording a new key shouldn't also trigger the old one, but always let go
    if (pressed && isRecordingKeybind()) return;

    switch (action) {
      case KeybindAction.VOICE_TOGGLE_MUTE:
        if (pressed && voice.speakingPermission) voice.toggleMute();
        break;
      case KeybindAction.VOICE_TOGGLE_DEAFEN:
        if (pressed && voice.listenPermission) voice.toggleDeafen();
        break;
      case KeybindAction.VOICE_PUSH_TO_TALK:
        voice.setPushToTalk(pressed);
        break;
      case KeybindAction.VOICE_PUSH_TO_MUTE:
        voice.setPushToMute(pressed);
        break;
    }
  });

  onCleanup(() => {
    offStatus();
    offEvent();
    void voiceKeys.setBindings(null);
    voice.setPushToTalk(false);
    voice.setPushToMute(false);
  });

  // it's an accessor, tracked where it's read
  // eslint-disable-next-line solid/reactivity
  return (action: KeybindAction) => active().includes(action);
}

/**
 * Toggle from key presses while the window is focused
 */
function WindowToggle(props: { action: KeybindAction; onPress: () => void }) {
  createKeybind(
    untrack(() => props.action),
    () => props.onPress(),
  );
  return null;
}

/**
 * Push to talk from key presses while the window is focused
 */
function WindowPushToTalk() {
  const voice = useVoice();

  createHoldKeybind(KeybindAction.VOICE_PUSH_TO_TALK, (held) =>
    voice.setPushToTalk(held),
  );

  onCleanup(() => voice.setPushToTalk(false));

  return null;
}

/**
 * Push to mute from key presses while the window is focused
 */
function WindowPushToMute() {
  const voice = useVoice();

  createHoldKeybind(KeybindAction.VOICE_PUSH_TO_MUTE, (held) =>
    voice.setPushToMute(held),
  );

  onCleanup(() => voice.setPushToMute(false));

  return null;
}
