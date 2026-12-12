import { createSignal, Match, onCleanup, Switch } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { API, Message as MessageI, Server, User } from "@stoat/lib";

import { Dialog, DialogProps, Form2, HookScope } from "@revolt/ui";

import { useModals } from "..";
import { Modals } from "../types";

import { ReportContentForm } from "./ReportContentForm";
import {
  CONTENT_REPORT_REASONS,
  createReportForm,
  ReportTarget,
} from "./ReportContentShared";
import { ReportContentSummary } from "./ReportContentSummary";
import { ReportContentThanks } from "./ReportContentThanks";

type Step = "form" | "confirm" | "done";

/**
 * Modal to report content
 */
export function ReportContentModal(
  props: DialogProps & Modals & { type: "report_content" },
) {
  const { showError } = useModals();

  const group = createReportForm();
  const [step, setStep] = createSignal<Step>("form");
  const [submitting, setSubmitting] = createSignal(false);

  // the target can change if the user chooses to report the message instead
  // eslint-disable-next-line solid/reactivity
  const [target, setTarget] = createSignal<ReportTarget>(props.target);

  // Keep the reported message from being trimmed while the modal is open
  // eslint-disable-next-line solid/reactivity
  for (const message of [props.target, props.contextMessage]) {
    if (!(message instanceof MessageI)) continue;

    const { id } = message;
    // eslint-disable-next-line solid/reactivity
    const controller = props.client.messageController;
    controller.protect(id);
    onCleanup(() => controller.unprotect(id));
  }

  /**
   * User responsible for the reported content, if any (and not ourselves)
   */
  const reportedUser = () => {
    const current = target();
    const user =
      current instanceof User
        ? current
        : current instanceof MessageI
          ? current.author
          : undefined;

    return user && !user.self ? user : undefined;
  };

  /**
   * Report the context message instead of the user, keeping the reason if it still applies
   */
  function reportMessageInstead() {
    if (!props.contextMessage) return;

    const category = group.controls.category.value;
    if (!CONTENT_REPORT_REASONS.includes(category as API.ContentReportReason)) {
      group.controls.category.setValue("");
    }

    setTarget(props.contextMessage);
  }

  function onNext() {
    // a reason is required, but details are optional (even for "Other")
    if (!group.controls.category.value) return;

    setStep("confirm");
  }

  async function onSubmit() {
    setSubmitting(true);

    try {
      const category = group.controls.category.value;
      const detail = group.controls.detail.value;
      const current = target();

      await props.client.api.post("/safety/report", {
        content:
          current instanceof User
            ? {
                type: "User",
                id: current.id,
                report_reason: category as API.UserReportReason,
                message_id: props.contextMessage?.id,
              }
            : current instanceof Server
              ? {
                  type: "Server",
                  id: current.id,
                  report_reason: category as API.ContentReportReason,
                }
              : {
                  type: "Message",
                  id: current.id,
                  report_reason: category as API.ContentReportReason,
                },
        additional_context: detail,
      });

      setStep("done");
    } catch (error) {
      showError(error);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      show={props.show}
      onClose={props.onClose}
      title={
        <Switch>
          <Match when={step() === "confirm"}>
            <Trans>Report summary</Trans>
          </Match>
          <Match when={step() === "done"}>
            <Trans>Thank you</Trans>
          </Match>
          <Match when={target() instanceof User}>
            <Trans>Tell us what's wrong with this user</Trans>
          </Match>
          <Match when={target() instanceof Server}>
            <Trans>Tell us what's wrong with this server</Trans>
          </Match>
          <Match when={target() instanceof MessageI}>
            <Trans>Tell us what's wrong with this message</Trans>
          </Match>
        </Switch>
      }
      actions={
        step() === "form"
          ? [
              { text: <Trans>Cancel</Trans> },
              {
                text: <Trans>Next</Trans>,
                onClick: () => {
                  onNext();
                  return false;
                },
                isDisabled: !Form2.canSubmit(group),
              },
            ]
          : step() === "confirm"
            ? [
                {
                  text: <Trans>Back</Trans>,
                  onClick: () => {
                    setStep("form");
                    return false;
                  },
                },
                {
                  text: <Trans>Submit Report</Trans>,
                  onClick: () => {
                    onSubmit();
                    return false;
                  },
                },
              ]
            : [{ text: <Trans>Done</Trans> }]
      }
      isDisabled={group.isPending || submitting()}
    >
      <HookScope value="report-content">
        <Switch>
          <Match when={step() === "form"}>
            <ReportContentForm
              target={target()}
              contextMessage={props.contextMessage}
              group={group}
              onNext={onNext}
              onReportMessageInstead={reportMessageInstead}
            />
          </Match>
          <Match when={step() === "confirm"}>
            <ReportContentSummary target={target()} group={group} />
          </Match>
          <Match when={step() === "done"}>
            <ReportContentThanks reportedUser={reportedUser()} />
          </Match>
        </Switch>
      </HookScope>
    </Dialog>
  );
}
