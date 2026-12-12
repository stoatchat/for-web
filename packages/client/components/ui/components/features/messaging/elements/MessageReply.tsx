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
import { NonBreakingText } from "@revolt/ui/components/utils";

import { Username } from "../../legacy";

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
      borderInlineStart: "2px solid var(--md-sys-color-outline-variant)",
      borderTop: "2px solid var(--md-sys-color-outline-variant)",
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

const Link = styled("a", {
  base: {
    display: "flex",
    minWidth: 0,
    gap: "var(--gap-md)",
    marginInlineEnd: "var(--gap-lg)",
  },
});

const ReplyMax = 128,
  URLClip = ReplyMax + 8,
  R_Trim = /\s+/g,
  R_LastURL = /(?:^|\s)https?:\/\/[\w_.~!*''();:@&=+$,/?#[%-]+([\s\S]{0,7})$/,
  R_URLEnd = /^[\w_.~!*''();:@&=+$,/?#[%-]+/;

/**
 * Message being replied to
 */
export function MessageReply(props: Props) {
  const renderReplyContent = (content: string) => {
    if (content.length > ReplyMax) {
      const cut = truncateKeepingEmoji(content, URLClip);
      let match, len;

      //Clip without interrupting links
      content =
        (match = cut.match(R_LastURL)) && //Has URL at end
        (match[1] || (len = content.slice(URLClip).match(R_URLEnd)?.[0].length)) //Remaining length
          ? content.slice(0, URLClip + (len || -match[1].length)) + " ..." //Ensure full link
          : cut.slice(0, ReplyMax) + "..."; //No link
    }

    return renderSimpleMarkdown(content.replace(R_Trim, " "));
  };

  return (
    <Base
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
            class={user()}
            use:floating={floatingUserMenusFromMessage(props.message!)}
          >
            <Avatar src={props.message!.avatarURL} size={14} />
            <NonBreakingText>
              <Username
                colour={props.message!.roleColour!}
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
          <Link href={props.message!.path}>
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
