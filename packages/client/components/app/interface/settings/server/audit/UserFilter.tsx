import { Trans, useLingui } from "@lingui/solid/macro";
import { useClient } from "@revolt/client";
import { Avatar, FloatingSelect, MenuItem, Searchbar } from "@revolt/ui";
import { Server } from "@stoat/lib";
import { createMemo, createSignal, For, Show } from "solid-js";
import { css } from "styled-system/css";

type Props = {
  server: Server;
  label: string;
  users: { id: string; name: string }[];
  value?: string;
  onChange: (id?: string) => void;
};

/**
 * Matches a full user ID
 */
const RE_USER_ID = /^[ABCDEFGHJKMNPQRSTVWXYZ\d]{26}$/;

/**
 * Pick a user by name, or paste the ID of someone who isn't listed
 */
export function UserFilter(props: Props) {
  const { t } = useLingui();
  const client = useClient();

  // Undefined until the menu is opened, so we don't list everyone before then.
  const [search, setSearch] = createSignal<string>();

  /**
   * Listed users, plus the current selection even if they aren't cached
   */
  const options = createMemo(() => {
    const id = props.value;
    if (!id || props.users.some((user) => user.id === id)) return props.users;

    const name = client().users.get(id)?.displayName ?? id;
    return [...props.users, { id, name }].sort((a, b) =>
      a.name.localeCompare(b.name),
    );
  });

  /**
   * Users matching the search by name or ID
   */
  const matchingUsers = createMemo(() => {
    const query = search()?.trim().toLowerCase();
    if (query === "") return options();

    return options().filter(
      ({ id, name }) =>
        // The select reads its label from this list, so keep the current user in it
        id === props.value ||
        (query !== undefined &&
          (id.toLowerCase() === query ||
            name.toLowerCase().includes(query) ||
            client().users.get(id)?.username?.toLowerCase().includes(query))),
    );
  });

  /**
   * Searched ID, if it's for someone who isn't in the list
   */
  const unlistedUserId = () => {
    const id = search()?.trim().toUpperCase();
    if (id && RE_USER_ID.test(id) && !options().some((user) => user.id === id))
      return id;
  };

  /**
   * Server profile picture if they have one, otherwise their own
   */
  const userAvatar = (id: string) =>
    (props.server.getMember(id) ?? client().users.get(id))?.avatarURL;

  return (
    <FloatingSelect
      label={props.label}
      value={props.value ?? "all"}
      onChange={(event) => {
        const value = event.currentTarget.value;
        props.onChange(value === "all" ? undefined : value);
      }}
      onOpened={() => setSearch("")}
    >
      <div
        data-component="audit-log"
        data-part="filter-search"
        class={css({
          position: "sticky",
          top: 0,
          zIndex: 1,
          flexShrink: 0,
          paddingInline: "8px",
          background:
            "var(--audit-log-filter-search-background, var(--md-sys-color-surface-container))",
        })}
      >
        <Searchbar
          value={search() ?? ""}
          onInput={setSearch}
          placeholder={t`Search or paste a user ID`}
        />
      </div>
      <MenuItem value="all">
        <Trans>All users</Trans>
      </MenuItem>
      <For each={matchingUsers()}>
        {(user) => (
          <MenuItem value={user.id}>
            <Avatar
              slot="icon"
              size={24}
              src={userAvatar(user.id)}
              lazy
              hookPart="filter-avatar"
            />
            {user.name}
          </MenuItem>
        )}
      </For>
      <Show when={unlistedUserId()}>
        {(id) => <MenuItem value={id()}>{id()}</MenuItem>}
      </Show>
    </FloatingSelect>
  );
}
