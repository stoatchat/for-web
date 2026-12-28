import { createEffect, createSignal, onCleanup, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";

import { useDevice } from "@revolt/common";
import {
  findConflicts,
  formatSequence,
  HOLD_ACTIONS,
  KeybindAction,
  recordingKeybind,
  setRecordingKeybind,
  useKeybindSequences,
} from "@revolt/keybinds";
import { useState } from "@revolt/state";
import { CategoryButton, IconButton, Row, Symbol, Text } from "@revolt/ui";

import { KeyCaps } from "./KeyCaps";
import { EDITABLE_ACTIONS, keybindIcon, useKeybindLabel } from "./labels";

/** Modifier key names, as `event.key` */
const MODIFIERS = ["Control", "Meta", "Alt", "Shift"];

/**
 * Click, then press the keys to use for an action
 */
export function KeybindRow(props: { action: KeybindAction }) {
  const { t } = useLingui();
  const { keybinds } = useState();
  const { isMac } = useDevice();
  const { sequence, defaultSequence } = useKeybindSequences();
  const label = useKeybindLabel();
  const [recording, setRecording] = createSignal(false);

  // lone modifiers only for hold actions, or Shift+anything would fire it
  const allowModifierOnly = () => HOLD_ACTIONS.includes(props.action);

  // a modifier on its own only counts once it's let go without another key
  let lastModifier: string | undefined;

  const conflicts = () =>
    findConflicts(props.action, EDITABLE_ACTIONS, sequence);

  const changed = () => keybinds.getOverride(props.action) !== undefined;
  const showReset = () => changed() && !recording();

  // codes are only used by desktop, modifiers stay generic so either side works
  function save(value: string[], codes: string[] = value) {
    keybinds.setOverride(props.action, value, codes);
    stop();
  }

  function onKeyDown(event: KeyboardEvent) {
    // keep the key away from other keybinds and the browser
    event.preventDefault();
    event.stopPropagation();
    if (event.repeat || !event.key) return;
    if (event.key === "Dead" || event.key === "Unidentified") return;

    if (event.key === "Escape") return stop();
    if (event.key === "Backspace") return save([]);

    if (MODIFIERS.includes(event.key)) {
      lastModifier = event.key;
      return;
    }

    lastModifier = undefined;
    const value: string[] = [];
    if (event.ctrlKey) value.push("Control");
    if (event.metaKey) value.push("Meta");
    if (event.altKey) value.push("Alt");
    if (event.shiftKey) value.push("Shift");
    const modifiers = [...value];
    value.push(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    save(value, event.code ? [...modifiers, event.code] : undefined);
  }

  function onKeyUp(event: KeyboardEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (allowModifierOnly() && lastModifier && event.key === lastModifier)
      save([lastModifier]);
  }

  function start() {
    lastModifier = undefined;
    // claim it first so any other row that's recording stops
    setRecordingKeybind(props.action);
    setRecording(true);
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
  }

  function stop() {
    setRecording(false);
    if (recordingKeybind() === props.action) setRecordingKeybind(undefined);
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", onKeyUp, true);
  }

  // only one row records at a time
  createEffect(() => {
    if (recording() && recordingKeybind() !== props.action) stop();
  });

  onCleanup(stop);

  return (
    <CategoryButton
      icon={<Symbol>{keybindIcon(props.action)}</Symbol>}
      onClick={() => (recording() ? stop() : start())}
      description={
        recording() ? (
          <Trans>Press a key, Escape to cancel or Backspace to clear</Trans>
        ) : conflicts().length ? (
          <Text>
            {t`Also used by ${conflicts()
              .map((action) => label(action))
              .join(", ")}`}
          </Text>
        ) : undefined
      }
      action={
        <Row align>
          <Text>
            <Show when={!recording()} fallback={<Trans>Press a key…</Trans>}>
              <Show
                when={sequence(props.action).length}
                fallback={<Trans>Not set</Trans>}
              >
                <KeyCaps
                  sequence={sequence(props.action)}
                  codes={keybinds.getCodes(props.action)}
                />
              </Show>
            </Show>
          </Text>
          {/* always takes up space so keys line up across rows, and stops the
              row from also starting a recording */}
          <span
            onClick={(event) => event.stopPropagation()}
            aria-hidden={!showReset()}
            style={{ visibility: showReset() ? "visible" : "hidden" }}
          >
            <IconButton
              size="xs"
              variant="standard"
              onPress={() => keybinds.setOverride(props.action, undefined)}
              use:floating={{
                tooltip: {
                  placement: "top",
                  content: t`Reset to ${
                    defaultSequence(props.action).length
                      ? formatSequence(defaultSequence(props.action), isMac)
                      : t`not set`
                  }`,
                },
              }}
            >
              <Symbol size={16}>restart_alt</Symbol>
            </IconButton>
          </span>
        </Row>
      }
    >
      {label(props.action)}
    </CategoryButton>
  );
}
