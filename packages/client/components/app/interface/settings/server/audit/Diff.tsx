import { Trans, useLingui } from "@lingui/solid/macro";
import { useDurationFormat } from "@revolt/i18n/durations";
import { useInstance } from "@revolt/instance";
import { useUser } from "@revolt/markdown/users";
import { Avatar, Time, typography } from "@revolt/ui";
import { API, Permission, Server } from "@stoat/lib";
import isEqual from "lodash.isequal";
import {
  createMemo,
  For,
  JSX,
  Match,
  children as resolveChildren,
  Show,
  Switch,
} from "solid-js";
import { css, cva } from "styled-system/css";

type WeakRecord<T extends string | number | symbol, ReturnValue> =
  | {
      [K in T]: ReturnValue;
    }
  | Record<string, string>;

export function EditViewer(props: {
  action: API.AuditLogEntryAction;
  server: Server;
}) {
  return (
    <Switch>
      <Match
        when={
          props.action.type === "ChannelEdit" ||
          props.action.type === "ServerEdit"
        }
      >
        <ObjectDiff
          action={
            props.action as API.AuditLogEntryAction &
              ({ type: "ChannelEdit" } | { type: "ServerEdit" })
          }
        />
      </Match>
      <Match when={props.action.type === "MemberEdit"}>
        <MemberDiff
          action={
            props.action as API.AuditLogEntryAction & { type: "MemberEdit" }
          }
          server={props.server}
        />
      </Match>
      <Match when={props.action.type === "ChannelRolePermissionsEdit"}>
        <ChannelRolePermissionsDiff
          action={
            props.action as API.AuditLogEntryAction & {
              type: "ChannelRolePermissionsEdit";
            }
          }
        />
      </Match>
      <Match when={props.action.type === "RoleEdit"}>
        <RoleEditDiff
          action={
            props.action as API.AuditLogEntryAction & { type: "RoleEdit" }
          }
        />
      </Match>
    </Switch>
  );
}

const listItem = cva({
  base: {
    "&::marker": { fontWeight: 600 },
  },
  variants: {
    variant: {
      allow: {
        "&::marker": {
          color: "var(--audit-log-allow-color, var(--md-sys-color-primary))",
        },
      },
      deny: {
        "&::marker": {
          color: "var(--audit-log-deny-color, var(--md-sys-color-error))",
        },
      },
    },
  },
});

type ObjectEditAction =
  | Extract<API.AuditLogEntryAction, { type: "ChannelEdit" }>
  | Extract<API.AuditLogEntryAction, { type: "MemberEdit" }>
  | Extract<API.AuditLogEntryAction, { type: "ServerEdit" }>;

function ObjectDiff(props: { action: ObjectEditAction }) {
  const changes = createMemo(() =>
    diffObjects(props.action.before, props.action.after),
  );

  const context = () => {
    switch (props.action.type) {
      case "ChannelEdit":
        return "channel";
      case "ServerEdit":
        return "server";
      default:
        return undefined;
    }
  };

  return (
    <DiffList>
      <Show when={Object.keys(changes()).length === 0}>
        <li>
          <Trans>No changes recorded</Trans>
        </li>
      </Show>
      <For each={Object.entries(changes())}>
        {([name, change]) => (
          <Show
            when={name === "default_permissions"}
            fallback={
              <DiffField
                key={name}
                before={change.before}
                after={change.after}
                context={context()}
              />
            }
          >
            <li data-component="audit-log" data-part="change">
              <Trans>Changed default permissions</Trans>
              <ul class={css({ listStyleType: "disc", paddingLeft: "1em" })}>
                <OverrideDiff
                  before={toOverride(change.before)}
                  after={toOverride(change.after)}
                />
              </ul>
            </li>
          </Show>
        )}
      </For>
    </DiffList>
  );
}

function MemberDiff(props: {
  action: Extract<API.AuditLogEntryAction, { type: "MemberEdit" }>;
  server: Server;
}) {
  const { t } = useLingui();

  const changes = createMemo(() => {
    const { roles: _beforeRoles, ...before } = props.action.before;
    const { roles: _afterRoles, ...after } = props.action.after;
    return diffObjects(before, after);
  });

  const roleChanges = createMemo(() => {
    const before = new Set(props.action.before.roles ?? []);
    const after = new Set(props.action.after.roles ?? []);
    return {
      added: [...after].filter((role) => !before.has(role)),
      removed: [...before].filter((role) => !after.has(role)),
    };
  });

  const roleName = (id: string) => props.server.roles.get(id)?.name ?? id;
  const hasChanges = createMemo(
    () =>
      Object.keys(changes()).length > 0 ||
      roleChanges().added.length > 0 ||
      roleChanges().removed.length > 0,
  );

  return (
    <DiffList>
      <Show when={!hasChanges()}>
        <li>
          <Trans>No changes recorded</Trans>
        </li>
      </Show>
      <For each={Object.entries(changes())}>
        {([name, change]) => (
          <DiffField key={name} before={change.before} after={change.after} />
        )}
      </For>
      <Show when={roleChanges().added.length !== 0}>
        <RoleChangeList
          variant="allow"
          title={t`Added roles`}
          roles={roleChanges().added.map(roleName)}
        />
      </Show>
      <Show when={roleChanges().removed.length !== 0}>
        <RoleChangeList
          variant="deny"
          title={t`Removed roles`}
          roles={roleChanges().removed.map(roleName)}
        />
      </Show>
    </DiffList>
  );
}

type ValidFieldNames =
  | keyof API.PartialRole
  | keyof API.PartialServer
  | keyof API.PartialChannel
  | keyof API.PartialMember;

function translateFieldName(
  name: string,
  context?: "server" | "channel" | "role",
): string {
  const { t } = useLingui();
  const translationMap: WeakRecord<ValidFieldNames, string> = {
    description:
      context === "channel"
        ? t`the channel description`
        : t`the server description`,
    name:
      context === "server"
        ? t`the server name`
        : context === "channel"
          ? t`the channel name`
          : context === "role"
            ? t`the role name`
            : t`the name`,
    banner: t`the server banner`,
    colour: t`the role colour`,
    nickname: t`their nickname`,
    pronouns: t`their pronouns`,
    slowmode: t`the slowmode duration`,
    icon:
      context === "server"
        ? t`the server icon`
        : context === "channel"
          ? t`the channel icon`
          : context === "role"
            ? t`the role icon`
            : t`the icon`,
    avatar: t`their avatar`,
  };
  return translationMap[name] ?? name;
}

function RoleChangeList(props: {
  variant: "allow" | "deny";
  title: string;
  roles: string[];
}) {
  return (
    <li
      data-component="audit-log"
      data-part="change"
      data-kind={props.variant}
      class={listItem({ variant: props.variant })}
    >
      {props.title}
      <ul class={css({ listStyleType: "disc", paddingLeft: "1em" })}>
        <For each={props.roles}>
          {(role) => <li class={typography({ class: "label" })}>{role}</li>}
        </For>
      </ul>
    </li>
  );
}

function DiffList(props: { children: JSX.Element }) {
  const content = resolveChildren(() => props.children);

  return (
    <div class={typography({ class: "body", size: "medium" })}>
      <ol class={css({ listStyleType: "decimal", paddingLeft: "1.2em" })}>
        {content()}
      </ol>
    </div>
  );
}

type FormatValueProps<T> = {
  key: string;
  before?: T;
  after?: T;
  context?: "role" | "server" | "channel";
};

function fileUrl(file: API.File): string {
  const instance = useInstance();
  return `${instance.mediaUrl}/${file.tag}/${file._id}`;
}

/**
 * Describe a setting which was turned on or off
 */
function ToggleChange(props: { key: string; enabled: boolean }) {
  return (
    <Switch
      fallback={
        <Show
          when={props.enabled}
          fallback={<Trans>Turned off {props.key}</Trans>}
        >
          <Trans>Turned on {props.key}</Trans>
        </Show>
      }
    >
      <Match when={props.key === "nsfw"}>
        <Show when={props.enabled} fallback={<Trans>Unmarked as mature</Trans>}>
          <Trans>Marked as mature</Trans>
        </Show>
      </Match>
      <Match when={props.key === "hoist"}>
        <Show
          when={props.enabled}
          fallback={
            <Trans>
              Stopped displaying this role separately in the member list
            </Trans>
          }
        >
          <Trans>Displayed this role separately in the member list</Trans>
        </Show>
      </Match>
      <Match when={props.key === "discoverable"}>
        <Show
          when={props.enabled}
          fallback={<Trans>Removed this server from Discover</Trans>}
        >
          <Trans>Listed this server on Discover</Trans>
        </Show>
      </Match>
      <Match when={props.key === "can_publish"}>
        <Show when={props.enabled} fallback={<Trans>Muted in voice</Trans>}>
          <Trans>Unmuted in voice</Trans>
        </Show>
      </Match>
      <Match when={props.key === "can_receive"}>
        <Show when={props.enabled} fallback={<Trans>Deafened in voice</Trans>}>
          <Trans>Undeafened in voice</Trans>
        </Show>
      </Match>
      <Match when={props.key === "analytics"}>
        <Show
          when={props.enabled}
          fallback={<Trans>Turned off server analytics</Trans>}
        >
          <Trans>Turned on server analytics</Trans>
        </Show>
      </Match>
    </Switch>
  );
}

/**
 * Describe a change to a channel's voice settings
 */
function VoiceChange(props: {
  before?: API.VoiceInformation | null;
  after?: API.VoiceInformation | null;
}) {
  return (
    <Switch fallback={<Trans>Turned on voice</Trans>}>
      <Match when={!props.after}>
        <Trans>Turned off voice</Trans>
      </Match>
      <Match when={props.after?.max_users}>
        <Trans>Changed the voice user limit to {props.after!.max_users}</Trans>
      </Match>
      <Match when={props.before?.max_users}>
        <Trans>Removed the voice user limit</Trans>
      </Match>
    </Switch>
  );
}

/**
 * Describe a server being handed over to another user
 */
function OwnerChange(props: { owner: string }) {
  const user = useUser(() => props.owner);
  const name = () => {
    const username = user().user?.username;
    return username ? `@${username}` : props.owner;
  };

  return <Trans>Transferred ownership to {name()}</Trans>;
}

/**
 * Split seconds up so they read as "1 hour" instead of "3,600 seconds"
 */
function splitSeconds(total: number) {
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

/**
 * Display the value of a diff
 */
function DiffField<T>(props: FormatValueProps<T>) {
  const duration = useDurationFormat();
  const computedContext = createMemo(() => {
    switch (props.key) {
      case "colour":
        return "colour";
      case "timeout":
        return "datetime";
      case "slowmode":
        return "duration";
      case "icon":
      case "banner":
      case "avatar":
        return "image";
      case "system_messages":
      case "categories":
        return "complex";
      default:
        return undefined;
    }
  });

  const Item = (props: { value: T }) => (
    <Switch fallback={<span>{JSON.stringify(props.value)}</span>}>
      <Match when={computedContext() === "colour"}>
        <span
          data-component="audit-log"
          data-part="role-color"
          class={css({
            display: "inline-block",
            borderRadius: "var(--borderRadius-xs)",
            paddingInline: ".5ch",
            background: "var(--role-color)",
            color: "contrast-color(oklch(from var(--role-color) l 0 0))",
          })}
          style={{ "--role-color": props.value as string }}
        >
          {props.value as string}
        </span>
      </Match>
      <Match when={computedContext() === "image"}>
        <span
          class={css({
            display: "inline-flex",
            maxHeight: "3em",
            transform: "translateY(25%)",
          })}
        >
          <Avatar
            size={24}
            src={fileUrl(props.value as API.File)}
            hookPart="change-img"
          />
        </span>
      </Match>
      <Match when={computedContext() === "duration"}>
        {duration(splitSeconds(props.value as number))}
      </Match>
      <Match when={computedContext() === "datetime"}>
        <Time format="datetime" value={props.value as string} />
      </Match>
    </Switch>
  );

  return (
    <li data-component="audit-log" data-part="change" class={listItem()}>
      <Switch
        fallback={
          <Show
            fallback={
              <Trans>
                Changed {translateFieldName(props.key, props.context)} to{" "}
                <Item value={props.after!} />
              </Trans>
            }
            when={computedContext() === "complex"}
          >
            <Switch>
              <Match when={props.key === "categories"}>
                <Trans>Reorganized channels</Trans>
              </Match>
              <Match when={props.key === "system_messages"}>
                <Trans>Changed system message channels</Trans>
              </Match>
            </Switch>
          </Show>
        }
      >
        <Match
          when={
            typeof props.before === "boolean" ||
            typeof props.after === "boolean"
          }
        >
          <ToggleChange key={props.key} enabled={!!props.after} />
        </Match>
        <Match when={props.key === "voice"}>
          <VoiceChange
            before={props.before as API.VoiceInformation}
            after={props.after as API.VoiceInformation}
          />
        </Match>
        <Match
          when={
            props.context === "server" && props.key === "owner" && props.after
          }
        >
          <OwnerChange owner={props.after as string} />
        </Match>
        {/* Rank and flags can be 0, so they must come before "Cleared" */}
        <Match when={props.context === "role" && props.key === "rank"}>
          <Trans>Moved this role in the role order</Trans>
        </Match>
        <Match when={props.context === "server" && props.key === "flags"}>
          <Trans>Changed server flags</Trans>
        </Match>
        <Match when={!props.after}>
          <Show
            when={computedContext() === "datetime" && props.key === "timeout"}
            fallback={
              <Trans>
                Cleared {translateFieldName(props.key, props.context)}
              </Trans>
            }
          >
            <Trans>Cleared timeout</Trans>
          </Show>
        </Match>
        <Match when={!props.before && props.after}>
          <Show
            when={computedContext() === "datetime" && props.key === "timeout"}
            fallback={
              <Trans>
                Set {translateFieldName(props.key, props.context)} to{" "}
                <Item value={props.after!} />
              </Trans>
            }
          >
            <Trans>
              Timed user out until <Item value={props.after!} />
            </Trans>
          </Show>
        </Match>
      </Switch>
    </li>
  );
}

function ChannelRolePermissionsDiff(props: {
  action: Extract<
    API.AuditLogEntryAction,
    { type: "ChannelRolePermissionsEdit" }
  >;
}) {
  const permissions = createMemo(() => ({
    allow: diffPerms(0n, BigInt(props.action.permissions.allow)),
    deny: diffPerms(0n, BigInt(props.action.permissions.deny)),
  }));

  // Only the resulting permissions are recorded, not what they were before.
  return (
    <DiffList>
      <Show
        when={
          permissions().allow.after.size === 0 &&
          permissions().deny.after.size === 0
        }
      >
        <li>
          <Trans>No permissions allowed or denied after this change</Trans>
        </li>
      </Show>
      <PermissionDiff variant="allow" permissions={permissions().allow.after}>
        <Trans>Allowed after this change</Trans>
      </PermissionDiff>
      <PermissionDiff variant="deny" permissions={permissions().deny.after}>
        <Trans>Denied after this change</Trans>
      </PermissionDiff>
    </DiffList>
  );
}

function TranslatablePermissionName(props: {
  permission: keyof typeof Permission;
}) {
  return (
    <Switch fallback={props.permission}>
      <Match when={props.permission === "AssignRoles"}>
        <Trans>Assign roles</Trans>
      </Match>
      <Match when={props.permission === "BanMembers"}>
        <Trans>Ban members</Trans>
      </Match>
      <Match when={props.permission === "BypassSlowmode"}>
        <Trans>Bypass slowmode</Trans>
      </Match>
      <Match when={props.permission === "ChangeAvatar"}>
        <Trans>Change server avatar</Trans>
      </Match>
      <Match when={props.permission === "ChangeNickname"}>
        <Trans>Change server nickname</Trans>
      </Match>
      <Match when={props.permission === "Connect"}>
        <Trans>Join voice channels</Trans>
      </Match>
      <Match when={props.permission === "DeafenMembers"}>
        <Trans>Deafen other members</Trans>
      </Match>
      <Match when={props.permission === "InviteOthers"}>
        <Trans>Create invites to this server</Trans>
      </Match>
      <Match when={props.permission === "KickMembers"}>
        <Trans>Kick members</Trans>
      </Match>
      <Match when={props.permission === "Listen"}>
        <Trans>Listen to others in voice</Trans>
      </Match>
      <Match when={props.permission === "ManageChannel"}>
        <Trans>Manage channels</Trans>
      </Match>
      <Match when={props.permission === "ManageCustomisation"}>
        <Trans>Manage server emoji and information</Trans>
      </Match>
      <Match when={props.permission === "ManageMessages"}>
        <Trans>Delete messages</Trans>
      </Match>
      <Match when={props.permission === "ManageNicknames"}>
        <Trans>Change other member's nicknames</Trans>
      </Match>
      <Match when={props.permission === "ManagePermissions"}>
        <Trans>Manage channel permissions</Trans>
      </Match>
      <Match when={props.permission === "ManageRole"}>
        <Trans>Manage roles</Trans>
      </Match>
      <Match when={props.permission === "ManageServer"}>
        <Trans>Manage server</Trans>
      </Match>
      <Match when={props.permission === "ManageWebhooks"}>
        <Trans>Manage channel webhooks</Trans>
      </Match>
      <Match when={props.permission === "Masquerade"}>
        <Trans>Use masquerade</Trans>
      </Match>
      <Match when={props.permission === "MentionEveryone"}>
        <Trans>Mention everyone and online members</Trans>
      </Match>
      <Match when={props.permission === "MentionRoles"}>
        <Trans>Mention roles</Trans>
      </Match>
      <Match when={props.permission === "MoveMembers"}>
        <Trans>Move members to different voice channels</Trans>
      </Match>
      <Match when={props.permission === "MuteMembers"}>
        <Trans>Mute members in voice channels</Trans>
      </Match>
      <Match when={props.permission === "React"}>
        <Trans>React to messages</Trans>
      </Match>
      <Match when={props.permission === "ReadMessageHistory"}>
        <Trans>Read channel history</Trans>
      </Match>
      <Match when={props.permission === "RemoveAvatars"}>
        <Trans>Remove server avatar</Trans>
      </Match>
      <Match when={props.permission === "SendEmbeds"}>
        <Trans>Send embeds in messages</Trans>
      </Match>
      <Match when={props.permission === "SendMessage"}>
        <Trans>Send messages</Trans>
      </Match>
      <Match when={props.permission === "Speak"}>
        <Trans>Speak in voice channels</Trans>
      </Match>
      <Match when={props.permission === "TimeoutMembers"}>
        <Trans>Timeout other members</Trans>
      </Match>
      <Match when={props.permission === "UploadFiles"}>
        <Trans>Upload attachments and link previews</Trans>
      </Match>
      <Match when={props.permission === "Video"}>
        <Trans>Share screen and use camera in voice channels</Trans>
      </Match>
      <Match when={props.permission === "ViewAuditLogs"}>
        <Trans>View audit logs</Trans>
      </Match>
      <Match when={props.permission === "ViewChannel"}>
        <Trans>View channels</Trans>
      </Match>
      <Match when={props.permission === "UseExternalEmojis"}>
        <Trans>Use external custom emoji</Trans>
      </Match>
    </Switch>
  );
}

function PermissionDiff(props: {
  variant: "allow" | "deny";
  permissions: Set<keyof typeof Permission>;
  children: JSX.Element;
}) {
  return (
    <Show when={props.permissions.size !== 0}>
      <li
        data-component="audit-log"
        data-part="change"
        data-kind={props.variant}
        class={listItem({ variant: props.variant })}
      >
        {props.children}
        <ul class={css({ listStyleType: "disc", paddingLeft: "1em" })}>
          <For each={[...props.permissions]}>
            {(permission) => (
              <li class={typography({ class: "label" })}>
                <TranslatablePermissionName permission={permission} />
              </li>
            )}
          </For>
        </ul>
      </li>
    </Show>
  );
}

/**
 * Server defaults are a plain value, channel and role permissions an override
 */
function toOverride(value: unknown): API.OverrideField | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "object") return value as API.OverrideField;
  return { a: value as number, d: 0 };
}

function OverrideDiff(props: {
  before?: API.OverrideField | null;
  after?: API.OverrideField | null;
}) {
  const permsDiff = createMemo(() => diffOverrides(props.before, props.after));

  return (
    <>
      <PermissionDiff variant="allow" permissions={permsDiff().allow.added}>
        <Trans>Allowed permissions</Trans>
      </PermissionDiff>
      <PermissionDiff variant="allow" permissions={permsDiff().allow.removed}>
        <Trans>Removed allowed permissions</Trans>
      </PermissionDiff>
      <PermissionDiff variant="deny" permissions={permsDiff().deny.added}>
        <Trans>Denied permissions</Trans>
      </PermissionDiff>
      <PermissionDiff variant="deny" permissions={permsDiff().deny.removed}>
        <Trans>Removed denied permissions</Trans>
      </PermissionDiff>
    </>
  );
}

function RoleEditDiff<
  T extends API.AuditLogEntryAction & { type: "RoleEdit" },
>(props: { action: T }) {
  const metaDiff = createMemo(() => {
    const { before: a_before, after: a_after } = props.action;
    const { permissions: _p1, ...before } = a_before;
    const { permissions: _p2, ...after } = a_after;
    return diffObjects(before, after);
  });

  const hasChanges = createMemo(() => {
    const { allow, deny } = diffOverrides(
      props.action.before.permissions,
      props.action.after.permissions,
    );
    return (
      Object.keys(metaDiff()).length > 0 ||
      [allow.added, allow.removed, deny.added, deny.removed].some(
        (permissions) => permissions.size > 0,
      )
    );
  });

  return (
    <DiffList>
      <Show when={!hasChanges()}>
        <li>
          <Trans>No changes recorded</Trans>
        </li>
      </Show>
      <For each={Object.entries(metaDiff())}>
        {([name, perm]) => {
          return (
            <DiffField
              key={name}
              before={perm.before}
              after={perm.after}
              context="role"
            />
          );
        }}
      </For>
      <OverrideDiff
        before={props.action.before.permissions}
        after={props.action.after.permissions}
      />
    </DiffList>
  );
}

// Diffing functions
function diffObjects<T extends object>(
  before: T,
  after: T,
): Partial<{ [K in keyof T]: { before?: T[K]; after?: T[K] } }> {
  const keys = new Set([
    ...(Object.keys(before) as (keyof T)[]),
    ...(Object.keys(after) as (keyof T)[]),
  ]);
  const acc: Partial<{ [K in keyof T]: { before?: T[K]; after?: T[K] } }> = {};

  for (const key of keys as Set<keyof T>) {
    const previousValue = before[key];
    const newValue = after[key];

    // The API may send unset fields as null or leave them out
    if (!isEqual(previousValue ?? undefined, newValue ?? undefined)) {
      acc[key] = { before: previousValue, after: newValue };
    }
  }

  return acc;
}

function diffOverrides(
  before?: API.OverrideField | null,
  after?: API.OverrideField | null,
) {
  const a = diffPerms(BigInt(before?.a ?? 0), BigInt(after?.a ?? 0));
  const d = diffPerms(BigInt(before?.d ?? 0), BigInt(after?.d ?? 0));
  return {
    allow: {
      added: a.after,
      removed: a.before,
    },
    deny: {
      added: d.after,
      removed: d.before,
    },
  };
}

function diffPerms(
  before: bigint,
  after: bigint,
): {
  before: Set<keyof typeof Permission>;
  after: Set<keyof typeof Permission>;
} {
  const onlyInBefore = before & ~after;
  const onlyInAfter = after & ~before;
  const acc: {
    before: (keyof typeof Permission)[];
    after: (keyof typeof Permission)[];
  } = { before: [], after: [] };

  for (const [name, flag] of Object.entries(Permission) as [
    keyof typeof Permission,
    bigint,
  ][]) {
    if ((onlyInBefore & flag) == flag) {
      acc.before = [...acc.before, name];
    } else if ((onlyInAfter & flag) == flag) {
      acc.after = [...acc.after, name];
    }
  }

  return {
    before: new Set(acc.before),
    after: new Set(acc.after),
  };
}
