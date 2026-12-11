import { createSignal, Show } from "solid-js";

import { ServerMember, User } from "@stoat/lib";
import { css, cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useLingui } from "@lingui/solid/macro";
import {
  Avatar,
  OverflowingText,
  Ripple,
  Row,
  Tooltip,
  typography,
  UserStatus,
} from "@revolt/ui";
import { BadgeRow } from "./BadgeRow";

export function BannerHeader(props: {
  user: User;
  member?: ServerMember;
  bannerUrl?: string;
  onClick?: (e: MouseEvent) => void;
  onClickAvatar?: (e: MouseEvent) => void;
}) {
  const { t } = useLingui();

  const [isCopied, setIsCopied] = createSignal(false);

  function copyUsername() {
    navigator.clipboard.writeText(
      `${props.user.username}#${props.user.discriminator}`,
    );
  }

  function onUsernameClick(e: MouseEvent) {
    e.stopPropagation();
    copyUsername();
    setIsCopied(true);

    setTimeout(() => {
      setIsCopied(false);
    }, 2000);
  }

  const pronouns = () => props.member?.pronouns ?? props.user.pronouns;
  const isOnline = () =>
    props.user.online && props.user.status?.presence !== "Invisible";

  const presence = () => {
    if (!props.user.status) return t`Invisible`;
    switch (props.user.status?.presence) {
      case "Online":
        return t`Online`;
      case "Focus":
        return t`Focus`;
      case "Busy":
        return t`Do Not Disturb`;
      case "Idle":
        return t`Idle`;
      default:
        return "Online";
    }
  };

  return (
    <div class={Base()}>
      <div
        class={css({
          isolation: "isolate",
          position: "relative",
          marginBottom: "calc(-48px + var(--gap-lg))",
        })}
      >
        <Banner
          style={{
            "background-image": `url('${props.bannerUrl}'), linear-gradient(90deg, var(--md-sys-color-primary), var(--md-sys-color-secondary))`,
          }}
          isLink={typeof props.onClick !== "undefined"}
          onClick={props.onClick}
        >
          <Show when={typeof props.onClick !== "undefined"}>
            <Ripple />
          </Show>
        </Banner>
        <div class={InsetAvatarBase()}>
          <Avatar
            src={props.user.animatedAvatarURL}
            size={96}
            onClick={props.onClickAvatar}
            interactive={props.user.avatar && !!props.onClickAvatar}
            border={"var(--md-sys-color-surface-container-low)"}
          />
          <Show when={props.user.status?.text}>
            <div class={StatusSpeechBubble()}>
              <p>{props.user.status?.text}</p>
            </div>
          </Show>
        </div>
      </div>{" "}
      <Row align gap="lg">
        <UserDetails>
          <h3
            class={css(typography.raw({ class: "headline", size: "medium" }), {
              fontWeight: 600,
            })}
          >
            {props.member?.displayName ??
              props.user.displayName ??
              props.user.username}
          </h3>
          <Row wrap align>
            <UsernameContainer>
              <Tooltip
                content={isCopied() ? t`Copied!` : t`Click to copy username`}
                placement="top"
              >
                <Username onClick={onUsernameClick}>
                  {props.user.username}#{props.user.discriminator}
                </Username>
              </Tooltip>
            </UsernameContainer>
            <BadgeRow user={props.user} />
            <Show when={isOnline()}>
              <div class={InfoPill({ type: "presence" })}>
                <UserStatus
                  size={"12"}
                  status={props.user.status?.presence ?? "Online"}
                />
                {presence()}
              </div>
            </Show>
            <Show when={pronouns()}>
              <div class={InfoPill({ type: "pronouns" })}>
                <OverflowingText>{pronouns() ?? ""}</OverflowingText>
              </div>
            </Show>
          </Row>
        </UserDetails>
      </Row>
    </div>
  );
}

const Base = cva({
  base: {
    minWidth: 0,
    minHeight: 0,
  },
});

const InsetAvatarBase = cva({
  base: {
    display: "flex",
    gap: "var(--gap-sm)",
    transform: "translateY(-48px)",
    zIndex: 2,
  },
});

const Banner = styled("div", {
  base: {
    // for <Ripple />:
    position: "relative",

    userSelect: "none",

    height: "120px",
    padding: "var(--gap-lg)",

    display: "flex",
    width: "100%",
    flexDirection: "column",
    justifyContent: "end",

    backgroundSize: "cover",
    backgroundPosition: "center",

    borderRadius: "var(--borderRadius-lg)",

    color: "white",
  },
  variants: {
    isLink: {
      true: {
        cursor: "pointer",
      },
    },
  },
});

const StatusSpeechBubble = cva({
  base: {
    ...typography.raw({ class: "body", size: "large" }),

    display: "flex",
    alignSelf: "flex-start",
    alignItems: "flex-start",
    marginTop: "56px",
    backgroundColor: "var(--md-sys-color-secondary-container)",
    color: "var(--md-sys-color-on-secondary-container)",
    height: "min-content",
    width: "max-content",
    maxWidth: "25ch",
    padding: "8px 16px",
    borderRadius:
      "var(--borderRadius-xs) var(--borderRadius-lg) var(--borderRadius-lg) var(--borderRadius-lg)",
  },
});

const UserDetails = styled("div", {
  base: {
    ...typography.raw(),

    flexGrow: 1,
    display: "flex",
    lineHeight: "1rem",
    gap: "var(--gap-xs)",
    flexDirection: "column",
  },
});

const UsernameContainer = styled("div", {
  base: {
    flexShrink: 0,
  },
});

const Username = styled("span", {
  base: {
    ...typography.raw({ class: "body", size: "large" }),
    _hover: {
      textDecoration: "underline",
    },
  },
});

const InfoPill = cva({
  base: {
    ...typography.raw({ class: "label", size: "large" }),
    display: "inline-flex",
    alignItems: "center",
    gap: "var(--gap-sm)",
    minWidth: 0,
    borderRadius: "var(--borderRadius-full)",
    padding: "var(--gap-xs) var(--gap-md)",
    lineHeight: "1rem",
    textAlign: "right",
    fontWeight: "500",
  },
  variants: {
    type: {
      pronouns: {
        backgroundColor: "var(--md-sys-color-secondary-container)",
        color: "var(--md-sys-color-on-secondary-container)",
      },
      presence: {
        backgroundColor: "var(--md-sys-color-surface-container-high)",
        color: "var(--md-sys-color-on-surface)",
      },
    },
  },
});
