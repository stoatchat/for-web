import { For, Show, createMemo } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { ServerMember } from "@stoat/lib";
import { styled } from "styled-system/jsx";

import { useModals } from "@revolt/modal";

import { Ripple, Text, typography } from "../../design";
import { Row } from "../../layout";

import { ProfileCard } from "./ProfileCard";

export function ProfileRoles(props: { member?: ServerMember }) {
  const { openModal } = useModals();

  const visibleRoles = createMemo(() =>
    props.member
      ? props.member.orderedRoles.filter((r) =>
          props.member?.server ? props.member.server.roles.has(r.id) : true,
        )
      : [],
  );

  function openRoles() {
    openModal({ type: "user_profile_roles", member: props.member! });
  }

  return (
    <Show when={visibleRoles().length}>
      <ProfileCard
        data-component="profile"
        data-part="roles"
        isLink
        onClick={openRoles}
      >
        <Ripple />

        <Text class="title" size="large">
          <Trans>Roles</Trans>
        </Text>
        <div use:invisibleScrollable>
          <For each={visibleRoles().toReversed()}>
            {(role) => (
              <Row align data-component="profile" data-part="role">
                <Role>{role.name}</Role>
                <RoleIcon style={{ "--role-color": role.colour }} />
              </Row>
            )}
          </For>
        </div>
      </ProfileCard>
    </Show>
  );
}

const Role = styled("span", {
  base: {
    flexGrow: 1,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    ...typography.raw({ class: "label" }),
  },
});

const RoleIcon = styled("div", {
  base: {
    width: "8px",
    height: "8px",
    aspectRatio: "1/1",
    borderRadius: "100%",
    background: "var(--role-color, var(--md-sys-color-outline-variant))",
  },
});
