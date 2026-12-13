import { JSX, Match, Show, Switch } from "solid-js";

import { useLingui } from "@lingui/solid/macro";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useMessage } from "@revolt/app";
import { useDevice } from "@revolt/common";
import { Ripple, typography } from "@revolt/ui/components/design";
import { Column, Row } from "@revolt/ui/components/layout";
import {
  HookScope,
  NonBreakingText,
  OverflowingText,
  Symbol,
  Time,
} from "@revolt/ui/components/utils";

import { MessageToolbar } from "./MessageToolbar";

interface CommonProps {
  /**
   * Whether this is the tail of another message
   */
  tail?: boolean;

  /**
   * Whether to move the username and related to the left
   *
   * If you want to hide it completely, add a <Match when={true} /> to infoMatch
   */
  compact?: boolean;

  /**
   * Whether this message should be treated as a link
   */
  isLink?: boolean | "hide";
}

type Props = CommonProps & {
  /**
   * Avatar URL
   */
  avatar: JSX.Element;

  /**
   * Pronouns
   */
  pronouns?: string;

  /**
   * Username element
   */
  username: JSX.Element;

  /**
   * Message content
   */
  children: JSX.Element;

  /**
   * Message header
   */
  header?: JSX.Element;

  /**
   * Message info line
   */
  info?: JSX.Element;

  /**
   * Timestamp message was sent at
   */
  timestamp: Date | JSX.Element;

  /**
   * Date message was edited at
   */
  edited?: Date;

  /**
   * Whether this message mentions the user
   */
  mentioned?: boolean;

  /**
   * Whether this message should be highlighted
   */
  highlight?: boolean;

  /**
   * Whether this message is being edited
   */
  editing?: boolean;

  /**
   * Send status of this message
   */
  sendStatus?: "sending" | "failed";

  /**
   * Whether we are hovering this message
   */
  onHover?: (hovering: boolean) => void;

  /**
   * Component to render message context menu
   */
  contextMenu?: () => JSX.Element;

  ref?: HTMLDivElement;

  /**
   * Additional match cases for the inline-start information element
   */
  infoMatch?: JSX.Element;

  /**
   * Reference time to render timestamps from
   */
  _referenceTime?: number;
};

/**
 * Message container layout
 */
const base = cva({
  base: {
    position: "relative",

    display: "flex",
    flexDirection: "column",

    padding: "2px 0",
    background: "transparent",
    borderRadius: "var(--message-radius, var(--borderRadius-md))",
    minHeight: "1em",

    transition: "background-color var(--transitions-fast)",

    "& a:hover": {
      // internal links opt out by setting --_link-hover-decoration: none
      textDecoration: "var(--_link-hover-decoration, underline)",
    },

    "&:hover .Toolbar": {
      display: "flex",
    },
  },
  variants: {
    tail: {
      true: {},
    },
    mentioned: {
      true: {
        background:
          "var(--message-mention-background, var(--md-sys-color-primary-container))",
        color:
          "var(--message-mention-foreground, var(--md-sys-color-on-primary-container))",

        "& :is(.msginfo, .msgreply)": {
          color:
            "var(--message-mention-foreground, var(--md-sys-color-on-primary-container))",
          "&.msgreply::before": {
            borderInlineStartColor:
              "color-mix(in srgb, var(--md-sys-color-on-surface-variant), transparent 75%)",
            borderTopColor:
              "color-mix(in srgb, var(--md-sys-color-on-surface-variant), transparent 75%)",
          },
        },
      },
    },
    highlight: {
      true: {
        animation: "highlightMessage 3s",

        "& .msginfo": {
          animation: "highlightMessageInfo 3s",
        },
      },
    },
    sendStatus: {
      failed: {
        color: "var(--message-failed-foreground, var(--md-sys-color-error))",
      },
      sending: {
        color: "var(--message-sending-foreground, var(--md-sys-color-outline))",
      },
      sent: {
        color: "var(--message-foreground, var(--md-sys-color-on-surface))",
      },
    },
    isLink: {
      true: {
        cursor: "pointer",
        userSelect: "none",
        position: "relative",

        "& *": {
          pointerEvents: "none",
        },
      },
      false: {
        marginTop: "var(--message-group-spacing)",

        "&:hover": {
          background:
            "var(--message-hover-background, var(--md-sys-color-surface-container))",
          color:
            "var(--message-hover-foreground, var(--md-sys-color-on-surface))",
          "& .msginfo": {
            color:
              "var(--message-info-foreground, var(--md-sys-color-outline))",
          },
          "& .msgreply": {
            color:
              "var(--message-hover-foreground, var(--md-sys-color-on-surface))",
          },
        },
      },
      hide: {},
    },
    iOSTouch: {
      true: {
        "-webkit-touch-callout": "none",
        "-webkit-user-select": "none",
        "user-select": "none",
      },
    },
  },
  compoundVariants: [
    {
      // only here, as group spacing from `isLink: false` takes precedence
      tail: true,
      isLink: [true, "hide"],
      css: {
        marginTop: 0,
      },
    },
  ],
  defaultVariants: {
    isLink: false,
    sendStatus: "sent",
  },
});

/**
 * Left-side information or avatar
 */
const Info = styled("div", {
  base: {
    display: "flex",
    flexShrink: 0,
    justifyContent: "end",
    padding: "2px var(--gap-sm)",
  },
  variants: {
    tail: {
      true: {
        padding: 0,
      },
    },
    compact: {
      true: {},
      false: {
        width: "var(--message-avatar-column-width, 54px)",
      },
    },
  },
  defaultVariants: {
    compact: false,
  },
});

/**
 * Right-side message content
 */
const Body = styled("div", {
  base: {
    flexGrow: 1,
    display: "flex",
    flexDirection: "column",

    minWidth: 0,
    overflow: "hidden",
    paddingInlineEnd: "var(--gap-lg)",
  },
  variants: {
    editing: {
      true: {
        flexGrow: 1,
        overflow: "visible",
      },
    },
  },
});

const Content = styled("div", {
  base: {
    minWidth: 0,
    display: "flex",
    gap: "var(--gap-sm)",
    flexDirection: "column",

    ...typography.raw({ class: "_messages" }),
  },
});

/**
 * Information text
 */
const infoText = cva({
  base: {
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-sm)",

    color: "var(--message-info-foreground, var(--md-sys-color-outline))",

    ...typography.raw({ class: "body", size: "small" }),
  },
  variants: {
    prefix: {
      true: {
        width: "calc(7ch * var(--gap-sm))",
        fontSize: "0.7em",

        overflow: "hidden",
        overflowWrap: "none",

        display: "block",
        textAlign: "right",
        marginTop: "0.15em",
      },
    },
    hidden: {
      true: {
        opacity: 0,
        transition: "var(--transitions-fast) opacity",

        _groupHover: {
          opacity: 1,
        },
      },
    },
    shrink: {
      true: {
        flexGrow: 1,
        flexBasis: 0,
        maxWidth: "fit-content",
      },
    },
  },
});

/**
 * Additional styles for compact mode
 */
const CompactInfo = styled(Row, {
  base: {
    flexShrink: 0,
    marginTop: "-2px",
    height: "fit-content",
    paddingInline: "var(--gap-lg) 0",
  },
});

/**
 * Component to show avatar, username, timestamp and content
 */
export function MessageContainer(props: Props) {
  const { t } = useLingui();
  const { message } = useMessage();
  const { isMobile, isIOSTouch } = useDevice();

  return (
    <HookScope value="message">
      <div
        id={message?.id}
        ref={props.ref}
        data-component="message"
        data-part="root"
        data-tail={props.tail || undefined}
        data-compact={props.compact || undefined}
        data-mentioned={props.mentioned || undefined}
        data-highlight={props.highlight || undefined}
        data-editing={props.editing || undefined}
        data-send-status={props.sendStatus}
        data-system={!!message?.systemMessage || undefined}
        data-bot={!!message?.author?.bot || undefined}
        data-webhook={!!message?.webhook || undefined}
        data-own={message?.author?.self || undefined}
        onMouseEnter={() => props.onHover && props.onHover(true)}
        onMouseLeave={() => props.onHover && props.onHover(false)}
        class={
          "group " +
          base({
            tail: props.tail,
            mentioned: props.mentioned,
            highlight: props.highlight,
            sendStatus: props.sendStatus,
            isLink: props.isLink,
            iOSTouch: isIOSTouch,
          })
        }
        use:floating={{ contextMenu: props.contextMenu }}
      >
        <Show
          when={
            !isMobile &&
            message &&
            props.isLink !== true &&
            props.isLink !== "hide"
          }
        >
          <MessageToolbar />
        </Show>

        <Show when={props.isLink}>
          <Ripple />
        </Show>

        {props.header}
        <Row>
          <Info
            data-component="message"
            data-part="gutter"
            tail={props.tail}
            compact={props.compact}
          >
            <Switch fallback={props.avatar}>
              {props.infoMatch ?? <Match when={false} children={null} />}
              <Match when={props.compact}>
                <CompactInfo gap="sm" align>
                  <div
                    class={"msginfo " + infoText()}
                    data-component="message"
                    data-part="timestamp"
                    use:floating={{
                      tooltip: {
                        placement: "top",
                        content: () => (
                          <Column>
                            <span>
                              {t`Sent`}{" "}
                              <Time
                                format="datetime"
                                value={props.timestamp}
                                referenceTime={props._referenceTime}
                              />
                            </span>
                            <Show when={props.edited}>
                              <span>
                                {t`Edited`}{" "}
                                <Time
                                  format="datetime"
                                  value={props.edited}
                                  referenceTime={props._referenceTime}
                                />
                              </span>
                            </Show>
                          </Column>
                        ),
                        aria: "",
                      },
                    }}
                  >
                    <Time
                      format="time"
                      value={props.timestamp}
                      referenceTime={props._referenceTime}
                    />
                  </div>
                  {props.username}
                  {props.info}
                  <Show when={props.edited}>
                    <Symbol size={16}>edit</Symbol>
                  </Show>
                </CompactInfo>
              </Match>
              <Match when={props.tail}>
                <div
                  class={
                    "msginfo " +
                    infoText({ hidden: !props.edited, prefix: true })
                  }
                  data-component="message"
                  data-part="timestamp"
                  use:floating={{
                    tooltip: {
                      placement: "top",
                      content: () => (
                        <Column>
                          <span>
                            {t`Sent`}{" "}
                            <Time
                              format="datetime"
                              value={props.timestamp}
                              referenceTime={props._referenceTime}
                            />
                          </span>
                          <Show when={props.edited}>
                            <span>
                              {t`Edited`}{" "}
                              <Time
                                format="datetime"
                                value={props.edited}
                                referenceTime={props._referenceTime}
                              />
                            </span>
                          </Show>
                        </Column>
                      ),
                      aria: "",
                    },
                  }}
                >
                  <Show
                    when={props.edited}
                    fallback={
                      <Time
                        value={props.timestamp}
                        format="time"
                        referenceTime={props._referenceTime}
                      />
                    }
                  >
                    (edited)
                  </Show>
                </div>
              </Match>
            </Switch>
          </Info>
          <Body editing={props.editing}>
            <Show when={!props.tail && !props.compact}>
              <Row gap="sm" align>
                <OverflowingText>{props.username}</OverflowingText>
                <NonBreakingText
                  class={"msginfo " + infoText()}
                  data-component="message"
                  data-part="info"
                >
                  {props.info}
                </NonBreakingText>
                <Show when={props.pronouns}>
                  <OverflowingText
                    class={"msginfo " + infoText({ shrink: true })}
                    data-component="message"
                    data-part="pronouns"
                  >
                    <span>{props.pronouns}</span>
                    <span>·</span>
                  </OverflowingText>
                </Show>
                <NonBreakingText class={"msginfo " + infoText()}>
                  <Show
                    when={props.timestamp instanceof Date}
                    fallback={props.timestamp as JSX.Element}
                  >
                    <span
                      data-component="message"
                      data-part="timestamp"
                      use:floating={{
                        tooltip: {
                          placement: "top",
                          content: () => (
                            <>
                              {t`Sent`}{" "}
                              <Time
                                format="datetime"
                                value={props.timestamp}
                                referenceTime={props._referenceTime}
                              />
                            </>
                          ),
                          aria: "",
                        },
                      }}
                    >
                      <Time
                        format="calendar"
                        value={props.timestamp}
                        referenceTime={props._referenceTime}
                      />
                    </span>
                  </Show>
                  <Show when={props.edited}>
                    <span
                      data-component="message"
                      data-part="edited"
                      use:floating={{
                        tooltip: {
                          placement: "top",
                          content: () => (
                            <>
                              {t`Edited`}{" "}
                              <Time
                                format="datetime"
                                value={props.edited}
                                referenceTime={props._referenceTime}
                              />
                            </>
                          ),
                          aria: "",
                        },
                      }}
                    >
                      (edited)
                    </span>
                  </Show>
                </NonBreakingText>
              </Row>
            </Show>
            <Content data-component="message" data-part="content">
              {props.children}
            </Content>
          </Body>
        </Row>
      </div>
    </HookScope>
  );
}
