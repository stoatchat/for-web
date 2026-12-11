import { Trans } from "@lingui/solid/macro";
import { Avatar, Column, OverflowingText, typography } from "@revolt/ui";
import { Channel, Server, User } from "@stoat/lib";
import { createMemo, For, Show } from "solid-js";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

interface Props {
  users?: User[];
  groups?: (Server | Channel)[];
}

export function MutualCollapsable(props: Props) {
  const userAvatars = createMemo(() =>
    props.users?.slice(0, 3).map((u) => u.avatar),
  );

  const serverIcons = createMemo(() =>
    props.groups?.slice(0, 3).map((thing) => thing.icon),
  );

  const names = createMemo(() =>
    props.users?.map((u) => u.displayName ?? u.username).join(", "),
  );

  const computedLength = () => (userAvatars() || serverIcons())?.length ?? 0;

  return (
    <div class={Base()}>
      <Avatars>
        <For each={userAvatars() || serverIcons()}>
          {(f, idx) => (
            <Avatar
              src={f?.createFileURL()}
              shape="circle"
              size={32}
              holepunch={
                idx() + 1 < computedLength() ? "overlap-subtle" : "none"
              }
            />
          )}
        </For>
      </Avatars>
      <Column minWidth={0} gap="none">
        <p>
          <Show
            when={props.users}
            fallback={<Trans>{props.groups?.length} groups</Trans>}
          >
            <Trans>{props.users?.length} friends</Trans>
          </Show>
        </p>
        <Show when={props.users}>
          <span>
            <OverflowingText>{names()}</OverflowingText>
          </span>
        </Show>
      </Column>
    </div>
  );
}

const Base = cva({
  base: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    gap: "var(--gap-md)",
    backgroundColor: "var(--md-sys-color-surface)",
    color: "var(--md-sys-color-on-surface)",
    padding: "16px",
    borderRadius: "var(--borderRadius-lg)",
    "& span": {
      ...typography.raw({ class: "label", size: "small" }),
      color: "var(--md-sys-color-on-surface-variant)",
    },
  },
});

const Avatars = styled("div", {
  base: {
    display: "flex",
    flexShrink: 0,
    height: "fit-content",

    "& :not(:first-child)": {
      marginInlineStart: "-13px",
    },
  },
});
