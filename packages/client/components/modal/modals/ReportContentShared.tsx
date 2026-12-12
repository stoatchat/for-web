import { createFormControl, createFormGroup } from "solid-forms";
import { Show } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API, Message as MessageI, Server, User } from "@stoat/lib";
import { cva } from "styled-system/css";

import { Message } from "@revolt/app";
import { Avatar, Column, Initials, Text } from "@revolt/ui";

export type ReportTarget = Server | User | MessageI;

export type ReportReason = API.ContentReportReason | API.UserReportReason;

export const CONTENT_REPORT_REASONS: API.ContentReportReason[] = [
  "Illegal",
  "IllegalGoods",
  "IllegalExtortion",
  "IllegalPornography",
  "IllegalHacking",
  "ExtremeViolence",
  "PromotesHarm",
  "UnsolicitedSpam",
  "Raid",
  "SpamAbuse",
  "ScamsFraud",
  "Malware",
  "Harassment",
  "NoneSpecified",
];

export const USER_REPORT_REASONS: API.UserReportReason[] = [
  "UnsolicitedSpam",
  "SpamAbuse",
  "InappropriateProfile",
  "Impersonation",
  "BanEvasion",
  "Underage",
  "NoneSpecified",
];

export const COMMUNITY_GUIDELINES_URL =
  "https://stoat.chat/legal/community-guidelines";

/**
 * Create the form used across the report flow
 */
export function createReportForm() {
  return createFormGroup({
    category: createFormControl("", { required: true }),
    detail: createFormControl(""),
  });
}

export type ReportForm = ReturnType<typeof createReportForm>;

/**
 * Translated labels for each report reason
 */
export function useReasonStrings(): Record<ReportReason, string> {
  const { t } = useLingui();

  return {
    Illegal: t`Content breaks one or more laws`,
    IllegalGoods: t`Drugs or illegal goods`,
    IllegalExtortion: t`Extortion or blackmail`,
    IllegalPornography: t`Revenge or underage pornography`,
    IllegalHacking: t`Illegal hacking or cracking`,
    ExtremeViolence: t`Extreme violence, gore or animal cruelty`,
    PromotesHarm: t`Promotes harm`,
    UnsolicitedSpam: t`Unsolicited advertising or spam`,
    Raid: t`Raid or spam attack`,
    SpamAbuse: t`Spam or similar platform abuse`,
    ScamsFraud: t`Scams or fraud`,
    Malware: t`Malware or phishing`,
    Harassment: t`Harassment or cyberbullying`,
    NoneSpecified: t`Other`,

    InappropriateProfile: t`User's profile has inappropriate content`,
    Impersonation: t`Impersonation`,
    BanEvasion: t`Ban evasion`,
    Underage: t`Not of minimum age to use the platform`,
  };
}

/**
 * Notice that reports go to platform moderation, not server moderators
 */
export function ModerationNotice() {
  return (
    <div data-component="report-content" data-part="disclaimer">
      <Text class="label" size="small">
        <Trans>
          Reports are sent to the Stoat platform moderation team, not to the
          moderators of any server.
        </Trans>
      </Text>
    </div>
  );
}

/**
 * Preview of the content being reported
 */
export function TargetPreview(props: { target: ReportTarget }) {
  return (
    <Show
      when={!(props.target instanceof MessageI)}
      fallback={
        <div
          class={messagePreview()}
          data-component="report-content"
          data-part="preview"
          data-kind="message"
        >
          <Message preview isLink="hide" message={props.target as MessageI} />
        </div>
      }
    >
      <div
        class={contentContainer()}
        data-component="report-content"
        data-part="preview"
        data-kind={props.target instanceof User ? "user" : "server"}
      >
        {props.target instanceof User ? (
          <>
            <Avatar src={props.target.animatedAvatarURL} size={48} />
            <Column gap="none">
              <span data-component="report-content" data-part="name">
                <Text class="title" size="medium">
                  {props.target.displayName}
                </Text>
              </span>
              <span data-component="report-content" data-part="username">
                <Text class="label">
                  {props.target.username}#{props.target.discriminator}
                </Text>
              </span>
            </Column>
          </>
        ) : props.target instanceof Server ? (
          <>
            <Avatar
              src={props.target.animatedIconURL}
              fallback={<Initials input={props.target.name} />}
              size={48}
            />
            <span data-component="report-content" data-part="name">
              <Text class="title" size="medium">
                {props.target.name}
              </Text>
            </span>
          </>
        ) : null}
      </div>
    </Show>
  );
}

const cardBox = {
  borderRadius: "var(--report-content-card-radius, var(--borderRadius-lg))",
  border:
    "1px solid var(--report-content-card-border-color, var(--md-sys-color-outline-variant))",
  color: "var(--report-content-card-foreground, inherit)",
  background:
    "var(--report-content-card-background, var(--md-sys-color-surface-container-low))",
} as const;

const contentContainer = cva({
  base: {
    ...cardBox,
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    minWidth: 0,
    pointerEvents: "none",
    userSelect: "none",
  },
});

const messagePreview = cva({
  base: {
    ...cardBox,
    display: "flex",
    flexDirection: "column",
    paddingBlock: "var(--gap-md)",
    maxHeight: "200px",
    overflowY: "auto",
    overflowX: "hidden",
    "& > *": {
      pointerEvents: "none",
      userSelect: "none",
    },
  },
});

export const reportSection = cva({
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-sm)",
  },
});

export const reportCard = cva({
  base: {
    ...cardBox,
    padding: "var(--gap-md)",
  },
});
