import { Match, Show, Switch } from "solid-js";

import { TextEmbed as TextEmbedClass, WebsiteEmbed } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { Markdown } from "@revolt/markdown";
import { RenderAnchor } from "@revolt/markdown/plugins/anchors";
import { useModals } from "@revolt/modal";
import { Text } from "@revolt/ui/components/design";
import { Column } from "@revolt/ui/components/layout";
import { OverflowingText, SizedContent } from "@revolt/ui/components/utils";

import { MessageContextMenu } from "@revolt/app";
import { Attachment } from "./Attachment";
import { SpecialEmbed } from "./SpecialEmbed";

const Base = styled("div", {
  base: {
    "--colour": "var(--md-sys-color-primary)",
    width: "fit-content",

    display: "flex",
    maxWidth: "calc(min(100%, 420px))",
    flexDirection: "row",
    gap: "var(--gap-md)",
    padding: "var(--gap-md) var(--gap-md) var(--gap-md) 0",
    borderRadius: "var(--borderRadius-md)",
    color: "var(--md-sys-color-on-primary-container)",
    background: "var(--md-sys-color-primary-container)",
    overflow: "clip",
    "&::before": {
      display: "block",
      position: "relative",
      content: "''",
      flexShrink: 0,
      top: "50%",
      transform: "translateY(-50%)",
      height: "calc(100% + (var(--gap-md) * 2))",
      width: "var(--gap-sm)",
      backgroundColor: "var(--colour)",
    },
  },
});

const InformationRow = styled("div", {
  base: {
    display: "flex",
    flexDirection: "row",
    width: "100%",
    alignItems: "center",
    gap: "var(--gap-md)",
  },
});

const Favicon = styled("img", {
  base: {
    width: "14px",
    height: "14px",
    flexShrink: 0,
  },
});

const PreviewImage = styled("img", {
  base: {
    maxWidth: "120px",
    maxHeight: "120px",
    borderRadius: "var(--borderRadius-md)",
  },
});

const Title = styled("span", {
  base: {
    minWidth: 0,
    flexShrink: 1,

    fontSize: "16px",
    color: "var(--md-sys-color-on-primary-container)",
  },
});

const Content = styled(Column, {
  base: {
    minWidth: 0,
  },
});

const Description = styled("div", {
  base: {
    fontSize: "12px",
    overflow: "hidden",
    wordWrap: "break-word",
  },
});

/**
 * Text Embed
 */
export function TextEmbed(props: { embed: TextEmbedClass | WebsiteEmbed }) {
  const { openModal } = useModals();

  return (
    <Base style={{ "--colour": props.embed.colour }}>
      <Content gap="md" grow>
        <Show
          when={
            props.embed.type === "Website" &&
            (props.embed as WebsiteEmbed).siteName
          }
        >
          <InformationRow>
            <Show when={props.embed.iconUrl}>
              <Favicon
                loading="lazy"
                draggable={false}
                src={props.embed.proxiedIconURL}
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            </Show>
            <OverflowingText>
              <Text class="label" size="small">
                {(props.embed as WebsiteEmbed).siteName}
              </Text>
            </OverflowingText>
          </InformationRow>
        </Show>

        <Show when={props.embed.title}>
          <InformationRow>
            <Show when={props.embed.iconUrl && props.embed.type !== "Website"}>
              <Favicon
                loading="lazy"
                draggable={false}
                src={props.embed.proxiedIconURL}
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            </Show>
            <Title>
              <RenderAnchor
                class={css({
                  color: "var(--md-sys-color-on-primary-container) !important",
                })}
                href={props.embed.url}
              >
                <OverflowingText>{props.embed.title}</OverflowingText>
              </RenderAnchor>
            </Title>
          </InformationRow>
        </Show>

        <Show when={props.embed.description}>
          <Description>
            <Switch fallback={props.embed.description}>
              <Match when={props.embed.type === "Text"}>
                <div
                  class={css({
                    "& a": {
                      color: "var(--md-sys-color-on-primary-container)",
                    },
                  })}
                >
                  <Markdown content={props.embed.description!} />
                </div>{" "}
              </Match>
            </Switch>
          </Description>
        </Show>

        <Show
          when={
            props.embed.type === "Text" && (props.embed as TextEmbedClass).media
          }
        >
          <Attachment file={(props.embed as TextEmbedClass).media!} />
        </Show>

        <Show when={props.embed.type === "Website"}>
          <Switch>
            <Match
              when={
                (props.embed as WebsiteEmbed).specialContent?.type &&
                (props.embed as WebsiteEmbed).specialContent?.type !== "None"
              }
            >
              <SpecialEmbed embed={props.embed as WebsiteEmbed} />
            </Match>
            <Match when={(props.embed as WebsiteEmbed).video}>
              <SizedContent
                width={(props.embed as WebsiteEmbed).video!.width}
                height={(props.embed as WebsiteEmbed).video!.height}
              >
                <video
                  controls
                  playsinline
                  preload="metadata"
                  use:floating={{
                    contextMenu: () => (
                      <MessageContextMenu
                        file={(props.embed as WebsiteEmbed).video!}
                      />
                    ),
                  }}
                  src={(props.embed as WebsiteEmbed).video!.proxiedURL}
                />
              </SizedContent>
            </Match>
            <Match when={(props.embed as WebsiteEmbed).image?.size === "Large"}>
              <SizedContent
                width={(props.embed as WebsiteEmbed).image!.width}
                height={(props.embed as WebsiteEmbed).image!.height}
              >
                <img
                  src={(props.embed as WebsiteEmbed).image!.proxiedURL}
                  loading="lazy"
                  class={css({ cursor: "pointer" })}
                  use:floating={{
                    contextMenu: () => (
                      <MessageContextMenu
                        file={(props.embed as WebsiteEmbed).image!}
                      />
                    ),
                  }}
                  onClick={() =>
                    openModal({
                      type: "image_viewer",
                      embed: (props.embed as WebsiteEmbed).image!,
                    })
                  }
                />
              </SizedContent>
            </Match>
          </Switch>
        </Show>
      </Content>

      <Show
        when={
          props.embed.type === "Website" &&
          (props.embed as WebsiteEmbed).image?.size === "Preview" &&
          !(props.embed as WebsiteEmbed).video
        }
      >
        <PreviewImage
          src={(props.embed as WebsiteEmbed).image!.proxiedURL}
          loading="lazy"
        />
      </Show>
    </Base>
  );
}
