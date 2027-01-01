import { Trans, useLingui } from "@lingui/solid/macro";
import { useClient } from "@revolt/client";
import {
  Collapse,
  Deferred,
  FloatingSelect,
  HookScope,
  List,
  MenuItem,
  Row,
  Text,
} from "@revolt/ui";
import {
  type ListView2Update,
  ListView2,
} from "@revolt/ui/components/utils/ListView2";
import { API, Server } from "@stoat/lib";
import {
  batch,
  createEffect,
  createMemo,
  createSignal,
  For,
  on,
  onCleanup,
} from "solid-js";
import { css } from "styled-system/css";
import { EntryRenderer, Icon } from "./LogEntryRenderer";
import { UserFilter } from "./UserFilter";

type Props = {
  server: Server;
};

const FETCH_LIMIT = 50;
const DISPLAY_LIMIT = 150;
const INITIAL_FETCH_LIMIT = 30;
const RETRY_CEILING_SECONDS = 60;

const ACTION_TYPES: API.AuditLogEntryAction["type"][] = [
  "MessageDelete",
  "MessageBulkDelete",
  "MessagePin",
  "MessageUnpin",
  "BanCreate",
  "BanDelete",
  "ChannelCreate",
  "ChannelEdit",
  "ChannelRolePermissionsEdit",
  "ChannelDelete",
  "MemberEdit",
  "MemberKick",
  "ServerEdit",
  "RoleEdit",
  "RoleCreate",
  "RoleDelete",
  "RolesReorder",
  "InviteCreate",
  "InviteDelete",
  "WebhookCreate",
  "WebhookDelete",
  "EmojiCreate",
  "EmojiUpdate",
  "EmojiDelete",
];

export function ListAuditLogs(props: Props) {
  const { t } = useLingui();
  const client = useClient();

  const [logs, setLogs] = createSignal<API.AuditLogEntry[]>([]);
  const [fetching, setFetching] = createSignal<
    "initial" | "upwards" | "downwards"
  >();
  const [failure, setFailure] = createSignal(false);
  const [atStart, setStart] = createSignal(true);
  const [atEnd, setEnd] = createSignal(false);
  const [listRef, setListRef] = createSignal<HTMLDivElement>();
  const [actionFilter, setActionFilter] =
    createSignal<API.AuditLogEntryAction["type"]>();
  const [userFilter, setUserFilter] = createSignal<string>();
  const [targetFilter, setTargetFilter] = createSignal<string>();

  const actionLabel = useActionLabel();

  let preemptFetch: () => void | undefined;
  let failureCount = 0;
  let retryTimeout: ReturnType<typeof setTimeout> | undefined;

  function canFetch() {
    return retryTimeout === undefined && (!fetching() || failure());
  }

  function queryFilters() {
    return {
      ...(actionFilter() ? { type: [actionFilter()!] } : {}),
      ...(userFilter() ? { user: userFilter()! } : {}),
      ...(targetFilter() ? { target: targetFilter()! } : {}),
    };
  }

  const userOptions = createMemo(() => {
    const users = new Map<string, string>();

    for (const member of client().serverMembers.values()) {
      if (member.id.server !== props.server.id) continue;

      users.set(
        member.id.user,
        member.displayName ??
          client().users.get(member.id.user)?.username ??
          member.id.user,
      );
    }

    // Users who have since left the server may still appear in the logs.
    for (const entry of logs()) {
      for (const id of [entry.user, entry.target]) {
        if (!id || users.has(id)) continue;
        users.set(id, client().users.get(id)?.displayName ?? id);
      }
    }

    return [...users.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  });

  function findScrollContainer(el: Element | null | undefined): Element | null {
    if (!el) return null;
    if (["scroll", "auto"].includes(getComputedStyle(el).overflowY)) return el;
    return findScrollContainer(el.parentElement);
  }

  function preempt() {
    batch(() => {
      setFetching();
      setFailure(false);
      preemptFetch?.();
    });
  }

  function newPreempted() {
    let preempted = false;
    preemptFetch = () => {
      preempted = true;
    };

    return () => preempted;
  }

  function clearRetry() {
    if (retryTimeout !== undefined) {
      clearTimeout(retryTimeout);
      retryTimeout = undefined;
    }
  }

  function resetRetry() {
    failureCount = 0;
    clearRetry();
  }

  /**
   * Retry a failed request with exponential backoff, capped at 60 seconds.
   *
   * `fetching` is intentionally left set while waiting so ListView2 does not
   * start another request before the retry runs.
   */
  function scheduleRetry(retry: () => void, preempted: () => boolean) {
    clearRetry();
    failureCount++;

    const retryIn = Math.min(
      RETRY_CEILING_SECONDS,
      (Math.pow(2, failureCount) - 1) * (0.8 + Math.random() * 0.4),
    );

    retryTimeout = setTimeout(() => {
      retryTimeout = undefined;
      if (preempted()) return;
      retry();
    }, retryIn * 1e3);
  }

  /**
   * Let ListView2 fetch again, so that it commits the retried results itself.
   */
  function resumeFetching() {
    batch(() => {
      setFailure(false);
      setFetching();
    });
  }

  onCleanup(() => {
    preempt();
    clearRetry();
  });

  async function caseInitialLoad() {
    preempt();
    setFetching("initial");
    const preempted = newPreempted();

    batch(() => {
      setLogs([]);
      setStart(true);
      setEnd(false);
    });

    try {
      const logs = await props.server
        .getAuditLogs({
          limit: INITIAL_FETCH_LIMIT,
          ...queryFilters(),
        })
        .then(({ audit_logs }) => audit_logs);

      if (preempted()) return;
      resetRetry();
      if (logs.length < INITIAL_FETCH_LIMIT) {
        setEnd(true);
      }
      setLogs(logs);

      // ListView2 uses column-reverse, where scrollTop 0 is the bottom.
      // Start at the top of the audit history after the DOM has rendered.
      requestAnimationFrame(() => {
        const container = findScrollContainer(listRef()) as HTMLElement | null;
        if (container) container.scrollTop = -container.scrollHeight;
      });

      setFetching();
    } catch {
      if (preempted()) return;
      setFailure(true);
      scheduleRetry(caseInitialLoad, preempted);
    }
  }

  async function caseFetchTop(): Promise<ListView2Update | undefined> {
    if (atStart() || !canFetch()) return;

    setFetching("upwards");
    const preempted = newPreempted();

    try {
      const result = await props.server.getAuditLogs({
        limit: FETCH_LIMIT,
        after: logs()[0]._id,
        ...queryFilters(),
      });

      if (preempted()) return;
      resetRetry();
      setFailure(false);

      if (result.audit_logs.length < FETCH_LIMIT - 1) {
        setStart(true);
      }

      if (result.audit_logs.length) {
        const tooManyBy = Math.max(
          0,
          result.audit_logs.length + logs().length - DISPLAY_LIMIT,
        );

        if (tooManyBy > 0) {
          setEnd(false);
        }

        return {
          scrollAnchorId: logs()[0]?._id,
          commitToDOM() {
            if (preempted()) return;
            setLogs((prev) => result.audit_logs.concat(prev));

            if (tooManyBy) {
              setLogs((prev) => prev.slice(0, -tooManyBy));
            }

            setFetching();
          },
        };
      } else {
        setFetching();
      }
    } catch {
      if (preempted()) return;
      setFailure(true);
      scheduleRetry(resumeFetching, preempted);
    }
  }

  async function caseFetchBottom(): Promise<ListView2Update | undefined> {
    if (atEnd() || !canFetch()) return;

    setFetching("downwards");
    const preempted = newPreempted();

    try {
      const result = await props.server.getAuditLogs({
        limit: FETCH_LIMIT,
        before: logs().slice(-1)[0]?._id,
        ...queryFilters(),
      });

      if (preempted()) return;
      resetRetry();
      setFailure(false);

      if (result.audit_logs.length < FETCH_LIMIT - 1) {
        setEnd(true);
      }

      if (result && result.audit_logs.length) {
        const tooManyBy = Math.max(
          0,
          result.audit_logs.length + logs().length - DISPLAY_LIMIT,
        );

        if (tooManyBy > 0) {
          setStart(false);
        }

        return {
          scrollAnchorId: logs()[logs().length - 1]?._id,
          commitToDOM() {
            if (preempted()) return;
            setLogs((logs) => logs.concat(result.audit_logs));

            if (tooManyBy) {
              setLogs((prev) => prev.slice(tooManyBy));
            }

            setFetching();
          },
        };
      } else {
        setFetching();
      }
    } catch {
      if (preempted()) return;
      setFailure(true);
      scheduleRetry(resumeFetching, preempted);
    }
  }

  createEffect(
    on([actionFilter, userFilter, targetFilter], () => {
      resetRetry();
      caseInitialLoad();
    }),
  );

  return (
    <HookScope value="audit-log">
      <div
        data-component="audit-log"
        data-part="root"
        class={css({
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
        })}
      >
        <div
          data-component="audit-log"
          data-part="heading"
          class={css({ pb: "8px", flexShrink: 0 })}
        >
          <Text class="title" size="large">
            <Trans>Audit Log</Trans>
          </Text>
        </div>
        <Row
          data-component="audit-log"
          data-part="filters"
          gap="md"
          wrap
          class={css({ flexShrink: 0, pb: "8px" })}
        >
          <div class={css({ flex: 1, minWidth: "140px" })}>
            <FloatingSelect
              label={t`Action`}
              value={actionFilter() ?? "all"}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setActionFilter(
                  value === "all"
                    ? undefined
                    : (value as API.AuditLogEntryAction["type"]),
                );
              }}
            >
              <MenuItem value="all">
                <Trans>All actions</Trans>
              </MenuItem>
              <For each={ACTION_TYPES}>
                {(type) => (
                  <MenuItem value={type}>
                    <Icon slot="icon" type={type} />
                    {actionLabel(type)}
                  </MenuItem>
                )}
              </For>
            </FloatingSelect>
          </div>
          <div class={css({ flex: 1, minWidth: "140px" })}>
            <UserFilter
              server={props.server}
              label={t`Done by`}
              users={userOptions()}
              value={userFilter()}
              onChange={setUserFilter}
            />
          </div>
          <div class={css({ flex: 1, minWidth: "140px" })}>
            <UserFilter
              server={props.server}
              label={t`Done to`}
              users={userOptions()}
              value={targetFilter()}
              onChange={setTargetFilter}
            />
          </div>
        </Row>
        <div class={css({ flex: 1, minHeight: 0 })}>
          <ListView2
            fetchTop={caseFetchTop}
            fetchBottom={caseFetchBottom}
            atStart={atStart}
            atEnd={atEnd}
            permitFetching={() => typeof fetching() !== "string"}
            alignTop
          >
            <Deferred>
              <div ref={setListRef} class={css({ pb: "32px" })}>
                <List>
                  <Collapse accordion>
                    <For each={logs()}>
                      {(entry) => (
                        <EntryRenderer server={props.server} entry={entry} />
                      )}
                    </For>
                  </Collapse>
                </List>
              </div>
            </Deferred>
          </ListView2>
        </div>
      </div>
    </HookScope>
  );
}

function useActionLabel() {
  const { t } = useLingui();

  return (type: API.AuditLogEntryAction["type"]) => {
    switch (type) {
      case "MessageDelete":
        return t`Message deletions`;
      case "MessageBulkDelete":
        return t`Bulk message deletions`;
      case "MessagePin":
        return t`Pinned messages`;
      case "MessageUnpin":
        return t`Unpinned messages`;
      case "BanCreate":
        return t`Bans`;
      case "BanDelete":
        return t`Unbans`;
      case "ChannelCreate":
        return t`Channel creations`;
      case "ChannelEdit":
        return t`Channel edits`;
      case "ChannelRolePermissionsEdit":
        return t`Channel permission edits`;
      case "ChannelDelete":
        return t`Channel deletions`;
      case "MemberEdit":
        return t`Member edits`;
      case "MemberKick":
        return t`Member kicks`;
      case "ServerEdit":
        return t`Server edits`;
      case "RoleEdit":
        return t`Role edits`;
      case "RoleCreate":
        return t`Role creations`;
      case "RoleDelete":
        return t`Role deletions`;
      case "RolesReorder":
        return t`Role reordering`;
      case "InviteCreate":
        return t`Invite creations`;
      case "InviteDelete":
        return t`Invite revocations`;
      case "WebhookCreate":
        return t`Webhook creations`;
      case "WebhookDelete":
        return t`Webhook deletions`;
      case "EmojiCreate":
        return t`Emoji creations`;
      case "EmojiUpdate":
        return t`Emoji edits`;
      case "EmojiDelete":
        return t`Emoji deletions`;
    }
  };
}
