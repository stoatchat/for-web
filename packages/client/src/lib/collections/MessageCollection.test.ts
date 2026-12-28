import { describe, expect, test } from "vitest";

import type { Client } from "../Client.js";
import { MessageCollection } from "./MessageCollection.js";

function setup() {
  const client = {
    options: { partials: true },
    emit: () => {},
  } as unknown as Client;
  return new MessageCollection(client);
}

const data = (id: string, channel: string) => ({ _id: id, channel }) as never;

describe("MessageCollection channel index", () => {
  test("getOrCreate indexes by channel", () => {
    const messages = setup();
    messages.getOrCreate("m1", data("m1", "c1"));
    messages.getOrCreate("m2", data("m2", "c2"));
    messages.getOrCreate("m3", data("m3", "c1"));

    expect(messages.idsForChannel("c1").toSorted()).toEqual(["m1", "m3"]);
    expect(messages.idsForChannel("c2")).toEqual(["m2"]);
    expect(messages.idsForChannel("c3")).toEqual([]);
  });

  test("re-creating a message does not duplicate its index entry", () => {
    const messages = setup();
    messages.getOrCreate("m1", data("m1", "c1"));
    messages.getOrCreate("m1", data("m1", "c1"));

    expect(messages.idsForChannel("c1")).toEqual(["m1"]);
  });

  test("delete removes the message from its channel index", () => {
    const messages = setup();
    messages.getOrCreate("m1", data("m1", "c1"));
    messages.getOrCreate("m2", data("m2", "c1"));

    messages.delete("m1");

    expect(messages.idsForChannel("c1")).toEqual(["m2"]);
    messages.delete("m2");
    expect(messages.idsForChannel("c1")).toEqual([]);
  });

  test("partials are not indexed until a channelId is set", () => {
    const messages = setup();
    messages.getOrPartial("m1");
    expect(messages.idsForChannel("c1")).toEqual([]);

    messages.updateUnderlyingObject("m1", "channelId", "c1");
    messages.indexMessage("m1");
    expect(messages.idsForChannel("c1")).toEqual(["m1"]);
  });

  test("_clear drops the index", () => {
    const messages = setup();
    messages.getOrCreate("m1", data("m1", "c1"));
    messages._close();

    expect(messages._clear()).toBe(true);
    expect(messages.idsForChannel("c1")).toEqual([]);
  });
});
