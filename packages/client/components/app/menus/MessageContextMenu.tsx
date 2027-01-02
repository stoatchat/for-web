import { Trans, useLingui } from "@lingui/solid/macro";
import { Accessor, For, Match, Show, Switch } from "solid-js";

import {
  File,
  ImageEmbed,
  Message,
  VideoEmbed,
  WebsiteEmbed,
} from "@stoat/lib";

import { useClient, useUser } from "@revolt/client";
import { gifboxIdFromUrl } from "@revolt/common/lib/gifbox";
import { useInstance } from "@revolt/instance";
import { CustomEmoji, UnicodeEmoji } from "@revolt/markdown/emoji";
import { useModals } from "@revolt/modal";
import { useState } from "@revolt/state";
import { isCustomEmoji, Symbol, useSnackbar } from "@revolt/ui";
import { MediaPickerProps } from "@revolt/ui/components/features/messaging/composition/picker/CompositionMediaPicker";

import {
  ContextMenu,
  ContextMenuButton,
  ContextMenuDivider,
  ContextMenuSubMenu,
} from "./ContextMenu";
import { GifboxContextMenuItems } from "./shared/GifboxContextMenu";

// TODO: This context menu should really be split out into two, a message and a file menu.

/**
 * Context menu for messages
 */
export function MessageContextMenu(props: {
  message?: Message;
  reactPicker?: Accessor<MediaPickerProps | undefined>;
  file?: File | ImageEmbed | VideoEmbed | WebsiteEmbed;
  gif?: WebsiteEmbed;
  gifWebm?: string;
  link?: string;
}) {
  const user = useUser();
  const state = useState();
  const instance = useInstance();
  const client = useClient();
  const snackbar = useSnackbar();
  const { t } = useLingui();
  const { openModal, showError } = useModals();

  /**
   * Reply to this message
   */
  function reply() {
    state.draft.addReply(props.message!, user()!.id);
  }

  /**
   * Mark message as unread
   */
  function markAsUnread() {
    props.message!.ack(true, false, true);
  }

  /**
   * Copy message contents to clipboard
   */
  function copyText() {
    navigator.clipboard.writeText(props.message!.content);
  }

  /**
   * Report the message
   */
  function report() {
    openModal({
      type: "report_content",
      target: props.message!,
      client: client(),
    });
  }

  /**
   * Delete the message
   */
  function deleteMessage(ev: MouseEvent) {
    if (ev.shiftKey) {
      props.message!.delete();
    } else {
      openModal({
        type: "delete_message",
        message: props.message!,
      });
    }
  }

  /**
   * Pin/unpin the message
   */
  function pinMessage(ev: MouseEvent) {
    if (ev.shiftKey) {
      if (props.message!.pinned) {
        props.message!.unpin().catch(showError);
      } else {
        props.message!.pin().catch(showError);
      }
    } else {
      openModal({
        type: "pin_message",
        message: props.message!,
      });
    }
  }

  /**
   * Open message in Stoat Admin Panel
   */
  function openAdminPanel() {
    window.open(
      `https://admin.stoatinternal.com/panel/inspect/message/${props.message!.id}`,
      "_blank",
    );
  }

  /**
   * Copy message link to clipboard
   */
  function copyMessageLink() {
    navigator.clipboard.writeText(
      instance.href(
        `${
          props.message!.server ? `/server/${props.message!.server?.id}` : ""
        }/channel/${props.message!.channelId}/${props.message!.id}`,
      ),
    );
  }

  /**
   * Copy message id to clipboard
   */
  function copyId() {
    navigator.clipboard.writeText(props.message!.id);
  }

  /**
   * Opens the file preview in a new tab
   */
  function openFile() {
    window.open(getFileUrl(), "_blank");
  }

  /**
   * Copies the link to the original url of the file
   */
  function copyFileLink() {
    navigator.clipboard.writeText(getFileUrl());
  }

  /**
   * Re-encode an image as PNG, which every clipboard accepts
   */
  function convertToPng(blob: Blob) {
    return new Promise<Blob>((resolve, reject) => {
      const c = document.createElement("canvas"),
        ctx = c.getContext("2d"),
        img = new Image();

      img.onload = () => {
        c.width = img.width;
        c.height = img.height;
        ctx!.drawImage(img, 0, 0);
        URL.revokeObjectURL(img.src);
        c.toBlob(
          (b) =>
            b ? resolve(b) : reject(new Error("Failed to convert image")),
          "image/png",
        );
      };

      img.onerror = reject;
      img.src = URL.createObjectURL(blob);
    });
  }

  /**
   * Download the file from `url` and insert it to the user's clipboard
   */
  function copyFile(url: string, type = "application/octet-stream") {
    try {
      // ClipboardItem.supports is missing before iOS 17.4
      const supported =
        typeof ClipboardItem.supports === "function"
          ? ClipboardItem.supports(type)
          : ["image/png", "text/plain", "text/html"].includes(type);

      const clipType = supported
        ? type
        : type.startsWith("image/")
          ? "image/png"
          : // Workaround for copying unsupported formats to the clipboard
            // See: https://developer.chrome.com/blog/web-custom-formats-for-the-async-clipboard-api
            `web ${type}`;

      const blob = fetch(url)
        .then((res) => {
          if (!res.ok)
            throw new Error(`Failed to download file: ${res.statusText}.`);
          return res.blob();
        })
        .then((b) => {
          if (clipType === "image/png" && b.type !== "image/png")
            return convertToPng(b);
          // The clipboard rejects a blob whose type doesn't match its key
          return new Blob([b], { type: clipType.replace(/^web /, "") });
        });

      // Safari drops the user gesture after an await, so write straight away
      // and let the clipboard wait for the download
      navigator.clipboard
        .write([new ClipboardItem({ [clipType]: blob })])
        .then(() => snackbar.show({ message: t`Copied file to clipboard` }))
        .catch(showError);
    } catch (error) {
      showError(error);
    }
  }

  /**
   * Get the preview URL of a file or embed.
   */
  function getFileUrl(): string {
    let url: string = "";

    if (props.file instanceof File) {
      url = props.file.previewUrl;
    } else if (
      props.file instanceof ImageEmbed ||
      props.file instanceof VideoEmbed ||
      (props.file instanceof WebsiteEmbed &&
        props.file.specialContent?.type === "GIF")
    ) {
      url = props.file.url!;
    }

    return url;
  }

  /**
   * Gifbox GIF ID of the file, if it is a Gifbox embed
   */
  function gifboxId() {
    if (props.file instanceof WebsiteEmbed) {
      return (
        gifboxIdFromUrl(props.file.originalUrl) ??
        gifboxIdFromUrl(props.file.url)
      );
    }

    if (props.file instanceof ImageEmbed || props.file instanceof VideoEmbed) {
      return gifboxIdFromUrl(props.file.url);
    }
  }

  function copyLink() {
    navigator.clipboard.writeText(props.link ?? "");
  }

  return (
    <ContextMenu>
      <Show when={props.file}>
        <Show when={props.gif}>
          {(favourite) => (
            <>
              <ContextMenuButton
                icon={
                  <Symbol
                    size={16}
                    fill={!state.favourites.hasGif(favourite())}
                  >
                    star
                  </Symbol>
                }
                onClick={() =>
                  state.favourites.toggleGif(favourite(), props.gifWebm)
                }
              >
                <Show
                  when={state.favourites.hasGif(favourite())}
                  fallback={<Trans>Favourite GIF</Trans>}
                >
                  <Trans>Unfavourite GIF</Trans>
                </Show>
              </ContextMenuButton>
              <ContextMenuDivider />
            </>
          )}
        </Show>
        {/* Gifbox GIFs get "Open in Gifbox" and "Copy link to GIF" instead */}
        <Show when={!gifboxId()}>
          <ContextMenuButton
            icon={<Symbol size={16}>open_in_new</Symbol>}
            onClick={openFile}
          >
            <Trans>Open file</Trans>
          </ContextMenuButton>
          <ContextMenuButton
            icon={<Symbol size={16}>link</Symbol>}
            onClick={copyFileLink}
          >
            <Trans>Copy link to file</Trans>
          </ContextMenuButton>
        </Show>
        <Show when={props.file instanceof File}>
          <a
            target="_blank"
            download={(props.file as File)?.filename}
            href={(props.file as File)?.originalUrl}
          >
            <ContextMenuButton icon={<Symbol size={16}>download</Symbol>}>
              <Trans>Save file</Trans>
            </ContextMenuButton>
          </a>
          <ContextMenuButton
            icon={<Symbol size={16}>content_copy</Symbol>}
            onClick={() =>
              copyFile(
                (props.file as File)!.originalUrl,
                (props.file as File)!.contentType,
              )
            }
          >
            <Trans>Copy file</Trans>
          </ContextMenuButton>
        </Show>
        <Show when={gifboxId()}>
          {(id) => <GifboxContextMenuItems id={id()} />}
        </Show>

        <Show when={props.link || props.message}>
          <ContextMenuDivider />
        </Show>
      </Show>
      <Show when={props.link}>
        <ContextMenuButton
          icon={<Symbol size={16}>link</Symbol>}
          onClick={copyLink}
        >
          <Trans>Copy link</Trans>
        </ContextMenuButton>

        <ContextMenuDivider />
      </Show>
      <Show when={props.message}>
        <Show when={props.message!.channel?.havePermission("SendMessage")}>
          <ContextMenuButton
            icon={<Symbol size={16}>reply</Symbol>}
            onClick={reply}
          >
            <Trans>Reply</Trans>
          </ContextMenuButton>
        </Show>
        <ContextMenuButton
          icon={<Symbol size={16}>mark_chat_unread</Symbol>}
          onClick={markAsUnread}
        >
          <Trans>Mark as unread</Trans>
        </ContextMenuButton>
        <ContextMenuButton
          icon={<Symbol size={16}>content_copy</Symbol>}
          onClick={copyText}
        >
          <Trans>Copy text</Trans>
        </ContextMenuButton>

        <ContextMenuDivider />

        <Show
          when={
            props.reactPicker && props.message?.channel?.havePermission("React")
          }
        >
          <ContextMenuButton
            icon={<Symbol size={16}>mood</Symbol>}
            onClick={(e) => props.reactPicker!()?.onClickEmoji(e)}
          >
            <Trans>React</Trans>
          </ContextMenuButton>
        </Show>

        <Show
          when={
            props.message!.author?.self &&
            props.message!.channel?.havePermission("SendMessage")
          }
        >
          <ContextMenuButton
            icon={<Symbol size={16}>edit</Symbol>}
            onClick={() => state.draft.setEditingMessage(props.message!)}
          >
            <Trans>Edit message</Trans>
          </ContextMenuButton>
        </Show>
        <Show
          when={
            (props.message!.channel?.type === "DirectMessage" &&
              !props.message!.channel.recipient?.isSystem) ||
            props.message!.channel?.havePermission("ManageMessages")
          }
        >
          <ContextMenuButton
            icon={<Symbol size={16}>pin_invoke</Symbol>}
            onClick={pinMessage}
          >
            <Switch fallback={<Trans>Pin message</Trans>}>
              <Match when={props.message!.pinned}>
                <Trans>Unpin message</Trans>
              </Match>
            </Switch>
          </ContextMenuButton>
        </Show>
        <Show
          when={
            props.message!.reactions.size &&
            props.message!.channel?.havePermission("ManageMessages")
          }
        >
          <ContextMenuSubMenu
            icon={<Symbol size={16}>delete_sweep</Symbol>}
            onClick={() => props.message!.clearReactions()}
            destructive
            buttonContent={<Trans>Remove reaction</Trans>}
          >
            <For each={[...props.message!.reactions.keys()]}>
              {(key) => (
                <ContextMenuButton
                  onClick={() => props.message!.unreact(key, true)}
                >
                  <Switch fallback={<UnicodeEmoji emoji={key} />}>
                    <Match when={isCustomEmoji(key)}>
                      <CustomEmoji id={key} />
                    </Match>
                  </Switch>
                </ContextMenuButton>
              )}
            </For>
          </ContextMenuSubMenu>
        </Show>
        <Show
          when={
            props.message!.reactions.size &&
            props.message!.channel?.havePermission("ManageMessages")
          }
        >
          <ContextMenuButton
            icon={<Symbol size={16}>sentiment_content</Symbol>}
            onClick={() => props.message!.clearReactions()}
            destructive
          >
            <Trans>Remove all reactions</Trans>
          </ContextMenuButton>
        </Show>
        <Show
          when={
            props.message!.author?.self ||
            props.message!.channel?.havePermission("ManageMessages")
          }
        >
          <ContextMenuButton
            icon={<Symbol size={16}>delete</Symbol>}
            onClick={deleteMessage}
            destructive
          >
            <Trans>Delete message</Trans>
          </ContextMenuButton>
        </Show>
        <Show
          when={!props.message!.author?.self && !props.message!.systemMessage}
        >
          <ContextMenuButton
            icon={<Symbol size={16}>report</Symbol>}
            onClick={report}
            destructive
          >
            <Trans>Report message</Trans>
          </ContextMenuButton>
        </Show>
        <ContextMenuDivider />
        <Show when={state.settings.getValue("advanced:admin_panel")}>
          <ContextMenuButton
            icon={<Symbol size={16}>shield</Symbol>}
            onClick={openAdminPanel}
          >
            <Trans>Admin Panel</Trans>
          </ContextMenuButton>
        </Show>
        <ContextMenuButton
          icon={<Symbol size={16}>share</Symbol>}
          onClick={copyMessageLink}
        >
          <Trans>Copy message link</Trans>
        </ContextMenuButton>
        <Show when={state.settings.getValue("advanced:copy_id")}>
          <ContextMenuButton
            icon={<Symbol size={16}>badge</Symbol>}
            onClick={copyId}
          >
            <Trans>Copy message ID</Trans>
          </ContextMenuButton>
        </Show>
      </Show>
    </ContextMenu>
  );
}
