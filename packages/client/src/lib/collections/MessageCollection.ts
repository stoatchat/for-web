import type { Message as APIMessage } from "stoat-api";

import { Message } from "../classes/Message.js";
import type { HydratedMessage } from "../hydration/message.js";

import { ClassCollection } from "./Collection.js";

/**
 * Collection of Messages
 */
export class MessageCollection extends ClassCollection<
  Message,
  HydratedMessage
> {
  // Message ids grouped by channel, maintained incrementally so consumers
  // can look up a channel's messages without scanning the whole collection.
  // Order is not meaningful here; the Set also makes re-indexing idempotent.
  #byChannel = new Map<string, Set<string>>();

  /**
   * Message ids currently stored for a channel, as a fresh array.
   * @param channelId Channel Id
   * @returns Message ids
   */
  idsForChannel(channelId: string): string[] {
    return [...(this.#byChannel.get(channelId) ?? [])];
  }

  /**
   * Add a message to the per-channel index using its current channelId.
   * No-op when the message has no channelId yet (e.g. a partial) or the
   * collection is closed. Safe to call repeatedly.
   * @param id Id
   */
  indexMessage(id: string): void {
    if (this.closed) return;
    const channelId = this.getUnderlyingObject(id).channelId;
    if (!channelId) return;

    let ids = this.#byChannel.get(channelId);
    if (!ids) {
      ids = new Set();
      this.#byChannel.set(channelId, ids);
    }
    ids.add(id);
  }

  override delete(id: string): void {
    // Capture the channel before super.delete() drops the underlying object
    const channelId = this.getUnderlyingObject(id).channelId;
    super.delete(id);

    if (!channelId) return;
    const ids = this.#byChannel.get(channelId);
    if (!ids) return;
    ids.delete(id);
    if (!ids.size) this.#byChannel.delete(channelId);
  }

  override _clear(): boolean {
    const cleared = super._clear();
    if (cleared) this.#byChannel.clear();
    return cleared;
  }

  /**
   * Fetch message by Id
   * @param channelId Channel Id
   * @param messageId Message Id
   * @returns Message
   */
  async fetch(channelId: string, messageId: string): Promise<Message> {
    const message = this.get(messageId);
    if (message && !this.isPartial(messageId)) return message;

    const data = await this.client.api.get(
      `/channels/${channelId as ""}/messages/${messageId as ""}`,
    );

    return this.getOrCreate(data._id, data, false);
  }

  /**
   * Get or create
   * @param id Id
   * @param data Data
   * @param isNew Whether this object is new
   */
  getOrCreate(id: string, data: APIMessage, isNew = false): Message {
    if (this.has(id) && !this.isPartial(id)) {
      return this.get(id)!;
    } else {
      const instance = new Message(this, id);
      this.create(id, "message", instance, this.client, data);
      this.indexMessage(id);
      if (isNew) this.client.emit("messageCreate", instance);
      return instance;
    }
  }

  /**
   * Get or return partial
   * @param id Id
   */
  getOrPartial(id: string): Message | undefined {
    if (this.has(id)) {
      return this.get(id)!;
    } else if (this.client.options.partials) {
      const instance = new Message(this, id);
      this.create(id, "message", instance, this.client, {
        id,
        partial: true,
      });
      this.indexMessage(id);
      return instance;
    }
  }
}
