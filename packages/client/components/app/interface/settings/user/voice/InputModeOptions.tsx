import { createSignal, onCleanup, Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";

import { KeybindAction, useKeybindSequences } from "@revolt/keybinds";
import { nativeVoiceKeys } from "@revolt/rtc";
import { useState } from "@revolt/state";
import { CategoryButton, Column, Slider, Symbol, Text } from "@revolt/ui";

import { useSettingsNavigation } from "../../Settings";
import { KeyCaps } from "../keybinds/KeyCaps";
import { keybindIcon, useKeybindLabel } from "../keybinds/labels";

/**
 * Voice activity / push to talk. Keys themselves are set on the Keybinds page.
 */
export function InputModeOptions() {
  const { voice } = useState();
  const needsPermission = useNeedsKeyPermission();

  return (
    <Column>
      <Text class="title">
        <Trans>Input Mode</Trans>
      </Text>
      <CategoryButton.Group>
        <CategoryButton.Select
          icon={<Symbol>settings_voice</Symbol>}
          title={<Trans>Select input mode</Trans>}
          options={{
            voice_activity: { title: <Trans>Voice Activity</Trans> },
            push_to_talk: {
              title: <Trans>Push to Talk</Trans>,
              description: (
                <Trans>Only send audio while you hold a key down</Trans>
              ),
              shortDesc: <Trans>Push to Talk</Trans>,
            },
          }}
          value={voice.inputMode}
          onUpdate={(mode) => (voice.inputMode = mode)}
        />
        <Show
          when={voice.inputMode === "push_to_talk"}
          fallback={<HoldKeyLink action={KeybindAction.VOICE_PUSH_TO_MUTE} />}
        >
          <HoldKeyLink action={KeybindAction.VOICE_PUSH_TO_TALK} />
        </Show>
        <Show when={needsPermission()}>
          <CategoryButton
            icon={<Symbol>keyboard</Symbol>}
            action="chevron"
            onClick={() => void nativeVoiceKeys()?.requestPermission()}
            description={
              <Trans>
                Push to talk only works while Stoat is focused until you allow
                Accessibility access
              </Trans>
            }
          >
            <Trans>Allow keybinds in other apps</Trans>
          </CategoryButton>
        </Show>
      </CategoryButton.Group>
      <Show when={voice.inputMode === "push_to_talk"}>
        <Text class="label">
          <Trans>Push to Talk Release Delay</Trans>
        </Text>
        <Slider
          min={0}
          max={1000}
          step={20}
          value={voice.pushToTalkReleaseDelay}
          onInput={(event) =>
            (voice.pushToTalkReleaseDelay = event.currentTarget.value)
          }
          labelFormatter={(label) => `${label}ms`}
        />
      </Show>
    </Column>
  );
}

/**
 * Shows the key for the current input mode and links to where it's set
 */
function HoldKeyLink(props: { action: KeybindAction }) {
  const { keybinds } = useState();
  const { navigate } = useSettingsNavigation();
  const { sequence } = useKeybindSequences();
  const label = useKeybindLabel();
  const keys = () => sequence(props.action);

  return (
    <CategoryButton
      icon={<Symbol>{keybindIcon(props.action)}</Symbol>}
      action="chevron"
      onClick={() => navigate("keybinds")}
      description={
        <Show
          when={keys().length}
          fallback={
            props.action === KeybindAction.VOICE_PUSH_TO_TALK ? (
              <Trans>
                Not set, your mic stays off until you pick a key in Keybinds
              </Trans>
            ) : (
              <Trans>Not set, pick a key in Keybinds</Trans>
            )
          }
        >
          <KeyCaps sequence={keys()} codes={keybinds.getCodes(props.action)} />
        </Show>
      }
    >
      {label(props.action)}
    </CategoryButton>
  );
}

/**
 * macOS desktop needs Accessibility access to see held keys in other apps
 */
function useNeedsKeyPermission() {
  const { voice } = useState();
  const { sequence } = useKeybindSequences();
  const voiceKeys = nativeVoiceKeys();
  const [denied, setDenied] = createSignal(false);

  if (voiceKeys) {
    const refresh = () =>
      voiceKeys
        .getStatus()
        .then((status) => setDenied(status.permission === "denied"))
        .catch(() => setDenied(false));

    void refresh();
    // recheck when they come back from System Settings
    window.addEventListener("focus", refresh);
    const off = voiceKeys.onStatus((status) =>
      setDenied(status.permission === "denied"),
    );
    onCleanup(() => {
      window.removeEventListener("focus", refresh);
      off();
    });
  }

  // it's an accessor, tracked where it's read
  // eslint-disable-next-line solid/reactivity
  return () =>
    denied() &&
    sequence(
      voice.inputMode === "push_to_talk"
        ? KeybindAction.VOICE_PUSH_TO_TALK
        : KeybindAction.VOICE_PUSH_TO_MUTE,
    ).length > 0;
}
