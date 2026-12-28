import { useLingui } from "@lingui/solid/macro";
import { useQuery } from "@tanstack/solid-query";
import { JSX, onMount, Show } from "solid-js";
import { cva } from "styled-system/css";
import { styled } from "styled-system/jsx";

import { useDevice } from "@revolt/common";
import { useModals } from "@revolt/modal";

import { Profile } from "../features";
import { HookScope } from "../utils/selectorHooks";

/**
 * Base element for the card
 */
const base = cva({
  base: {
    // padding: "var(--gap-md)",

    color: "var(--user-card-foreground, var(--md-sys-color-on-surface))",
    background:
      "var(--user-card-background, var(--md-sys-color-surface-container-high))",
    boxShadow: "var(--md-sys-elevation-2)",

    width: "var(--user-card-width, 340px)",
    height: "var(--user-card-height, 400px)",

    borderRadius: "var(--user-card-radius, var(--borderRadius-xl))",
  },
});

/**
 * User Card
 */
export function UserCard(
  props: JSX.Directives["floating"]["userCard"] &
    object & { onClose: () => void },
) {
  const { isMobile } = useDevice();
  const { openModal } = useModals();
  const { t } = useLingui();
  const query = useQuery(() => ({
    queryKey: ["profile", props.user.id],
    queryFn: () => props.user.fetchProfile(),
  }));

  function openFull() {
    openModal({ type: "user_profile", user: props.user, member: props.member });
    props.onClose();
  }

  onMount(() => {
    if (isMobile) openFull();
  });

  return (
    <Show when={!isMobile}>
      <div
        data-component="user-card"
        data-part="root"
        use:invisibleScrollable={{ class: base() }}
        on:pointerdown={(e) => {
          e.preventDefault();
        }}
      >
        <HookScope value="profile">
          <Grid>
            <Profile.Banner
              width={2}
              user={props.user}
              member={props.member}
              bannerUrl={query.data?.animatedBannerURL}
              onClick={openFull}
            />
            <Profile.Actions
              user={props.user}
              member={props.member}
              onClose={props.onClose}
              width={2}
            />
            <Profile.Roles member={props.member} />
            <Profile.Badges user={props.user} />
            <Profile.Status user={props.user} />
            <Profile.Joined user={props.user} member={props.member} />{" "}
            <Show when={props.bot}>
              <Profile.Owner bot={props.bot!} />
            </Show>
            <Profile.Bio
              content={
                props.user.isSystem
                  ? t`Automated messages from the platform.`
                  : query.data?.content
              }
              onClick={openFull}
            />
          </Grid>
        </HookScope>
      </div>
    </Show>
  );
}

const Grid = styled("div", {
  base: {
    display: "grid",
    gap: "var(--gap-md)",
    padding: "var(--gap-md)",
    gridTemplateColumns: "repeat(2, 1fr)",
  },
});
