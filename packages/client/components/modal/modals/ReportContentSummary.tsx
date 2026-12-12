import { Match, Show, Switch } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { Message as MessageI, Server, User } from "@stoat/lib";
import { cva } from "styled-system/css";

import { Column, Text } from "@revolt/ui";

import {
  COMMUNITY_GUIDELINES_URL,
  ModerationNotice,
  ReportForm,
  ReportReason,
  reportSection,
  ReportTarget,
  TargetPreview,
  useReasonStrings,
} from "./ReportContentShared";

/**
 * Second step of the report flow: review the report and confirm it is accurate
 */
export function ReportContentSummary(props: {
  target: ReportTarget;
  group: ReportForm;
}) {
  const strings = useReasonStrings();

  return (
    <Column
      data-component="report-content"
      data-part="root"
      data-step="confirm"
    >
      <Text>
        <Trans>Review your report before submitting.</Trans>{" "}
        <Trans>
          By submitting this report you confirm that it is accurate and made in
          good faith. Please follow our{" "}
          <a
            href={COMMUNITY_GUIDELINES_URL}
            target="_blank"
            rel="noreferrer"
            class={link()}
            data-component="report-content"
            data-part="link"
          >
            Community Guidelines
          </a>{" "}
          and do not submit false or duplicate reports.
        </Trans>
      </Text>

      <section
        class={reportSection()}
        data-component="report-content"
        data-part="section"
        data-kind="target"
      >
        <Text class="label">
          <Switch>
            <Match when={props.target instanceof User}>
              <Trans>Selected User</Trans>
            </Match>
            <Match when={props.target instanceof Server}>
              <Trans>Selected Server</Trans>
            </Match>
            <Match when={props.target instanceof MessageI}>
              <Trans>Selected Message</Trans>
            </Match>
          </Switch>
        </Text>
        <TargetPreview target={props.target} />
      </section>

      <section
        class={reportSection()}
        data-component="report-content"
        data-part="section"
        data-kind="category"
      >
        <Text class="label">
          <Trans>Report Category</Trans>
        </Text>
        <Text>
          {strings[props.group.controls.category.value as ReportReason]}
        </Text>
      </section>

      <Show when={props.group.controls.detail.value}>
        <section
          class={reportSection()}
          data-component="report-content"
          data-part="section"
          data-kind="details"
        >
          <Text class="label">
            <Trans>Additional Details</Trans>
          </Text>
          <Text>{props.group.controls.detail.value}</Text>
        </section>
      </Show>

      <ModerationNotice />
    </Column>
  );
}

const link = cva({
  base: {
    color: "var(--markdown-link-color, var(--md-sys-color-primary))",
  },
});
