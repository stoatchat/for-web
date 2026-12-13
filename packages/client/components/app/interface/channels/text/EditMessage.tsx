import { Match, Switch } from "solid-js";

import { Message } from "@stoat/lib";
import { useMutation } from "@tanstack/solid-query";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { KeybindAction, createKeybind } from "@revolt/keybinds";
import { useModals } from "@revolt/modal";
import { useState } from "@revolt/state";
import { HookScope, Text } from "@revolt/ui";
import { TextEditor2 } from "@revolt/ui/components/features/texteditor/TextEditor2";
import { useSearchSpace } from "@revolt/ui/components/utils/autoComplete";

export function EditMessage(props: { message: Message }) {
  const state = useState();
  const client = useClient();
  const { openModal, showError, isOpen, pop } = useModals();

  const initialValue = [state.draft.editingMessageContent || ""] as const;

  const change = useMutation(() => ({
    mutationFn: (content: string) => props.message.edit({ content }),
    onSuccess() {
      state.draft.setEditingMessage(undefined);
    },
    onError: showError,
  }));

  function saveMessage() {
    const content = state.draft.editingMessageContent;

    if (content?.length) {
      state.draft._setNodeReplacement?.(["_focus"]); // focus message box
      if (content === props.message.content) {
        return;
      }

      change.mutate(content);
    } else if (isOpen("delete_message")) {
      void props.message.delete();
      pop();
    } else {
      openModal({
        type: "delete_message",
        message: props.message,
      });
    }
  }

  createKeybind(KeybindAction.CHAT_CANCEL_EDITING, () => {
    state.draft.setEditingMessage(undefined);
    state.draft._setNodeReplacement?.(["_focus"]); // focus message box
  });

  const searchSpace = useSearchSpace(() => props.message, client);

  return (
    <HookScope value="message-edit">
      <EditorBox
        class={css({ flexGrow: 1 })}
        data-component="message-edit"
        data-part="root"
      >
        <TextEditor2
          autoFocus
          onComplete={saveMessage}
          onChange={state.draft.setEditingMessageContent}
          initialValue={initialValue}
          autoCompleteSearchSpace={searchSpace}
        />
      </EditorBox>

      <Switch
        fallback={
          <Text size="small">
            escape to{" "}
            <Action
              data-component="message-edit"
              data-part="action"
              data-action="cancel"
              onClick={() => state.draft.setEditingMessage(undefined)}
            >
              cancel
            </Action>{" "}
            &middot; enter to{" "}
            <Action
              data-component="message-edit"
              data-part="action"
              data-action="save"
              onClick={saveMessage}
            >
              save
            </Action>
          </Text>
        }
      >
        <Match when={change.isPending}>
          <Text size="small">Saving message...</Text>
        </Match>
      </Switch>
    </HookScope>
  );
}

const EditorBox = styled("div", {
  base: {
    background:
      "var(--message-edit-background, var(--md-sys-color-surface-container-highest))",
    color:
      "var(--message-edit-foreground, var(--md-sys-color-on-surface-container))",
    borderRadius: "var(--borderRadius-sm)",
    padding: "var(--gap-md)",
  },
});

const Action = styled("span", {
  base: {
    fontWeight: 600,
    cursor: "pointer",
    color: "var(--message-edit-hint-color, var(--md-sys-color-primary))",
  },
});
