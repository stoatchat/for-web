import { createMemo, Match, Switch } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { API, EncryptError } from "@stoat/lib";

import { AuthError } from "@revolt/state/stores/Auth";

import { useDurationFormat } from "./durations";

const RE_BREAK = /\s*\n\s*/g;

/**
 * Parse JSON API errors from raw strings or Error messages
 */
export function cleanError(error: unknown) {
  const raw =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : undefined;

  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    } catch {
      // Ignore JSON parse errors
    }
  }
  return error;
}

/** Any error we can translate */
type KnownError =
  | API.Error
  | AuthError
  | EncryptError
  | { type: "SocketError" }
  | { type: "ViewingAsRole" };

/**
 * Translate any error
 */
export function useError() {
  const { t } = useLingui();
  const duration = useDurationFormat();

  return (error: unknown, context?: string) => {
    error = cleanError(error);
    console.error(error);

    // TODO: HTTP errors

    // handle rate limit errors
    if (
      error &&
      typeof error === "object" &&
      !("type" in error) &&
      typeof (error as { retry_after?: unknown }).retry_after === "number"
    ) {
      const retryAfter = (error as { retry_after: number }).retry_after;
      if (Number.isFinite(retryAfter) && retryAfter > 0) {
        const time = duration({ seconds: Math.ceil(retryAfter / 1000) });
        return t`You are being rate limited. Please try again in ${time}.`;
      }
      return t`You are being rate limited. Please try again later.`;
    }

    // handle Revolt API errors
    if (typeof (error as { type: never })?.type === "string") {
      const err = error as KnownError;

      switch (err.type) {
        case "AlreadyFriends":
          return t`Already friends with this user.`;
        case "AlreadyInGroup":
          return t`You're already part of this group.`;
        case "AlreadyInServer":
          return t`You're already part of this server.`;
        case "AlreadyOnboarded":
          return t`Your user has already been created? Try logging in again or refreshing the app.`;
        case "AlreadyPinned":
          return t`This message is already pinned.`;
        case "AlreadySentRequest":
          return t`You've already sent a request to this user.`;
        case "Banned":
          if (context === "discover")
            return t`You may not submit this item to discover.`;
          return t`You are banned from this server.`;
        case "Blocked":
          return t`You have this user blocked.`;
        case "BlockedByOther":
          return t`This user has blocked you.`;
        case "BotIsPrivate":
          return t`This bot is private and can only be added by the creator.`;
        case "CannotEditMessage":
          return t`Cannot edit this message.`;
        case "CannotGiveMissingPermissions":
          return t`You cannot give yourself missing permissions.`;
        case "CannotJoinCall":
          return t`You cannot join this call.`;
        case "CannotRemoveYourself":
          return t`You cannot remove yourself.`;
        case "CannotReportYourself":
          return t`You cannot report yourself.`;
        case "CannotTimeoutYourself":
          return t`You cannot timeout yourself.`;
        case "DatabaseError":
          return t`Database error, please contact support. (${err.location})`;
        case "DiscriminatorChangeRatelimited":
          return t`Your discriminator change has been ratelimited, please try again later.`;
        case "DuplicateNonce":
          return t`This has already been sent.`;
        case "EmptyMessage":
          return t`This message is empty and has not been sent.`;
        case "FailedValidation":
          return t`Something is wrong with your request, ${err.error}.`;
        case "FeatureDisabled":
          return t`This feature is currently disabled.`;
        case "FileTypeNotAllowed":
          return t`This file type is not allowed.`;
        case "GroupTooLarge":
          return t`This group is too large, you can have up to ${err.max} users.`;
        case "ImageProcessingFailed":
          return t`Failed to process the image you provided.`;
        case "InternalError":
          return t`An internal error occurred. (${err.location})`;
        case "InvalidCredentials":
          return t`Provided email or password is wrong.`;
        case "InvalidSession":
          return t`Your session ended, possibly because you logged out on another device. Log in again to continue.`;
        case "InvalidUsername":
          return t`This username is not allowed.`;
        case "MissingPermission":
        case "MissingUserPermission":
          return t`You do not have permission to do this.`;
        case "NoEffect":
          return t`That action had no effect.`;
        case "NotElevated":
          return t`Your role ranking is too low to take this action.`;
        case "NotFound":
          return t`Could not find what you requested.`;
        case "ReachedMaximumBots":
          return t`You've reached your personal bot limit.`;
        case "UsernameTaken":
          return t`This username is already taken.`;
        case "TooManyEmoji":
          return t`You can't have more than ${err.max} emojis on this server.`;
        case "TooManyChannels":
          return t`You can't have more than ${err.max} channels on this server.`;
        case "TooManyServers":
          return t`You can't be in more than ${err.max} servers, please leave one and try again.`;
        case "TooManyPendingFriendRequests":
          return t`You've sent too many friend requests, the maximum is ${err.max}`;
        case "PayloadTooLarge":
          return t`Your message is too long, please remove some characters and try again.`;
        case "ShortPassword":
          return t`The password is too short.`;
        case "LockedOut":
          return t`You have been locked out for entering a wrong password multiple times. Please wait a couple minutes and try again.`;
        case "CompromisedPassword":
          return t`This password has previously appeared in security leaks, please use another password.`;
        case "UnverifiedAccount":
          return t`This account is not activated! Please check your account's inbox and try again.`;
        case "TotpAlreadyEnabled":
          return t`Multi-factor authentication is already enabled for this account.`;
        case "AuthError":
          switch (err.name) {
            case "save_fail":
              return t`Encountered a problem while saving previous session.`;
            case "dup_login":
              return t`Whoops, you're already logged in as this user!`;
            case "ses_not_found":
              return t`User session not found. Try switching users or logging in again.`;
            default:
              return `AuthError: ${err.name}`;
          }
        case "SocketError":
          return t`The web socket was unable to connect to the backend.`;
        case "ViewingAsRole":
          return t`You can't make changes while viewing as a role.`;
        case "ContactSupport":
          switch (err.locale) {
            case "discover.bot_removal_approved":
              return t`The bot is already on discover, the user must contact support to have it removed`;
            case "discover.bot_removal_removed":
              return t`The bot has been removed from discover by moderators, the user must contact support.`;
            case "discover.server_removal_approved":
              return t`The server is already on discover, the user must contact support to have it removed.`;
            case "discover.server_removal_removed":
              return t`The server has been removed from discover by moderators, the user must contact support.`;
            case "discover.declined_apply_again":
              return t`The Discover request was declined. Declined requests cannot be removed, but the user may submit again.`;
            case "discover.cannot_auto_remove":
              return t`The Discover request is approved or the item has been removed from discover. In either case, the user must contact support.`;
            case "discover.removed_cannot_apply":
              return t`The item was removed by moderators, and as such future applications are prohibited. Contact support for more information.`;
            default:
              return t`Your request failed. Please contact support.`;
          }
        case "EncryptError":
          switch (err.name) {
            case "bad_version":
              return t`Invalid e2ee protocol version.`;
            case "no_key":
              return t`No encryption key!`;
            default:
              return `EncryptionError: ${err.name}`;
          }

        // unreachable errors (in theory)
        case "FileTooLarge":
        case "FileTooSmall":
        case "InvalidFlagValue":
        case "InvalidOperation":
        case "InvalidProperty":
        case "InvalidRole":
        case "IsBot":
        case "IsNotBot":
        case "LabelMe":
        case "NoEmbedData":
        case "NotAuthenticated":
        case "NotFriends":
        case "NotInGroup":
        case "NotOwner":
        case "NotPinned":
        case "NotPrivileged":
        case "ProxyError":
        case "TooManyAttachments": // todo: maybe handle these:
        case "TooManyEmbeds":
        case "TooManyReplies":
        case "TooManyRoles": // ... to here
        case "UnknownAttachment":
        case "UnknownChannel":
        case "UnknownMessage":
        case "UnknownServer":
        case "UnknownUser":
        case "VosoUnavailable":
          return err.type + " " + err.location;

        default:
          return t`Uncaught Stoat error: ${err.type}`;
      }
    }

    // pass-through pre-localised errors with new Error({ message: <> })
    if (typeof (error as { message: never })?.message === "string") {
      const message = (error as { message: string }).message.trim();
      if (message) return message;
    } else if (typeof error === "string") {
      //Strip HTML from string
      const p = document.createElement("html");
      p.innerHTML = error;
      p.querySelector("head")?.remove();
      p.querySelector("[role=contentinfo]")?.remove();
      error = p.textContent!.trim().replace(RE_BREAK, ". ");
    }

    return t`Something went wrong! ${error}`;
    // revert to `Try again later.` later
    // need to capture envelopes properly
  };
}

type TranslatedErrorProps = {
  error: unknown;
};

export function TranslatedError(props: TranslatedErrorProps) {
  const err = useError();

  const errorString = createMemo(() => {
    const clean = cleanError(props.error);

    if (
      (clean as { type?: never } | undefined)?.type &&
      typeof (clean as { type: never }).type === "string"
    ) {
      const err = clean as API.Error;

      return err;
    }

    return err(props.error);
  });

  return (
    <Switch fallback={errorString() as string}>
      <Match when={typeof errorString() !== "string"}>
        <Switch fallback={err(props.error)}>
          <Match when={(errorString() as API.Error).type === "BlockedByShield"}>
            <Trans>
              This sign up is marked as spam. Please see{" "}
              <a
                href="https://support.stoat.chat/kb/safety/blocked-for-spam"
                target="_blank"
                rel="noreferrer"
              >
                this support article.
              </a>
            </Trans>
          </Match>
        </Switch>
      </Match>
    </Switch>
  );
}
