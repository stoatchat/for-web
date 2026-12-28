import { describe, expect, test, vi } from "vitest";

import { Client } from "../Client.js";
import { handleEvent } from "../events/v1.js";
import { EntitlementBadgeKey, UserProfile } from "./UserProfile.js";

const USER_ID = "01FD58YK5W7QRV5H3D64KTQYX3";

function setup() {
  const client = new Client({ baseURL: "http://localhost" });
  client.users.getOrCreate(USER_ID, {
    _id: USER_ID,
    username: "test",
    discriminator: "0001",
    relationship: "None",
    online: true,
  });

  const onProfileUpdate = vi.fn();
  client.addListener("userProfileUpdate", onProfileUpdate);
  return { client, onProfileUpdate };
}

describe("UserProfile", () => {
  test("has no entitlement badges when the API leaves them out", () => {
    const { client } = setup();
    expect(new UserProfile(client, {}).entitlementBadges).toEqual([]);
  });

  test("keeps the entitlement badges the API sends", () => {
    const { client } = setup();
    const badge = {
      key: EntitlementBadgeKey.UpcomingSubscription,
      since: "2026-01-01T00:00:00Z",
    };

    const profile = new UserProfile(client, { entitlement_badges: [badge] });
    expect(profile.entitlementBadges).toEqual([badge]);
  });
});

describe("userProfileUpdate", () => {
  test("fires for an empty user update", async () => {
    const { client, onProfileUpdate } = setup();
    await handleEvent(
      client,
      { type: "UserUpdate", id: USER_ID, data: {}, clear: [] },
      () => {},
    );

    expect(onProfileUpdate).toHaveBeenCalledOnce();
    expect(onProfileUpdate.mock.calls[0][0].id).toBe(USER_ID);
  });

  test("doesn't fire when the user itself changed", async () => {
    const { client, onProfileUpdate } = setup();
    await handleEvent(
      client,
      { type: "UserUpdate", id: USER_ID, data: { online: false } },
      () => {},
    );
    await handleEvent(
      client,
      { type: "UserUpdate", id: USER_ID, data: {}, clear: ["Avatar"] },
      () => {},
    );

    expect(onProfileUpdate).not.toHaveBeenCalled();
  });
});
