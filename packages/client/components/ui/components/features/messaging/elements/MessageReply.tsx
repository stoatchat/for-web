import { BiSolidFile } from "solid-icons/bi";
import { Match, Show, Switch } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { type Message } from "@stoat/lib";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { floatingUserMenusFromMessage } from "@revolt/app/menus/UserContextMenu";
import { renderSimpleMarkdown } from "@revolt/markdown";
import { truncateKeepingEmoji } from "@revolt/markdown/emoji/util";
import { Avatar, typography } from "@revolt/ui/components/design";
import { NonBreakingText, usePart } from "@revolt/ui/components/utils";

import { Username } from "../../legacy";

import { messageAuthorColour } from "./authorColour";

interface Props {
  /**
   * Message that was replied to
   */
  message?: Message;

  /**
   * Whether it was mentioned
   */
  mention?: boolean;

  /**
   * Whether to hide the left side reply indicator
   */
  noDecorations?: boolean;

  /**
   * Whether to inherit the parent container's text colour
   */
  preview?: boolean;
}

export const Base = styled("div", {
  base: {
    ...typography.raw({ class: "_messages" }),
    maxHeight: "1.5em",
    overflow: "hidden",
    minWidth: 0,
    flexGrow: 1,
    display: "flex",
    userSelect: "none",
    alignItems: "center",
    gap: "var(--gap-sm)",
    color: "var(--md-sys-color-on-surface)",
    "& a:link": {
      textDecoration: "none",
    },
    "&::before": {
      width: "22px",
      height: "12px",
      flexShrink: 0,
      alignSelf: "flex-end",
      borderStartStartRadius: "4px",
      borderInlineStart:
        "2px solid var(--message-reply-line-color, var(--md-sys-color-outline-variant))",
      borderTop:
        "2px solid var(--message-reply-line-color, var(--md-sys-color-outline-variant))",
    },
  },
  variants: {
    noDecorations: {
      true: {},
      false: {
        "&::before": {
          content: '""',
          display: "block",
          marginInlineEnd: "6px",
          marginInlineStart: "30px",
        },
      },
    },
    preview: {
      true: {
        color: "inherit",
      },
      false: {},
    },
  },
  defaultVariants: {
    noDecorations: false,
  },
});

const user = cva({
  base: {
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-sm)",
  },
});

const Attachments = styled("em", {
  base: {
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--gap-sm)",
    whiteSpace: "nowrap",
  },
});

/**
 * Link styling
 */
const Link = styled("a", {
  base: {
    display: "flex",
    minWidth: 0,
    alignItems: "center",
    gap: "var(--gap-md)",
  },
});

/**
 * Message being replied to
 */
export function MessageReply(props: Props) {
  const part = usePart();
  const renderReplyContent = (content: string) => {
    if (content.length > 128) {
      content = truncateKeepingEmoji(content, 128) + "...";
    }

    return renderSimpleMarkdown(content.replace(/\n/g, " "));
  };

  return (
    <Base
      {...part("reply")}
      class="msgreply"
      noDecorations={props.noDecorations}
      preview={props.preview}
    >
      <Switch fallback={<Trans>Message not loaded, click to jump</Trans>}>
        <Match when={props.message?.author?.relationship === "Blocked"}>
          <Trans>Blocked User</Trans>
        </Match>
        <Match when={props.message}>
          <div
            {...part("reply-author")}
            class={user()}
            use:floating={floatingUserMenusFromMessage(props.message!)}
          >
            <Avatar
              hookPart="reply-avatar"
              src={props.message!.avatarURL}
              size={14}
            />
            <NonBreakingText>
              <Username
                colour={props.message!.roleColour!}
                textClass={messageAuthorColour}
                username={
                  (props.mention ? "@" : "") +
                  (props.message!.masquerade?.name ??
                    props.message!.member?.nickname ??
                    props.message!.author?.displayName ??
                    props.message!.username)
                }
              />
            </NonBreakingText>
          </div>
          <Link {...part("reply-content")} href={props.message!.path}>
            <Show when={props.message!.attachments}>
              <Attachments>
                <BiSolidFile size={16} />
                <Switch fallback={<Trans>Sent an attachment</Trans>}>
                  <Match when={props.message!.attachments!.length > 1}>
                    <Trans>Sent multiple attachments</Trans>
                  </Match>
                </Switch>
              </Attachments>
            </Show>
            <Show when={props.message!.content}>
              <ReplyContent>
                {renderReplyContent(props.message!.content!)}
              </ReplyContent>
            </Show>
          </Link>
        </Match>
      </Switch>
    </Base>
  );
}

const ReplyContent = styled("div", {
  base: {
    overflow: "hidden",
    alignItems: "center",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
  },
});
