import type { Role as APIRole } from "stoat-api";

import type { Client } from "../Client.js";

import { File } from "./File.js";

/**
 * Server Role
 */
export class ServerRole {
  protected client: Client;
  protected serverId: string;

  readonly id: string;
  readonly name: string;
  readonly icon?: File;
  readonly permissions: {
    a: bigint;
    d: bigint;
  };
  readonly colour?: string;
  readonly hoist: boolean;
  readonly rank: number;
  readonly owner: string;

  /**
   * Construct server role
   * @param client Client
   * @param serverId Server ID
   * @param id Role ID
   * @param data Role data
   */
  constructor(client: Client, serverId: string, id: string, data: APIRole) {
    this.client = client;
    this.serverId = serverId;

    this.id = id;
    this.name = data.name;
    this.icon = data.icon ? new File(client, data.icon) : undefined;
    this.permissions = {
      a: BigInt(data.permissions.a),
      d: BigInt(data.permissions.d),
    };
    this.colour = data.colour ?? undefined;
    this.hoist = data.hoist || false;
    this.rank = data.rank ?? 0;
    this.owner = data.owner ?? "";
  }

  /**
   * Write to string as a role mention
   * @returns Formatted String
   */
  toString(): string {
    return `<%${this.id}>`;
  }

  /**
   * Server attached to this role
   */
  get server() {
    return this.client.servers.get(this.serverId);
  }

  /**
   * Whether this role is assigned to our server member
   */
  get assigned() {
    return this.server?.member?.roles.includes(this.id) || false;
  }

  /**
   * Delete this role
   */
  delete() {
    return this.server!.deleteRole(this.id);
  }

  /**
   * Our own ranking in a server, smaller values rank higher
   * The owner outranks every role, a member without roles ranks below all of them
   * @returns Our ranking
   */
  public getOwnRanking(): number {
    const server = this.server;
    if (!server) return Infinity;
    return server.hasOwnerPrivileges
      ? -Infinity
      : (server.member?.ranking ?? Infinity);
  }

  /**
   * Whether we can move or edit a role, which requires it to rank below our own highest role
   * @returns Whether we can manage the role
   */
  public canManageRole(): boolean {
    return (this.rank ?? 0) > this.getOwnRanking();
  }
}
