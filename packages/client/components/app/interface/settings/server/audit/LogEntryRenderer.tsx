import { plural, select } from "@lingui/core/macro";
import { useLingui } from "@lingui/solid/macro";
import { useClient } from "@revolt/client";
import { useUser } from "@revolt/markdown/users";
import { useState } from "@revolt/state";
import {
  Avatar,
  CircularProgress,
  Column,
  List,
  Row,
  Symbol,
  Time,
  typography,
} from "@revolt/ui";
import { API, Channel, Server, ServerRole, User } from "@stoat/lib";
import { Match, Show, Suspense, Switch } from "solid-js";
import { css } from "styled-system/css";
import { decodeTime } from "ulid";
import { EditViewer } from "./Diff";

type EntryProps = {
  entry: API.AuditLogEntry;
  server: Server;
};

export function EntryRenderer(props: EntryProps) {
  return (
    <Show
      fallback={
        <List.Item id={props.entry._id} nonclickable>
          <Icon slot="icon" type={props.entry.action.type} />
          <Title entry={props.entry} />
        </List.Item>
      }
      when={(
        [
          "ChannelEdit",
          "ChannelRolePermissionsEdit",
          "ServerEdit",
          "RoleEdit",
          "MemberEdit",
        ] as API.AuditLogEntryAction["type"][]
      ).includes(props.entry.action.type)}
    >
      <List.Collapse
        id={props.entry._id}
        header={
          <>
            <Icon slot="icon" type={props.entry.action.type} />
            <Title entry={props.entry} />
          </>
        }
      >
        <div class={css({ paddingInline: "3rem", paddingBlock: "0.625rem" })}>
          <EditViewer action={props.entry.action} server={props.server} />
        </div>
      </List.Collapse>
    </Show>
  );
}

function Title(props: { entry: API.AuditLogEntry }) {
  const title = useActionTranslation();

  const userID = () => props.entry.user;
  const user = useUser(userID);

  const { datePerSecond } = useState();

  return (
    <Row align>
      <Suspense fallback={<CircularProgress />}>
        <Avatar
          size={24}
          src={user()?.user?.animatedAvatarURL}
          fallback={user()?.username ?? "Unknown"}
        />
      </Suspense>
      <Column gap="none">
        <span class={typography({ class: "title", size: "small" })}>
          {title(props.entry)}
        </span>
        <span class={typography({ class: "label" })}>
          <Show when={props.entry.reason}>
            <span>{props.entry.reason} - </span>
          </Show>
          <Time
            format="relative"
            value={decodeTime(props.entry._id)}
            referenceTime={datePerSecond()}
          />
        </span>
      </Column>
    </Row>
  );
}

function useActionTranslation() {
  const { t } = useLingui();
  const client = useClient();

  const friendlyChannelName = (channel?: Channel): string =>
    select(
      { channel_name: channel?.name ?? "unknown" },
      {
        other: `#${channel?.name ?? channel?.id}`,
        unknown: `a deleted/hidden channel`,
      },
    );

  const friendlyUsername = (user?: User): string =>
    select(
      { username: user?.username ?? "unknown" },
      {
        other: `@${user?.username ?? user?.id}`,
        unknown: "Unknown User",
      },
    );

  const friendlyRoleName = (role?: ServerRole): string =>
    select(
      { role_name: role?.name ?? "unknown" },
      {
        other: `${role?.name ?? role?.id}`,
        unknown: "missing/deleted role",
      },
    );

  return (entry: API.AuditLogEntry) => {
    const user = client().users.get(entry.user);
    const thisServer = client().servers.get(entry.server);
    const action = entry.action;
    switch (action.type) {
      case "MessageDelete": {
        const channel = client().channels.get(action.channel);
        const author = client().users.get(action.author);
        return t`${friendlyUsername(user)} deleted a message from ${friendlyUsername(author)} in ${friendlyChannelName(channel)}`;
      }
      case "MessageBulkDelete": {
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} deleted ${plural(
          { deleted_message_count: action.count },
          {
            one: "# message",
            other: `# messages`,
          },
        )} in ${friendlyChannelName(channel)}`;
      }
      case "MessagePin": {
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} pinned a message in ${friendlyChannelName(channel)}`;
      }
      case "MessageUnpin": {
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} unpinned a message in ${friendlyChannelName(channel)}`;
      }
      case "BanCreate": {
        const bannedUser = client().users.get(action.user);
        return t`${friendlyUsername(user)} banned ${friendlyUsername(bannedUser)}`;
      }
      case "BanDelete": {
        const bannedUser = client().users.get(action.user);
        return t`${friendlyUsername(user)} pardoned ${friendlyUsername(bannedUser)}`;
      }
      case "ChannelCreate":
        return t`${friendlyUsername(user)} created #${action.name}`;
      case "ChannelDelete":
        return t`${friendlyUsername(user)} deleted #${action.name}`;
      case "ChannelEdit": {
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} edited ${friendlyChannelName(channel)}`;
      }
      case "ChannelRolePermissionsEdit": {
        const role = thisServer?.roles.get(action.role);
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} edited permissions for "${friendlyRoleName(role)}" in ${friendlyChannelName(channel)}`;
      }
      case "EmojiCreate":
        return t`${friendlyUsername(user)} created a new emoji`;
      case "EmojiDelete":
        return t`${friendlyUsername(user)} removed the :${action.name}: emoji`;
      case "EmojiUpdate":
        return t`${friendlyUsername(user)} renamed :${action.before.name}: to :${action.after.name}:`;
      case "MemberEdit": {
        const member = client().users.get(action.user);
        if (entry.user === action.user) {
          return t`${friendlyUsername(user)} changed their server identity`;
        }

        return t`${friendlyUsername(user)} edited @${member?.username}`;
      }
      case "MemberKick": {
        const kickedUser = client().users.get(action.user);
        return t`${friendlyUsername(user)} kicked ${kickedUser?.username}`;
      }
      case "ServerEdit":
        return t`${friendlyUsername(user)} edited this server`;
      case "RoleEdit": {
        const role = thisServer?.roles.get(action.role);

        if (!role) {
          return t`${friendlyUsername(user)} edited a role`;
        }

        return t`${friendlyUsername(user)} edited the "${friendlyRoleName(role)}" role`;
      }
      case "RoleCreate": {
        return t`${friendlyUsername(user)} created the "${(entry.action as { type: "RoleCreate" } & API.AuditLogEntryAction).name}" role`;
      }
      case "RoleDelete": {
        const name = (
          entry.action as { type: "RoleDelete" } & API.AuditLogEntryAction
        ).name;
        return t`${friendlyUsername(user)} deleted the "${name}"" role`;
      }
      case "RolesReorder":
        return t`${friendlyUsername(user)} reorganized roles`;
      case "InviteCreate":
        return t`${friendlyUsername(user)} created an invite`;
      case "InviteDelete":
        return t`${friendlyUsername(user)} revoked an invite`;
      case "WebhookCreate": {
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} created a webhook in ${friendlyChannelName(channel)}`;
      }
      case "WebhookDelete": {
        const channel = client().channels.get(action.channel);
        return t`${friendlyUsername(user)} deleted a webhook in ${friendlyChannelName(channel)}`;
      }
    }
  };
}

type ActionIconProps = {
  slot?: string;
  type: API.AuditLogEntryAction["type"];
};

/**
 * Show the proper icon for the passed action
 */
function Icon(props: ActionIconProps) {
  return (
    <div slot={props.slot}>
      <Switch fallback={<Symbol>question_mark</Symbol>}>
        <Match
          when={
            props.type === "MessageDelete" ||
            props.type === "ChannelDelete" ||
            props.type === "RoleDelete" ||
            props.type === "WebhookDelete" ||
            props.type === "EmojiDelete"
          }
        >
          <Symbol>delete</Symbol>
        </Match>
        <Match when={props.type === "MessageBulkDelete"}>
          <Symbol>delete_sweep</Symbol>
        </Match>
        <Match when={props.type === "MessagePin"}>
          <Symbol>keep</Symbol>
        </Match>
        <Match when={props.type === "MessageUnpin"}>
          <Symbol>keep_off</Symbol>
        </Match>
        <Match when={props.type === "BanCreate"}>
          <Symbol>gavel</Symbol>
        </Match>
        <Match when={props.type === "BanDelete"}>
          <Symbol>person_check</Symbol>
        </Match>
        <Match when={props.type === "ChannelCreate"}>
          <Symbol>tag</Symbol>
        </Match>
        <Match when={props.type === "RoleCreate"}>
          <Symbol>new_label</Symbol>
        </Match>
        <Match
          when={
            props.type === "ChannelEdit" ||
            props.type === "ChannelRolePermissionsEdit" ||
            props.type === "RoleEdit" ||
            props.type === "EmojiUpdate" ||
            props.type === "ServerEdit"
          }
        >
          <Symbol>edit</Symbol>
        </Match>
        <Match when={props.type === "MemberEdit"}>
          <Symbol>person_edit</Symbol>
        </Match>
        <Match when={props.type === "WebhookCreate"}>
          <Symbol>webhook</Symbol>
        </Match>
        <Match when={props.type === "MemberKick"}>
          <Symbol>person_remove</Symbol>
        </Match>
        <Match when={props.type === "RolesReorder"}>
          <Symbol>reorder</Symbol>
        </Match>
        <Match when={props.type === "InviteCreate"}>
          <Symbol>add_link</Symbol>
        </Match>
        <Match when={props.type === "InviteDelete"}>
          <Symbol>link_off</Symbol>
        </Match>
        <Match when={props.type === "EmojiCreate"}>
          <Symbol>add_reaction</Symbol>
        </Match>
      </Switch>
    </div>
  );
}
