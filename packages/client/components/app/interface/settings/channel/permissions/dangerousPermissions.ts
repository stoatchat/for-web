/**
 * Permission keys that grant enough control over a server
 * that they deserve a warning when handed out
 */
export const DANGEROUS_PERMISSIONS: ReadonlySet<string> = new Set([
  "ManageServer",
  "ManageRole",
  "ManagePermissions",
  "ManageChannel",
  "ManageWebhooks",
  "ManageMessages",
  "KickMembers",
  "BanMembers",
  "TimeoutMembers",
  "AssignRoles",
  "MentionEveryone",
]);

/**
 * Whether a permission key should be flagged as dangerous
 * @param key Permission key
 */
export const isDangerous = (key: string) => DANGEROUS_PERMISSIONS.has(key);
