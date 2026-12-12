import { createSignal, Show } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { User } from "@stoat/lib";
import { cva } from "styled-system/css";

import { Button, Column, Text } from "@revolt/ui";

import { useModals } from "..";

import { reportCard, reportSection } from "./ReportContentShared";

/**
 * Final step of the report flow: thank the user and offer follow-up actions
 */
export function ReportContentThanks(props: { reportedUser?: User }) {
  const { showError } = useModals();
  const [blocked, setBlocked] = createSignal(false);

  async function onBlock() {
    if (!props.reportedUser) return;

    try {
      await props.reportedUser.blockUser();
      setBlocked(true);
    } catch (error) {
      showError(error);
    }
  }

  const isBlocked = () =>
    blocked() || props.reportedUser?.relationship === "Blocked";

  return (
    <Column data-component="report-content" data-part="root" data-step="done">
      <Text>
        <Trans>
          Thank you for letting us know about this issue. Your feedback helps
          keep Stoat safe.
        </Trans>
      </Text>

      <Show when={props.reportedUser}>
        {(user) => (
          <section
            class={reportSection()}
            data-component="report-content"
            data-part="section"
            data-kind="follow-up"
          >
            <Text class="label">
              <Trans>More you can do</Trans>
            </Text>
            <div
              class={reportCard()}
              data-component="report-content"
              data-part="follow-up"
            >
              <div class={followUpRow()}>
                <Column gap="none">
                  <Text>
                    <Trans>Block {user().displayName}</Trans>
                  </Text>
                  <Text class="label" size="small">
                    <Trans>Stop seeing their messages</Trans>
                  </Text>
                </Column>
                <Button
                  data-component="report-content"
                  data-part="action"
                  data-action="block"
                  variant="_error"
                  size="sm"
                  isDisabled={isBlocked()}
                  onPress={onBlock}
                >
                  <Show when={isBlocked()} fallback={<Trans>Block</Trans>}>
                    <Trans>Blocked</Trans>
                  </Show>
                </Button>
              </div>
            </div>
          </section>
        )}
      </Show>
    </Column>
  );
}

const followUpRow = cva({
  base: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "var(--gap-md)",
  },
});
