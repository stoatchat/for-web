import { For, Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Message as MessageI, User } from "@stoat/lib";
import { cva } from "styled-system/css";

import { Column, Form2, MenuItem, Notice } from "@revolt/ui";

import {
  CONTENT_REPORT_REASONS,
  ModerationNotice,
  ReportForm,
  ReportTarget,
  TargetPreview,
  USER_REPORT_REASONS,
  useReasonStrings,
} from "./ReportContentShared";

/**
 * First step of the report flow: pick a reason and give details
 */
export function ReportContentForm(props: {
  target: ReportTarget;
  /**
   * Message the user was selected from, if any
   */
  contextMessage?: MessageI;
  group: ReportForm;
  onNext: () => void;
  onReportMessageInstead: () => void;
}) {
  const { t } = useLingui();
  const strings = useReasonStrings();

  const reasons = () =>
    props.target instanceof User ? USER_REPORT_REASONS : CONTENT_REPORT_REASONS;

  // eslint-disable-next-line solid/reactivity
  const submit = Form2.useSubmitHandler(props.group, () => props.onNext());

  return (
    <form
      onSubmit={submit}
      data-component="report-content"
      data-part="root"
      data-step="form"
    >
      <Column>
        <TargetPreview target={props.target} />

        <Show when={props.target instanceof User}>
          <Notice>
            <Trans>
              User reports are for problems with their profile, such as their
              name, avatar or bio. If they said something that breaks the rules,
              report the message instead.
            </Trans>
            <Show when={props.contextMessage}>
              {" "}
              <button
                type="button"
                class={inlineLink()}
                data-component="report-content"
                data-part="link"
                data-action="report-message"
                onClick={() => props.onReportMessageInstead()}
              >
                <Trans>Report this message</Trans>
              </button>
            </Show>
          </Notice>
        </Show>

        <Form2.Select
          label={t`Reason for report`}
          control={props.group.controls.category}
        >
          <MenuItem>
            <Trans>Please select a reason</Trans>
          </MenuItem>
          <For each={reasons()}>
            {(value) => <MenuItem value={value}>{strings[value]}</MenuItem>}
          </For>
        </Form2.Select>

        {/* TODO: use TextEditor? */}
        <Form2.TextField
          name="detail"
          control={props.group.controls.detail}
          label={t`Give us some detail`}
        />

        <ModerationNotice />
      </Column>
    </form>
  );
}

const inlineLink = cva({
  base: {
    display: "inline",
    padding: 0,
    border: "none",
    background: "none",
    font: "inherit",
    color: "var(--markdown-link-color, var(--md-sys-color-primary))",
    textDecoration: "underline",
    cursor: "pointer",
  },
});
