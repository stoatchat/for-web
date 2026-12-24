import { describe, expect, test } from "vitest";

import { Client } from "../Client.js";

describe("ChannelCollection", () => {
  test("restores server.channelIds when a deleted channel is recreated via ChannelCreate", () => {
    const client = new Client();

    client.servers.getOrCreate("srv1", {
      _id: "srv1",
      owner: "usr1",
      name: "Test Server",
      channels: ["ch1"],
      default_permissions: 0,
    });

    client.channels.getOrCreate("ch1", {
      _id: "ch1",
      channel_type: "TextChannel",
      server: "srv1",
      name: "secret",
    });

    const server = client.servers.get("srv1")!;
    expect(server.channels.map((c) => c.id)).toEqual(["ch1"]);

    // Simulate losing access (ChannelDelete)
    client.channels.delete("ch1");
    expect(server.channelIds.has("ch1")).toBe(false);
    expect(server.channels).toEqual([]);

    // Simulate regaining access (ChannelCreate)
    client.channels.getOrCreate(
      "ch1",
      {
        _id: "ch1",
        channel_type: "TextChannel",
        server: "srv1",
        name: "secret",
      },
      true,
    );

    expect(server.channelIds.has("ch1")).toBe(true);
    expect(server.channels.map((c) => c.id)).toEqual(["ch1"]);
  });
});
