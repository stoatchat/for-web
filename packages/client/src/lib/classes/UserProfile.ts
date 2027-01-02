import type { UserProfile as APIUserProfile } from "stoat-api";

import type { Client } from "../Client.js";

import { File } from "./File.js";

/**
 * Entitlements that show up as a badge on profiles
 */
export enum EntitlementBadgeKey {
  UpcomingSubscription = "01M4RAYY7V89HXNNNJNN7003CE",
}

/**
 * Badge from one of the user's active entitlements
 */
export type EntitlementBadge = {
  /**
   * ID of the entitlement, could be one we don't know about yet
   */
  key: string;
  /**
   * When the user's current streak of access started
   */
  since: string;
};

/**
 * User Profile Class
 */
export class UserProfile {
  readonly content?: string;
  readonly banner?: File;
  readonly entitlementBadges: EntitlementBadge[];

  /**
   * Construct Public Bot
   * @param client Client
   * @param data Data
   */
  constructor(
    client: Client,
    // stoat-api doesn't have entitlement_badges yet
    data: APIUserProfile & { entitlement_badges?: EntitlementBadge[] },
  ) {
    this.content = data.content!;
    this.banner = data.background
      ? new File(client, data.background)
      : undefined;
    // The backend leaves this out when there are none
    this.entitlementBadges = data.entitlement_badges ?? [];
  }

  /**
   * URL to the user's banner
   */
  get bannerURL(): string | undefined {
    return this.banner?.createFileURL();
  }

  /**
   * URL to the user's animated banner
   */
  get animatedBannerURL(): string | undefined {
    return this.banner?.createFileURL(true);
  }
}
