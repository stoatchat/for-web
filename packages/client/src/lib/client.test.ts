/**
 * Live smoke test for the stoat `Client`.
 *
 * Connects to the real Revolt API with a bot token from the `TOKEN`
 * environment variable. It is skipped when no token is configured, so the
 * default `pnpm test:unit` run stays green without credentials.
 *
 * Run manually:
 *
 *   TOKEN=<bot token> pnpm vitest run src/lib/client.test.ts
 *   TOKEN=<bot token> mise test:unit
 */
import { describe, expect, test } from "vitest";

import { Client } from "./index.js";

const token = process.env.TOKEN;

describe.skipIf(!token)("Client (live, requires TOKEN)", () => {
  test("logs in as a bot and reaches ready", { timeout: 60_000 }, async () => {
    if (!token) return;

    const client = new Client({ debug: true });
    try {
      await client.loginBot(token);

      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new Error("timed out waiting for ready")),
          45_000,
        );
        client.on("ready", () => {
          clearTimeout(timer);
          resolve();
        });
        client.on("error", (error) => {
          clearTimeout(timer);
          reject(error);
        });
      });

      expect(client.user).toBeDefined();
      expect(client.user?.username).toBeTruthy();
    } finally {
      await client.logout();
    }
  });
});
