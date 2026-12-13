import { createMemo, Match, Show, Switch } from "solid-js";

import { Plural, Trans, useLingui } from "@lingui/solid/macro";
import { VirtualContainer } from "@minht11/solid-virtual-container";
import { Channel, ServerMember, User } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { floatingUserMenus } from "@revolt/app/menus/UserContextMenu";
import { useClient } from "@revolt/client";
import { createIsTimedOut } from "@revolt/common/lib/createIsTimedOut";
import { TextWithEmoji } from "@revolt/markdown";
import { userInformation } from "@revolt/markdown/users";
import {
  Avatar,
  Deferred,
  HookScope,
  MenuButton,
  OverflowingText,
  Row,
  Symbol,
  Tooltip,
  typography,
  Username,
  UserStatus,
} from "@revolt/ui";

interface Props {
  /**
   * Channel
   */
  channel: Channel;

  /**
   * Scroll target element
   */
  scrollTargetElement: HTMLDivElement;

  /**
   * Whether the server is very large and should not display all member information
   */
  isLargeServer?: boolean;
}

/**
 * Member Sidebar
 */
export function MemberSidebar(props: Props) {
  return (
    <Switch>
      <Match when={props.channel.type === "Group"}>
        <GroupMemberSidebar
          channel={props.channel}
          scrollTargetElement={props.scrollTargetElement}
        />
      </Match>
      <Match when={props.channel.type === "TextChannel"}>
        <ServerMemberSidebar
          channel={props.channel}
          scrollTargetElement={props.scrollTargetElement}
          isLargeServer={props.isLargeServer}
        />
      </Match>
    </Switch>
  );
}

/**
 * Server Member Sidebar
 */
export function ServerMemberSidebar(props: Props) {
  const client = useClient();
  const { t } = useLingui();

  type MemberRoleElement =
    | {
        t: 0;
        name: string;
        count: number;
        icon?: string | null;
        kind: "role" | "online" | "offline";
      }
    | { t: 1; member: ServerMember; icon?: never; isOnline: boolean };

  const elements = createMemo(() => {
    const hoistedRoles = props.channel.server!.orderedRoles.filter(
      (role) => role.hoist,
    );

    const restricted = props.channel.potentiallyRestrictedChannel;
    const byRole: Map<string, { member: ServerMember; displayName: string }[]> =
      new Map();
    byRole.set("default", []);
    byRole.set("offline", []);
    hoistedRoles.forEach((role) => byRole.set(role.id, []));

    for (const member of client().serverMembers.values()) {
      if (member.id.server !== props.channel.serverId) {
        continue;
      }
      // If the channel is restricted, check for permission
      if (restricted && !member.hasPermission(props.channel, "ViewChannel")) {
        continue;
      }

      // Only hit the store once to reduce watchers.
      // If you need to access anything on the member in a loop define a const here.
      const memberRoles = member.roles;
      const memberName = member.nickname ?? member.user?.displayName ?? "";

      if (!member.user?.online) {
        byRole.get("offline")!.push({
          member,
          displayName: memberName,
        });
        continue;
      }

      if (memberRoles.length) {
        let assigned;
        for (const hoistedRole of hoistedRoles) {
          if (memberRoles.includes(hoistedRole.id)) {
            byRole.get(hoistedRole.id)!.push({
              member,
              displayName: memberName,
            });
            assigned = true;
            break;
          }
        }

        if (assigned) continue;
      }

      byRole.get("default")!.push({
        member,
        displayName: memberName,
      });
    }

    const roles: { id: string; name: string; icon?: string }[] = [];

    const elements: MemberRoleElement[] = [];

    for (const role of hoistedRoles) {
      roles.push({
        id: role.id,
        name: role.name,
        icon: role.icon?.previewUrl,
      });
    }
    roles.push({ id: "default", name: t`Online` });
    roles.push({ id: "offline", name: t`Offline` });

    for (const role of roles) {
      const roleMembers = byRole
        .get(role.id)!
        .sort((a, b) => a.displayName?.localeCompare(b.displayName) || 0);

      if (!roleMembers?.length) {
        continue;
      }

      elements.push({
        t: 0,
        name: role.name,
        icon: role.icon,
        count: roleMembers.length,
        kind:
          role.id === "default"
            ? "online"
            : role.id === "offline"
              ? "offline"
              : "role",
      });

      for (const member of roleMembers) {
        elements.push({
          t: 1,
          member: member.member,
          isOnline: role.id !== "offline",
        });
      }
    }

    return elements;
  });

  const onlineMembers = createMemo(
    () => elements().filter((ele) => ele.t === 1 && ele.isOnline).length,
  );

  return (
    <HookScope value="member-list">
      <Container
        data-component="member-list"
        data-part="root"
        data-variant="server"
        data-large={props.isLargeServer || undefined}
      >
        <Show when={!props.isLargeServer}>
          <MemberTitle
            data-component="member-list"
            data-part="title"
            bottomMargin="yes"
          >
            <Row align>
              <UserStatus size="0.7em" status="Online" />
              <Trans>{onlineMembers()} members online</Trans>
            </Row>
          </MemberTitle>
        </Show>

        <Deferred>
          <VirtualContainer
            items={elements()}
            scrollTarget={props.scrollTargetElement}
            itemSize={{ height: 42 }}
          >
            {(item) => (
              <div
                style={{
                  ...item.style,
                  width: "100%",
                }}
              >
                <Switch
                  fallback={
                    <CategoryTitle
                      data-component="member-list"
                      data-part="category"
                      data-kind={(item.item as { kind: string }).kind}
                    >
                      <Show when={item.item.icon}>
                        <RoleIcon
                          data-component="member-list"
                          data-part="category-icon"
                          src={item.item.icon!}
                          alt=""
                        />
                      </Show>
                      <span
                        data-component="member-list"
                        data-part="category-name"
                      >
                        {(item.item as { name: string }).name}
                      </span>
                      <span
                        data-component="member-list"
                        data-part="category-count"
                      >
                        {" – "}
                        {(item.item as { count: number }).count}
                      </span>
                    </CategoryTitle>
                  }
                >
                  <Match when={item.item.t === 1}>
                    <Member
                      member={(item.item as { member: ServerMember }).member}
                    />
                  </Match>
                </Switch>
              </div>
            )}
          </VirtualContainer>
        </Deferred>
      </Container>
    </HookScope>
  );
}

/**
 * Group Member Sidebar
 */
export function GroupMemberSidebar(props: Props) {
  return (
    <HookScope value="member-list">
      <Container
        data-component="member-list"
        data-part="root"
        data-variant="group"
      >
        <MemberTitle data-component="member-list" data-part="title">
          <Row align>
            <Plural
              value={props.channel.recipientIds.size}
              one="# member"
              other="# members"
            />
          </Row>
        </MemberTitle>

        <Deferred>
          <VirtualContainer
            items={props.channel.recipients.toSorted((a, b) =>
              a.displayName.localeCompare(b.displayName),
            )}
            scrollTarget={props.scrollTargetElement}
            itemSize={{ height: 42 }}
          >
            {(item) => (
              <div
                style={{
                  ...item.style,
                  width: "100%",
                }}
              >
                <Member user={item.item} group={props.channel} />
              </div>
            )}
          </VirtualContainer>
        </Deferred>
      </Container>
    </HookScope>
  );
}

/**
 * Container styles
 */
const Container = styled("div", {
  base: {
    paddingRight: "var(--gap-md)",
  },
});

/**
 * Faded avatar for timed out members (shown to moderators)
 */
const timedOutAvatar = css({
  opacity: "var(--member-list-timed-out-opacity, 0.5)",
});

/**
 * Member name colour, the role colour unless overridden by custom CSS
 *
 * Set on the coloured name itself (see ColouredText), so that
 * --member-list-name-color only affects member names, and
 * --member-list-name-default-color only names without a role colour.
 */
const nameColour = css({
  "--_coloured-text-override": "var(--member-list-name-color)",
  "--_coloured-text-default": "var(--member-list-name-default-color)",
});

/**
 * Category Title
 */
const CategoryTitle = styled("div", {
  base: {
    padding: "var(--member-list-category-spacing, 28px) 14px 0",
    color:
      "var(--member-list-category-foreground, var(--md-sys-color-on-surface))",
    display: "flex",
    alignItems: "center",
    gap: "6px",

    ...typography.raw({ class: "label", size: "small" }),
  },
});

const RoleIcon = styled("img", {
  base: {
    width: "var(--member-list-role-icon-size, 16px)",
    height: "var(--member-list-role-icon-size, 16px)",
    borderRadius: "var(--member-list-role-icon-radius, var(--borderRadius-sm))",
    objectFit: "cover",
  },
});

/**
 * Member title
 */
const MemberTitle = styled("div", {
  base: {
    marginTop: "12px",
    marginLeft: "14px",
    color:
      "var(--member-list-title-foreground, var(--md-sys-color-on-surface))",

    ...typography.raw({ class: "label", size: "small" }),
  },
  variants: {
    bottomMargin: {
      no: {},
      yes: {
        marginBottom: "-12px",
      },
    },
  },
});

/**
 * Styles required to correctly display name and status
 */
const NameStatusStack = styled("div", {
  base: {
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
  },
});

function Member(props: {
  user?: User;
  member?: ServerMember;
  group?: Channel;
}) {
  const { t } = useLingui();

  /**
   * Create user information
   */
  const user = () =>
    userInformation((props.user ?? props.member?.user)!, props.member);

  const timedOut = createIsTimedOut(() => props.member?.timeout);

  const moderationPerms = createMemo(() =>
    props.member?.server?.member?.hasPermission(
      props.member!.server! ?? props.group!,
      "TimeoutMembers",
    ),
  );

  const status = () =>
    (props.user ?? props.member?.user)?.statusMessage((s) =>
      s === "Online"
        ? t`Online`
        : s === "Busy"
          ? t`Busy`
          : s === "Focus"
            ? t`Focus`
            : s === "Idle"
              ? t`Idle`
              : t`Offline`,
    );

  return (
    <div
      use:floating={floatingUserMenus(
        (props.user ?? props.member?.user)!,
        props.member,
        (props.user ?? props.member?.user)?.bot,
        undefined,
        props.group,
      )}
    >
      <MenuButton
        data-online={(props.user ?? props.member?.user)?.online || undefined}
        data-bot={!!(props.user ?? props.member?.user)?.bot || undefined}
        data-timed-out={(timedOut() && moderationPerms()) || undefined}
        size="normal"
        attention={
          (props.user ?? props.member?.user)?.online ? "active" : "muted"
        }
        icon={
          <div
            classList={{
              [timedOutAvatar]: !!(timedOut() && moderationPerms()),
            }}
          >
            <Avatar
              src={user().avatar}
              size={32}
              holepunch="bottom-right"
              overlay={
                <UserStatus.Graphic
                  status={(props.user ?? props.member?.user)?.presence}
                />
              }
            />
          </div>
        }
      >
        <NameStatusStack>
          <OverflowingText>
            <Row align gap="xs">
              <Username
                data-component="member-list"
                data-part="name"
                username={user().username}
                colour={user().colour!}
                textClass={nameColour}
              />
              <Show when={timedOut() && moderationPerms()}>
                <Tooltip
                  content={t`Timed out until ${props.member!.timeout!.toLocaleString()}`}
                  placement="top"
                >
                  <Symbol
                    data-component="member-list"
                    data-part="timeout-icon"
                    size={14}
                  >
                    timer_off
                  </Symbol>
                </Tooltip>
              </Show>
            </Row>
          </OverflowingText>
          <Show when={status()}>
            <Tooltip
              content={() => <TextWithEmoji content={status()!} />}
              placement="top-start"
              aria={status()!}
            >
              <OverflowingText
                class={typography({ class: "_status" })}
                data-component="member-list"
                data-part="status"
              >
                <TextWithEmoji content={status()!} />
              </OverflowingText>
            </Tooltip>
          </Show>
        </NameStatusStack>
      </MenuButton>
    </div>
  );
}
