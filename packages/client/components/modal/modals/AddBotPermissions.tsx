import { Accessor, For, Setter, Show, createMemo } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { PublicBot, Server } from "@stoat/lib";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { usePermissionEntries } from "@revolt/app/interface/settings/channel/permissions/ChannelPermissionsEditor";
import { isDangerous } from "@revolt/app/interface/settings/channel/permissions/dangerousPermissions";
import {
  Avatar,
  Checkbox,
  Column,
  Notice,
  Symbol,
  Text,
  Tooltip,
} from "@revolt/ui";

interface Props {
  /** Bot being added */
  bot: PublicBot;
  /** Server the bot is being added to */
  server: Server;
  /** Permissions the bot asks for */
  requested: bigint;
  /** Permissions the inviter is able to grant */
  grantable: bigint;
  /** Permissions currently selected */
  granted: Accessor<bigint>;
  setGranted: Setter<bigint>;
}

/**
 * Permission picker step of the add bot modal
 */
export function AddBotPermissions(props: Props) {
  const { t } = useLingui();
  const entries = usePermissionEntries();

  const isAllowed = (value: bigint) =>
    (BigInt(props.server.permission) & value) === value;

  const requestedEntries = createMemo(() => {
    const requested = props.requested;
    const permission = BigInt(props.server.permission);
    const allowed = (value: bigint) => (permission & value) === value;

    return entries
      .filter((e) => (requested & e.value) === e.value)
      .toSorted(
        (a, b) =>
          Number(allowed(b.value)) - Number(allowed(a.value)) ||
          Number(isDangerous(b.key)) - Number(isDangerous(a.key)),
      );
  });

  const hasDangerous = () =>
    requestedEntries().some(
      (e) => isDangerous(e.key) && (props.granted() & e.value) === e.value,
    );

  const dropped = () => props.requested & ~props.grantable;

  return (
    <Column>
      <Column align>
        <Avatar
          size={64}
          src={props.bot.avatar?.originalUrl}
          fallback={props.bot.username}
        />
        <Text class="title">
          <Trans>
            Add {props.bot.username} to {props.server.name}
          </Trans>
        </Text>
        <Text class="label">
          <Trans>This bot is requesting the following permissions</Trans>
        </Text>
      </Column>

      <Show when={hasDangerous()}>
        <Notice>
          <Trans>
            This bot is requesting powerful permissions. Only grant them if you
            trust it.
          </Trans>
        </Notice>
      </Show>

      <div use:scrollable={{ class: permissionList() }}>
        <For each={requestedEntries()}>
          {(entry) => (
            <Checkbox
              name={entry.key}
              checked={(props.granted() & entry.value) === entry.value}
              disabled={!isAllowed(entry.value)}
              onChange={(e) =>
                props.setGranted((v) =>
                  e.currentTarget.checked ? v | entry.value : v & ~entry.value,
                )
              }
            >
              <Column gap="none">
                <Row>
                  <Text class="title" size="small">
                    {entry.title}
                  </Text>
                  <Show when={isDangerous(entry.key)}>
                    <Tooltip
                      placement="top"
                      content={<Trans>Dangerous permission</Trans>}
                      aria={t`Dangerous permission`}
                    >
                      <DangerIcon>
                        <Symbol size={18}>warning</Symbol>
                      </DangerIcon>
                    </Tooltip>
                  </Show>
                </Row>
                <Text class="label" size="small">
                  {entry.description.Server ?? entry.description.Any}
                </Text>
              </Column>
            </Checkbox>
          )}
        </For>
      </div>

      <Column gap="sm" align>
        <Show when={dropped() !== 0n}>
          <Text class="label" size="small">
            <Trans>
              Some requested permissions can't be granted because you don't have
              them.
            </Trans>
          </Text>
        </Show>
        <Text class="label" size="small">
          <Show
            when={props.granted() !== 0n}
            fallback={
              <Trans>The bot will not be granted any permissions.</Trans>
            }
          >
            <Trans>The bot will be granted the selected permissions.</Trans>
          </Show>
        </Text>
      </Column>
    </Column>
  );
}

const permissionList = cva({
  base: {
    display: "flex",
    flexDirection: "column",
    gap: "var(--gap-md)",
    maxHeight: "320px",
    padding: "var(--gap-md)",
    borderRadius: "var(--borderRadius-lg)",
  },
});

const Row = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-sm)",
  },
});

const DangerIcon = styled("span", {
  base: {
    display: "inline-flex",
    alignItems: "center",
    flexShrink: 0,
    color: "var(--md-sys-color-error)",
  },
});
