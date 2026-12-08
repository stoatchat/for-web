import { type JSX, Match, Show, Switch } from "solid-js";

import { File, MessageEmbed } from "@stoat/lib";
import { styled } from "styled-system/jsx";

import { useLingui } from "@lingui/solid/macro";

import { MARKDOWN_FILE_EXTENSIONS } from "@revolt/markdown";
import { IconButton, Text, typography } from "@revolt/ui/components/design";
import { Column, Row } from "@revolt/ui/components/layout";
import { humanFileSize } from "@revolt/ui/components/utils";
import { Symbol } from "@revolt/ui/components/utils/Symbol";

const InfoRow = styled(Row, {
  base: {
    backgroundColor: "var(--md-sys-color-secondary-container)",
    color: "var(--md-sys-color-on-secondary-container)",
    padding: "var(--gap-md)",
  },
});

const InfoColumn = styled(Column, {
  base: {
    overflow: "hidden",
    "& > *": {
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
    },
  },
});

interface Props {
  /**
   * File information
   */
  file?: File;

  /**
   * Embed information
   */
  embed?: MessageEmbed;
  extraActions?: JSX.Element;
}

/**
 * Information about a given attachment or embed
 */
export function FileInfo(props: Props) {
  const { t } = useLingui();
  const isMarkdown = () =>
    MARKDOWN_FILE_EXTENSIONS.includes(
      props.file?.filename?.split(".")?.at(-1) ?? "",
    );

  function download(url: string, name?: string) {
    const link = document.createElement("a");
    link.href = url;
    link.download = name || "file";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <InfoRow align>
      <Switch fallback={<Symbol size={24}>unknown_document</Symbol>}>
        <Match
          when={
            props.file?.metadata.type === "Image" ||
            props.embed?.type === "Image"
          }
        >
          <Symbol size={24}>images</Symbol>
        </Match>
        <Match
          when={
            props.file?.metadata.type === "Video" ||
            props.embed?.type === "Video"
          }
        >
          <Symbol size={24}>videocam</Symbol>
        </Match>
        <Match when={props.file?.metadata.type === "Audio"}>
          <Symbol size={24}>headphones</Symbol>
        </Match>
        <Match when={props.file?.metadata.type === "Text"}>
          <Show
            when={isMarkdown()}
            fallback={<Symbol size={24}>description</Symbol>}
          >
            <Symbol size={24}>markdown</Symbol>
          </Show>
        </Match>
      </Switch>
      <InfoColumn gap="xs" grow>
        <span class={typography({ class: "title", size: "small" })}>
          {props.file?.filename}
        </span>
        <Show when={props.file?.size}>
          <Text class="label" size="small">
            {humanFileSize(props.file!.size!)}
          </Text>
        </Show>
      </InfoColumn>
      <Show when={props.extraActions}>{props.extraActions}</Show>
      <Show when={props.file}>
        <IconButton
          onPress={() =>
            download(props.file!.originalUrl, props.file!.filename)
          }
          use:floating={{
            tooltip: {
              placement: "top",
              content: t`Download`,
            },
          }}
        >
          <Symbol>download</Symbol>
        </IconButton>
      </Show>
    </InfoRow>
  );
}
