import { Trans } from "@lingui/solid/macro";
import { Markdown } from "@revolt/markdown";
import { useState } from "@revolt/state";
import {
  Button,
  CircularProgress,
  IconButton,
  Row,
  Symbol,
  typography,
} from "@revolt/ui";
import { ServerMember, User } from "@stoat/lib";
import { Show } from "solid-js";
import { cva } from "styled-system/css";
import { BannerHeader } from "./BannerHeader";
import { MutualCollapsable } from "./Mutuals";
import { useFullProfile } from "./ProfileView";

interface UserCard2Props {
  user: User;
  member?: ServerMember;
}

export function UserCard2(props: UserCard2Props) {
  const user = () => props.user;
  const profile = useFullProfile(user());
  const { settings } = useState();

  return (
    <div class={Base()}>
      <BannerHeader
        user={user()}
        bannerUrl={profile()?.data.profile?.animatedBannerURL}
      />
      <div class={ActionRow()}>
        <Button id="stt-uc-primary-action">
          {/* TODO: match whatever we have on the old card */}
          <Row align>
            <Show when={props.user.self} fallback={"TODO"}>
              <Symbol>edit</Symbol>
              <span id="stt-uc-edit-profile">
                <Trans>Edit Profile</Trans>
              </span>
            </Show>
          </Row>
        </Button>
        <IconButton variant="tonal" id="stt-uc-more-opts">
          <Symbol>more_vert</Symbol>
        </IconButton>
      </div>
      <Show when={profile()?.data.profile?.content}>
        <section class={BioContainer()}>
          <Markdown content={profile()?.data.profile?.content} />
        </section>
      </Show>
      <Show when={!user().self}>
        <section>
          <h2 class={SectionHeader()}>Mutuals</h2>
          <Show when={!profile().isFetching} fallback={<CircularProgress />}>
            <MutualCollapsable users={profile().data.mutuals?.users} />
            <MutualCollapsable groups={profile().data.mutuals?.groups} />
          </Show>
        </section>
      </Show>
      <section>
        <h2 class={SectionHeader()}>Roles</h2>
      </section>
      <section>
        <h2 class={SectionHeader()}>Joined</h2>
      </section>
      <Show when={settings.getValue("advanced:copy_id")}>
        <section>
          <h2 class={SectionHeader()}>User ID</h2>
        </section>
      </Show>
    </div>
  );
}

const Base = cva({
  base: {
    display: "flex",
    paddingBlock: "24px",
    flexDirection: "column",
    minHeight: 0,
    gap: "var(--gap-lg)",
    "& section": {
      display: "flex",
      flexDirection: "column",
      minHeight: 0,
      gap: "var(--gap-lg)",
    },
  },
});

const ActionRow = cva({
  base: {
    minHeight: 0,
    display: "flex",
    gap: "var(--gap-sm)",
    flexWrap: "nowrap",
    "& > button#stt-uc-primary-action": {
      flexGrow: 1,
      minWidth: 0,
    },
    "& > button#stt-uc-more-opts": {
      minWidth: 0,
      width: "max-content",
    },
  },
});

const BioContainer = cva({
  base: {
    backgroundColor: "var(--md-sys-color-surface-bright)",
    color: "var(--md-sys-color-on-surface)",
    borderRadius: "var(--borderRadius-xl)",
    minWidth: 0,
    overflowWrap: "break-word",
    minHeight: 0,
    padding: "20px",
  },
});

const SectionHeader = cva({
  base: {
    ...typography.raw({ class: "title", size: "small" }),
    color: "var(--md-sys-color-primary)",
  },
});
