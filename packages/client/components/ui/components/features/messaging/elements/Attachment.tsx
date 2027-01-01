import { Match, Show, Switch, createSignal } from "solid-js";

import { File, ImageEmbed, Message, VideoEmbed } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useLingui } from "@lingui/solid/macro";

import { MessageContextMenu, useMessage } from "@revolt/app";
import { isMarkdown } from "@revolt/markdown";
import { useModals } from "@revolt/modal";
import {
  Column,
  IconButton,
  SizedContent,
  Spoiler,
  Symbol,
  Tooltip,
} from "@revolt/ui";

import { FileInfo } from "./FileInfo";
import { TextFile } from "./TextFile";

/**
 * List of attachments
 */
export const AttachmentContainer = styled(Column, {
  base: {
    borderRadius: "var(--borderRadius-md)",
    color:
      "var(--attachment-foreground, var(--md-sys-color-on-secondary-container))",
    alignSelf: "start",
    width: "var(--attachment-width, 420px)",
    maxWidth: "100%",
    overflow: "hidden",

    "& audio": {
      width: "100%",
    },
  },
  variants: {
    dynamic: {
      grow: {
        width: "auto",
        minWidth: "min(420px, 100%)",
      },
      shrink: {
        width: "auto",
        maxWidth: "min(420px, 100%)",
      },
    },
  },
});

/**
 * Render a given list of files
 */
export function Attachment(props: { file: File; message?: Message }) {
  const { openModal } = useModals();
  const { reactPicker } = useMessage();

  return (
    <Switch fallback={`Could not render ${props.file.metadata.type}!`}>
      <Match when={props.file.metadata.type === "Image"}>
        <SizedContent
          width={(props.file.metadata as ImageEmbed).width}
          height={(props.file.metadata as ImageEmbed).height}
        >
          <Show when={props.file.isSpoiler}>
            <Spoiler contentType="Image" />
          </Show>
          {/* TODO: Images should be bundled together, probably in a separate component? */}
          <img
            class={css({ cursor: "pointer" })}
            onClick={() =>
              openModal({
                type: "image_viewer",
                file: props.file,
              })
            }
            loading="lazy"
            src={props.file.createFileURL()}
            use:floating={{
              contextMenu: () => (
                <MessageContextMenu
                  message={props.message}
                  reactPicker={reactPicker}
                  file={props.file}
                />
              ),
            }}
          />
        </SizedContent>
      </Match>
      <Match when={props.file.metadata.type === "Video"}>
        <SizedContent
          width={(props.file.metadata as VideoEmbed).width}
          height={(props.file.metadata as VideoEmbed).height}
        >
          <Show when={props.file.isSpoiler}>
            <Spoiler contentType="Video" />
          </Show>
          {/* TODO: style video player */}
          <video
            controls
            playsinline
            preload="metadata"
            src={props.file.originalUrl}
            use:floating={{
              contextMenu: () => (
                <MessageContextMenu
                  message={props.message}
                  reactPicker={reactPicker}
                  file={props.file}
                />
              ),
            }}
          />
        </SizedContent>
      </Match>
      <Match when={props.file.metadata.type === "Audio"}>
        <AttachmentContainer data-component="message" data-part="attachment">
          <FileInfo file={props.file} />
          {/* TODO: style audio player */}
          <audio
            controls
            src={props.file.originalUrl}
            use:floating={{
              contextMenu: () => (
                <MessageContextMenu
                  message={props.message}
                  reactPicker={reactPicker}
                  file={props.file}
                />
              ),
            }}
          />
        </AttachmentContainer>
      </Match>
      <Match when={props.file.metadata.type === "File"}>
        <AttachmentContainer
          data-component="message"
          data-part="attachment"
          dynamic="shrink"
        >
          <FileInfo file={props.file} />
        </AttachmentContainer>
      </Match>
      <Match when={props.file.metadata.type === "Text"}>
        <TextFileViewer file={props.file} />
      </Match>
    </Switch>
  );
}

function TextFileViewer(props: { file: File }) {
  const [showMarkdownViewer, setShowMarkdownViewer] = createSignal(false);
  const { t } = useLingui();

  return (
    <div
      data-component="message"
      data-part="attachment"
      class={css({
        display: "flex",
        flexDirection: "column",
        overflow: "clip",
        borderRadius: "var(--borderRadius-md)",
        color: "var(--attachment-foreground, var(--md-sys-color-on-surface))",
        alignSelf: "start",
        width: "100%",
        maxWidth: "var(--attachment-text-max-width, 500px)",
        height: "auto",
        maxHeight: "var(--attachment-text-max-height, 500px)",
        transition: "height var(--transitions-fast)",
      })}
    >
      <FileInfo
        file={props.file}
        filled
        extraActions={
          <Show when={isMarkdown(props.file.filename)}>
            <Tooltip
              placement="top"
              content={
                showMarkdownViewer() ? t`Show source file` : t`Show preview`
              }
            >
              <IconButton
                data-component="message"
                data-part="attachment-action"
                data-action="toggle-preview"
                data-selected={showMarkdownViewer() || undefined}
                variant="tonal"
                selected={showMarkdownViewer()}
                onPress={() => setShowMarkdownViewer((prev) => !prev)}
              >
                <Symbol>
                  <Show when={showMarkdownViewer()} fallback={"preview"}>
                    preview_off
                  </Show>
                </Symbol>
              </IconButton>
            </Tooltip>
          </Show>
        }
      />
      <TextFile file={props.file} showRenderedContent={showMarkdownViewer()} />
    </div>
  );
}
