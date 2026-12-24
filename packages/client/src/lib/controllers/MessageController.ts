import { batch } from "solid-js";

import type { Client } from "../Client.js";

/**
 * Default focus-window size used by {@link MessageController.trim}.
 * The window keeps up to half of this count on either side of the anchor.
 */
export const MESSAGE_TRIM_DEFAULT_COUNT = 200;

/**
 * Number of newest messages per channel that trim always keeps.
 */
export const MESSAGE_TRIM_LATEST_KEEP = 150;

/**
 * Bounds the number of messages retained per channel in the global
 * message collection.
 *
 * Retention keeps the newest {@link MESSAGE_TRIM_LATEST_KEEP} messages for
 * a channel, the focus window recorded by the last {@link trim} call, and
 * any explicitly protected ids. Everything else for the channel is deleted.
 */
export class MessageController {
  #focus = new Map<string, { anchorId: string; count: number }>();
  // Refcounted: several holders may protect the same id at once
  #protected = new Map<string, number>();

  constructor(private client: Client) {}

  /**
   * Record a focus anchor for the channel and trim to it.
   * @param channelId Channel id
   * @param anchorId Message id near the middle of the current view
   * @param count Focus-window size, split evenly on either side of the anchor
   */
  trim(
    channelId: string,
    anchorId: string,
    count = MESSAGE_TRIM_DEFAULT_COUNT,
  ): void {
    if (!channelId || !anchorId) return;

    if (
      this.client.messages.has(anchorId) &&
      !this.client.messages.isPartial(anchorId)
    ) {
      this.#focus.set(channelId, { anchorId, count });
    } else {
      // Anchor is gone or only a partial: fall back to the newest-keep rule
      this.#focus.delete(channelId);
    }

    this.#apply(channelId);
  }

  /**
   * Trim a channel after a message arrives, re-applying the stored focus.
   * @param channelId Channel id
   */
  trimOnReceive(channelId: string): void {
    this.#apply(channelId);
  }

  /**
   * Drop the stored focus for a channel and trim to the newest-keep rule.
   * @param channelId Channel id
   */
  clearFocus(channelId: string): void {
    this.#focus.delete(channelId);
    this.#apply(channelId);
  }

  /**
   * Never delete this message id during trim.
   * @param id Message id
   */
  protect(id: string): void {
    this.#protected.set(id, (this.#protected.get(id) ?? 0) + 1);
  }

  /**
   * Stop protecting this message id. Each call undoes one {@link protect}.
   * @param id Message id
   */
  unprotect(id: string): void {
    const count = (this.#protected.get(id) ?? 0) - 1;
    if (count <= 0) this.#protected.delete(id);
    else this.#protected.set(id, count);
  }

  /**
   * Whether this message id is currently protected.
   * @param id Message id
   */
  isProtected(id: string): boolean {
    return this.#protected.has(id);
  }

  /**
   * Drop all recorded focus and protected ids.
   * @internal
   */
  dispose(): void {
    this.#focus.clear();
    this.#protected.clear();
  }

  #apply(channelId: string): void {
    const collection = this.client.messages;
    if (collection.closed) return;

    // idsForChannel returns a fresh array, so deleting below is safe
    const ids = collection.idsForChannel(channelId);
    if (!ids.length) return;

    // ULIDs sort by time, so a string sort gives chronological order
    ids.sort((a, b) => a.localeCompare(b));

    const keep = new Set<string>();
    for (const id of ids.slice(-MESSAGE_TRIM_LATEST_KEEP)) keep.add(id);

    const focus = this.#focus.get(channelId);
    if (focus) {
      // The anchor may have been deleted since the focus was recorded;
      // fall back to the nearest remaining message.
      let index = ids.indexOf(focus.anchorId);
      if (index === -1) {
        index = ids.findIndex((id) => id.localeCompare(focus.anchorId) >= 0);
        if (index === -1) index = ids.length - 1;
      }

      const radius = Math.floor(focus.count / 2);
      for (
        let i = Math.max(0, index - radius);
        i <= Math.min(ids.length - 1, index + radius);
        i++
      ) {
        keep.add(ids[i]);
      }
    }

    for (const id of ids) {
      if (this.#protected.has(id)) keep.add(id);
    }

    batch(() => {
      for (const id of ids) {
        if (!keep.has(id)) collection.delete(id);
      }
    });
  }
}
