import { describe, expect, test } from "vitest";

import type { Client } from "../Client.js";
import { MessageController } from "./MessageController.js";

const id = (n: number) => String(n).padStart(4, "0");

function setup(count = 400, channelId = "c1") {
  const store = new Map<string, { channelId: string }>();
  for (let n = 0; n < count; n++) store.set(id(n), { channelId });

  const messages = {
    closed: false,
    has: (msgId: string) => store.has(msgId),
    isPartial: () => false,
    idsForChannel: (channelId: string) =>
      [...store.entries()]
        .filter(([, message]) => message.channelId === channelId)
        .map(([msgId]) => msgId),
    delete: (msgId: string) => void store.delete(msgId),
  };

  const controller = new MessageController({
    messages,
  } as unknown as Client);
  return { controller, store };
}

describe("MessageController", () => {
  test("trim keeps newest 150 plus focus window, deletes the rest", () => {
    const { controller, store } = setup();
    controller.trim("c1", id(100), 20); // radius 10: keeps 90..110

    expect(store.has(id(50))).toBe(false);
    expect(store.has(id(100))).toBe(true);
    expect(store.has(id(200))).toBe(false);
    expect(store.has(id(300))).toBe(true);
    expect(store.size).toBe(171); // 21 in window + 150 newest
  });

  test("trimOnReceive re-applies stored focus", () => {
    const { controller, store } = setup();
    controller.trim("c1", id(100), 20);
    store.set(id(400), { channelId: "c1" });

    controller.trimOnReceive("c1");

    expect(store.has(id(100))).toBe(true);
    expect(store.has(id(250))).toBe(false); // fell out of newest 150
    expect(store.has(id(400))).toBe(true);
  });

  test("protected ids survive trim until unprotected", () => {
    const { controller, store } = setup();
    controller.protect(id(50));
    controller.trim("c1", id(100), 20);
    expect(store.has(id(50))).toBe(true);

    controller.unprotect(id(50));
    controller.trimOnReceive("c1");
    expect(store.has(id(50))).toBe(false);
  });

  test("protection is refcounted across holders", () => {
    const { controller, store } = setup();
    controller.protect(id(50));
    controller.protect(id(50));
    controller.unprotect(id(50));
    controller.trim("c1", id(100), 20);
    expect(store.has(id(50))).toBe(true);

    controller.unprotect(id(50));
    controller.trimOnReceive("c1");
    expect(store.has(id(50))).toBe(false);
  });

  test("clearFocus drops the window and keeps newest 150 only", () => {
    const { controller, store } = setup();
    controller.trim("c1", id(100), 20);
    expect(store.has(id(100))).toBe(true);

    controller.clearFocus("c1");

    expect(store.has(id(100))).toBe(false);
    expect(store.size).toBe(150);
  });

  test("missing anchor falls back to newest 150 only", () => {
    const { controller, store } = setup();
    controller.trim("c1", id(9999), 20);

    expect(store.size).toBe(150);
    expect(store.has(id(249))).toBe(false);
    expect(store.has(id(250))).toBe(true);
  });

  test("deleted anchor falls back to nearest remaining message", () => {
    const { controller, store } = setup();
    controller.trim("c1", id(100), 20); // radius 10: keeps 90..110
    store.delete(id(100)); // anchor deleted before next receive

    store.set(id(400), { channelId: "c1" });
    controller.trimOnReceive("c1");

    // Window recentres on the nearest survivor, id(101): keeps 91..111
    expect(store.has(id(95))).toBe(true);
    expect(store.has(id(50))).toBe(false);
    expect(store.size).toBe(171); // 21 in window + 150 newest
  });

  test("trim only affects the given channel", () => {
    const { controller, store } = setup(10, "c1");
    store.set(id(900), { channelId: "c2" });

    controller.trim("c1", id(5), 2);

    expect(store.has(id(900))).toBe(true);
  });
});
