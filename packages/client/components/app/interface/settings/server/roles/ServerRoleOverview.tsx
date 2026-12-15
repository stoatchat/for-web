import { For, Show, createMemo, onCleanup, onMount } from "solid-js";

import { Trans, useLingui } from "@lingui/solid/macro";
import { Server, ServerRole } from "@stoat/lib";
import { useMutation } from "@tanstack/solid-query";
import { styled } from "styled-system/jsx";

import { useClient } from "@revolt/client";
import { useModals } from "@revolt/modal";
import {
  Avatar,
  CategoryButton,
  Column,
  Draggable,
  Fab,
  Row,
  Symbol,
  Text,
  Tooltip,
} from "@revolt/ui";
import { createDragHandle } from "@revolt/ui/components/utils/Draggable";

import { css } from "styled-system/css";
import { useSettingsNavigation } from "../../Settings";

/**
 * Menu to see all roles
 */
export function ServerRoleOverview(props: { context: Server }) {
  const { navigate, registerAction } = useSettingsNavigation();
  const { openModal, showError, closeAll } = useModals();
  const { t } = useLingui();
  const client = useClient();

  // canPreviewRole only checks ManageRole, the Manage Server / Ban Members
  // requirement comes from the roles page itself being gated in ServerSettings

  const change = useMutation(() => ({
    mutationFn: (order: string[]) => props.context.setRoleOrdering(order),
    onError: showError,
  }));

  function createRole() {
    openModal({
      type: "create_role",
      server: props.context,
      callback(roleId) {
        navigate(`roles/${roleId}`);
      },
    });
  }

  const lockedRoles = createMemo(() =>
    props.context.orderedRoles.filter((role) => !role.canManageRole()),
  );

  const movableRoles = createMemo(() =>
    props.context.orderedRoles.filter((role) => role.canManageRole()),
  );

  function reorder(ids: string[]) {
    change.mutate([...lockedRoles().map((role) => role.id), ...ids]);
  }

  /**
   * Row for a single role
   */
  function RoleRow(rowProps: {
    role: ServerRole;
    handle?: ReturnType<typeof createDragHandle>;
  }) {
    const locked = () => !rowProps.handle;

    const row = (
      <ItemContainer locked={locked()}>
        <Show
          when={rowProps.handle}
          fallback={
            <LockIcon aria-label={t`Locked role`}>
              <Symbol>lock</Symbol>
            </LockIcon>
          }
        >
          <Symbol {...rowProps.handle}>drag_indicator</Symbol>
        </Show>

        <CategoryButton
          icon={
            <RoleIcon
              style={{
                background: rowProps.role.colour || "transparent",
                border: rowProps.role.colour
                  ? undefined
                  : "2px dashed var(--md-sys-color-on-surface-variant)",
              }}
            />
          }
          iconBackground={!!rowProps.role.colour}
          action={[
            // This ends up as a button inside CategoryButton's <a>, which
            // isn't ideal markup; stopPropagation below keeps the row click out
            <Show when={props.context.canPreviewRole(rowProps.role.id)}>
              <Tooltip content={t`View server as role`} placement="top">
                <ViewAsAction
                  type="button"
                  aria-label={t`View server as role`}
                  onClick={(event) => {
                    event.stopPropagation();
                    client().setViewAs(props.context.id, [rowProps.role.id]);
                    closeAll();
                  }}
                >
                  <Symbol size={20}>visibility</Symbol>
                </ViewAsAction>
              </Tooltip>
            </Show>,
            "chevron",
          ]}
          onClick={() => navigate(`roles/${rowProps.role.id}`)}
        >
          <Row>
            {rowProps.role.name}{" "}
            <Show when={rowProps.role.icon}>
              <Avatar
                shape="rounded-square"
                src={rowProps.role.icon!.previewUrl}
                size={24}
              />
            </Show>
          </Row>
        </CategoryButton>
      </ItemContainer>
    );

    return (
      <Show when={locked()} fallback={row}>
        <Tooltip
          content={t`You can't move or edit roles at or above your highest role, but you can view them.`}
          placement="top"
        >
          {row}
        </Tooltip>
      </Show>
    );
  }

  let unregisterAction: (() => void) | undefined;

  onMount(() => {
    unregisterAction = registerAction(() => (
      <Fab variant="primary" onClick={createRole}>
        <Symbol slot="icon" size={24}>
          add
        </Symbol>
      </Fab>
    ));
  });

  onCleanup(() => unregisterAction?.());

  return (
    <Column gap="lg">
      <Column gap="sm">
        <Text class="label">
          <Trans>Server Roles</Trans>
          <Show when={change.isPending}>
            {" "}
            <Trans>(changes are being saved…)</Trans>
          </Show>
        </Text>
        <div
          class={css({
            marginTop: "var(--gap-sm)",
            _tablet: { paddingBlockEnd: "80px" },
          })}
        >
          <For each={lockedRoles()}>{(role) => <RoleRow role={role} />}</For>
          <Draggable dragHandles items={movableRoles()} onChange={reorder}>
            {(entry) => (
              <RoleRow
                role={entry.item}
                handle={createDragHandle(
                  entry.dragDisabled,
                  entry.setDragDisabled,
                )}
              />
            )}
          </Draggable>
          <ItemContainer>
            <DragHandleSpacer />
            <CategoryButton
              icon={<Symbol size={20}>public</Symbol>}
              action={[
                <Show when={props.context.canPreviewRole()}>
                  <Tooltip content={t`View server as role`} placement="top">
                    <ViewAsAction
                      type="button"
                      aria-label={t`View server as role`}
                      onClick={(event) => {
                        event.stopPropagation();
                        client().setViewAs(props.context.id);
                        closeAll();
                      }}
                    >
                      <Symbol size={20}>visibility</Symbol>
                    </ViewAsAction>
                  </Tooltip>
                </Show>,
                "chevron",
              ]}
              description={
                <Trans>Permissions available without any role</Trans>
              }
              onClick={() => navigate("roles/default")}
            >
              <Trans>Everyone</Trans>
            </CategoryButton>
          </ItemContainer>
        </div>
      </Column>
    </Column>
  );
}

const RoleIcon = styled("div", {
  base: {
    width: "100%",
    height: "100%",
    aspectRatio: "1/1",
    borderRadius: "100%",
  },
});

const ItemContainer = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-md)",
    paddingBottom: "var(--gap-md)",

    // grow the button to full width
    "& > :nth-child(2)": {
      flexGrow: 1,
    },
  },
  variants: {
    locked: {
      true: {
        opacity: 0.5,
      },
    },
  },
});

const LockIcon = styled("span", {
  base: {
    display: "flex",
    width: "24px",
    flexShrink: 0,
    justifyContent: "center",
    color: "var(--md-sys-color-on-surface-variant)",
  },
});

const ViewAsAction = styled("button", {
  base: {
    display: "flex",
    cursor: "pointer",
    padding: "var(--gap-sm)",
    border: "none",
    borderRadius: "var(--borderRadius-full)",
    color: "inherit",
    background: "transparent",
    "&:focus-visible": {
      outline: "2px solid var(--md-sys-color-primary)",
    },
  },
});

const DragHandleSpacer = styled("div", {
  base: {
    width: "24px",
    flexShrink: 0,
  },
});
