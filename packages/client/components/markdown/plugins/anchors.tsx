import { JSX, Show, splitProps } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { MessageEmbed } from "@stoat/lib";
import { cva } from "styled-system/css";

import { MessageContextMenu, useMessage } from "@revolt/app";
import { useClient } from "@revolt/client";
import { getChannelIcon } from "@revolt/common/lib/channels";
import { DefaultHost, useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { trimURL } from "@revolt/modal/modals/LinkWarning";
import { paramsFromPathname } from "@revolt/routing";
import { useState } from "@revolt/state";
import { Avatar, Embed, Symbol } from "@revolt/ui";
import { Invite } from "@revolt/ui/components/features/messaging/elements/Invite";

const link = cva({
  base: {
    cursor: "pointer",
    color: "var(--md-sys-color-primary)",
    _hover: {
      textDecorationColor: "currentColor",
    },
  },
});

const internalLink = cva({
  base: {
    verticalAlign: "bottom",

    gap: "4px",
    paddingLeft: "2px",
    paddingRight: "6px",
    alignItems: "center",
    display: "inline-flex",
    textDecoration: "none !important",

    cursor: "pointer",
    fontWeight: 600,
    borderRadius: "var(--borderRadius-lg)",
    fill: "var(--md-sys-color-on-primary-fixed)",
    color: "var(--md-sys-color-on-primary-fixed)",
    background: "var(--md-sys-color-primary-fixed-dim)",
  },
});

function inAppScope(link: URL, root: string): boolean {
  return (
    [
      root,
      "https://stoat.chat",
      "https://beta.stoat.chat",
      "https://old.stoat.chat",
      "https://revolt.chat",
      "https://app.revolt.chat",
    ].includes(link.origin) &&
    /\/(i|app|home|pwa|dev|invite|bot|friends|server|channel)\/?/.test(
      link.pathname,
    )
  );
}

export function RenderAnchor(
  props: {
    disabled?: boolean;
    embeds?: MessageEmbed[];
    node?: Element;
  } & JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
) {
  /* eslint-disable solid/reactivity */
  /* eslint-disable solid/components-return-once */

  const text = Array.isArray(props.children) && props.children[0]?.toString(),
    plainLink = text === props.href && !props.disabled;

  const instance = useInstance();

  // Handle empty link
  if (
    !props.href ||
    (props.node &&
      !text &&
      // Nested anchor, continue down the stack
      [...props.node.children].find((el) => el.tagName === "a"))
  )
    return props.children;

  // Test internal link
  try {
    let url = new URL(props.href),
      internal = false;

    // Only allow http, https, mailto, and tel protocols
    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:" &&
      url.protocol !== "mailto:" &&
      url.protocol !== "tel:"
    )
      return props.children;

    // Remap discover links to native links
    if (url.origin === "https://rvlt.gg" || url.origin === "https://stt.gg") {
      if (/^\/[\w\d]+$/.test(url.pathname)) {
        url = new URL(`/invite${url.pathname}`, instance.origin);
      } else if (url.pathname.startsWith("/discover")) {
        url = new URL(url.pathname, instance.origin);
      }
    }

    // Determine whether it's in our scope
    if (inAppScope(url, instance.origin)) {
      const client = useClient(),
        params = paramsFromPathname(url.pathname);

      // HOTFIX: This code should have been in multi-instance, not the instance pr.
      // This hotfix ensures that the host matches the url hostname and remote urls
      // are rendered as external links
      params.host = url.hostname;
      // END HOTFIX

      params.host ||= DefaultHost;
      const remote = params.host !== (instance.host || DefaultHost);

      if (params.exactChannel) {
        const channel = () => client().channels.get(params.channelId!);
        const internalUrl = () => {
          // HOTFIX: See above
          // Override remote links until multi-tenant implemented.
          if (remote) {
            return new URL(
              `https://${params.host}` +
                (channel()?.serverId ? `/server/${channel()!.serverId}` : "") +
                `/channel/${params.channelId}` +
                (params.exactMessage && params.messageId
                  ? `/${params.messageId}`
                  : ""),
              location.origin,
            ).href;
          }
          // END HOTFIX
          return new URL(
            `/i/${params.host}` +
              (channel()?.serverId ? `/server/${channel()!.serverId}` : "") +
              `/channel/${params.channelId}` +
              (params.exactMessage && params.messageId
                ? `/${params.messageId}`
                : ""),
            location.origin,
          ).href;
        };
        return (
          <Show
            when={remote || channel()}
            fallback={
              <span class={internalLink()}>
                <Symbol>tag</Symbol>
                <Trans>Private Channel</Trans>
              </span>
            }
          >
            <LinkComponent
              class={internalLink()}
              disabled={props.disabled}
              href={internalUrl()}
              // HOTFIX: See above
              target={remote ? "_blank" : void 0}
              // END HOTFIX
            >
              <Symbol>
                {remote ? "tag" : getChannelIcon(channel(), "mention")}
              </Symbol>
              {remote ? <Trans>Remote Channel</Trans> : channel()!.name}
              {params.exactMessage && (
                <>
                  <Symbol size={14} position="relative" top="1px">
                    chevron_right
                  </Symbol>
                  <Symbol size={14} position="relative" top="1px">
                    chat
                  </Symbol>
                </>
              )}
            </LinkComponent>
          </Show>
        );
      } else if (params.exactServer) {
        const server = () => client().servers.get(params.serverId!);
        const internalUrl = () =>
          new URL(
            `/i/${params.host}/server/${params.serverId}`,
            location.origin,
          ).href;

        return (
          <Show
            when={remote || server()}
            fallback={
              <span class={internalLink()}>
                <Symbol size={14} position="relative" top="1px">
                  people
                </Symbol>
                <Trans>Unknown Server</Trans>
              </span>
            }
          >
            <LinkComponent
              class={internalLink()}
              disabled={props.disabled}
              href={internalUrl()}
              title={props.title}
            >
              {remote ? (
                <>
                  <Symbol size={14} position="relative" top="1px">
                    people
                  </Symbol>
                  <Trans>Remote Server</Trans>
                </>
              ) : (
                <>
                  <Avatar size={16} src={server()!.iconURL} />
                  {server()!.name}
                </>
              )}
            </LinkComponent>
          </Show>
        );
      } else if (params.inviteId && plainLink) {
        return <Invite code={params.inviteId} />;
      }
      internal = true;
    }

    //Inline link embed
    if (plainLink && props.embeds) {
      const href = trimURL(url, true);
      for (let i = 0, l = props.embeds.length, em; i < l; ++i) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        em = props.embeds[i] as any;
        if (trimURL(em.originalUrl || em.url, true) === href) {
          props.embeds.splice(i, 1);
          return <Embed embed={em} link={url} />;
        }
      }
    }

    // All other links
    const state = useState();
    const { openModal } = useModals();

    function onHandleWarning(
      event: MouseEvent & { currentTarget: HTMLAnchorElement },
    ) {
      if (event.button === 0 || event.button === 1) {
        event.preventDefault();
        event.stopPropagation();

        openModal({
          type: "link_warning",
          url,
          display: text || url.href,
        });
      }
    }

    const destUrl = trimURL(url);

    //Override internal URL
    if (internal)
      url = new URL(url.pathname + url.search + url.hash, location.origin);

    return (
      <Show
        when={internal || state.linkSafety.isTrusted(url)}
        fallback={
          <LinkComponent
            children={props.node ? text : props.children}
            class={link() + (props.class ? ` ${props.class}` : "")}
            dest={destUrl}
            href={internal ? trimURL(url) : destUrl}
            disabled={props.disabled}
            onClick={onHandleWarning}
            onAuxClick={onHandleWarning}
            title={props.title}
          />
        }
      >
        <LinkComponent
          children={props.node ? text : props.children}
          class={link() + (props.class ? ` ${props.class}` : "")}
          disabled={props.disabled}
          dest={destUrl}
          href={internal ? trimURL(url) : destUrl}
          title={props.title}
          target={"_blank"}
          rel="noreferrer"
        />
      </Show>
    );

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (_) {
    // invalid URL
    return props.children;
  }
}

function LinkComponent(
  props: {
    disabled?: boolean;
    dest?: string;
  } & JSX.AnchorHTMLAttributes<HTMLAnchorElement>,
) {
  const { message, reactPicker } = useMessage();
  const [localProps, remoteProps] = splitProps(props, ["disabled", "dest"]);
  if (localProps.disabled) {
    return <span class={remoteProps.class}>{remoteProps.children}</span>;
  }
  return (
    <a
      use:floating={
        message
          ? {
              contextMenu: () => (
                <MessageContextMenu
                  message={message}
                  reactPicker={reactPicker}
                  link={localProps.dest}
                />
              ),
            }
          : undefined
      }
      {...remoteProps}
    />
  );
}
