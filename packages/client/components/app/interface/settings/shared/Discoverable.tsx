import { Trans } from "@lingui/solid/macro";
import {
  createResource,
  createSignal,
  ErrorBoundary,
  Match,
  Show,
  Suspense,
  Switch,
} from "solid-js";

import { Bot, Server } from "@stoat/lib";
import { styled } from "styled-system/jsx";

import { cleanError, useError } from "@revolt/i18n";
import { useInstance } from "@revolt/instance";
import { useModals } from "@revolt/modal";
import { CategoryButton, CircularProgress, Symbol, Text } from "@revolt/ui";

/**
 * Whether an error is an API NotFound response
 */
function isNotFoundError(error: unknown): boolean {
  const parsed = cleanError(error);
  return (
    !!parsed &&
    typeof parsed === "object" &&
    (parsed as { type?: unknown }).type === "NotFound"
  );
}

export function Discoverable(props: {
  discoverable: Bot | Server;
  fullPage?: boolean;
}) {
  const { isStoat } = useInstance();
  const { showError } = useModals();
  const err = useError();

  const [isSubmitting, setIsSubmitting] = createSignal(false);

  const [discoverRequest, discoverRequestActions] = createResource(
    () => props.discoverable,
    async (discoverable) => {
      try {
        return await discoverable.discoverRequestStatus();
      } catch (error) {
        // 404 means no discover request exists yet
        if (isNotFoundError(error)) {
          return null;
        }
        throw error;
      }
    },
  );

  const onDiscoverRequestClick = async () => {
    if (isSubmitting()) return;
    setIsSubmitting(true);
    try {
      await props.discoverable.requestDiscover();
      discoverRequestActions.mutate({
        type: props.discoverable instanceof Bot ? "Bot" : "Server",
        id: props.discoverable.id,
        status: "Pending",
      });
    } catch (error) {
      showError(new Error(err(error, "discover")));
    } finally {
      setIsSubmitting(false);
    }
  };

  const onCancelDiscoverRequestClick = async () => {
    if (isSubmitting()) return;
    setIsSubmitting(true);
    try {
      await props.discoverable.cancelDiscoverRequest();
      discoverRequestActions.mutate(null);
    } catch (error) {
      if (isNotFoundError(error)) {
        discoverRequestActions.mutate(null);
      } else {
        showError(new Error(err(error, "discover")));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Show when={isStoat}>
      <Show when={!props.fullPage}>
        <Text class="title" size="medium">
          <Trans>Discover</Trans>
        </Text>
      </Show>
      <Show
        when={!props.discoverable.discoverable}
        fallback={
          <MessagePreview>
            <Text class="title" size="small">
              <Trans>
                This {props.discoverable instanceof Bot ? "bot" : "server"} is
                discoverable
              </Trans>
            </Text>
            <Text>
              <Trans>
                Contact support to remove this{" "}
                {props.discoverable instanceof Bot ? "bot" : "server"} from
                discover
              </Trans>
            </Text>
          </MessagePreview>
        }
      >
        <Suspense fallback={<CircularProgress />}>
          <ErrorBoundary
            fallback={(e: Error, reset) => (
              <>
                <MessagePreview>
                  <Text class="title" size="small">
                    <Trans>Can't get discover request status right now</Trans>
                  </Text>
                  <Text>{err(e, "discover")}</Text>
                </MessagePreview>
                <CategoryButton.Group>
                  <CategoryButton
                    icon={<Symbol size={22}>refresh</Symbol>}
                    action="chevron"
                    onClick={() => {
                      discoverRequestActions.refetch();
                      reset();
                    }}
                  >
                    <Trans>Try again</Trans>
                  </CategoryButton>
                </CategoryButton.Group>
              </>
            )}
          >
            <Show
              when={discoverRequest()}
              keyed={true}
              fallback={
                <DiscoverButton
                  discoverable={props.discoverable}
                  disabled={isSubmitting()}
                  onDiscoverRequestClick={onDiscoverRequestClick}
                />
              }
            >
              {(dr) => {
                return (
                  <Switch>
                    <Match
                      when={
                        dr.status === "Pending" || dr.status === "UnderReview"
                      }
                    >
                      <MessagePreview>
                        <Text class="title" size="small">
                          <Trans>
                            Your{" "}
                            {props.discoverable instanceof Bot
                              ? "bot"
                              : "server"}{" "}
                            is under review
                          </Trans>
                        </Text>
                        <Text>
                          <Trans>
                            Check back often to see if your{" "}
                            {props.discoverable instanceof Bot
                              ? "bot"
                              : "server"}{" "}
                            has been approved!
                          </Trans>
                        </Text>
                      </MessagePreview>
                      <CategoryButton.Group>
                        <CategoryButton
                          description={
                            <Trans>
                              Cancel your discover request and remove it from
                              the review queue
                            </Trans>
                          }
                          icon={<Symbol size={22}>cancel</Symbol>}
                          action="chevron"
                          disabled={isSubmitting()}
                          onClick={onCancelDiscoverRequestClick}
                        >
                          <Trans>Cancel discover request</Trans>
                        </CategoryButton>
                      </CategoryButton.Group>
                    </Match>
                    <Match
                      when={
                        typeof dr.status === "object" &&
                        (dr.status as { Denied: string | null }).Denied !==
                          undefined
                      }
                    >
                      <MessagePreview>
                        <Text class="title" size="small">
                          <Trans>Your discover request has been denied</Trans>
                        </Text>
                        <Text>
                          {(dr.status as { Denied: string | null }).Denied ? (
                            <>
                              <Trans>
                                Reason:{" "}
                                {
                                  (dr.status as { Denied: string | null })
                                    .Denied
                                }
                              </Trans>
                              <br />
                            </>
                          ) : undefined}
                          <Trans>You can request again below</Trans>
                        </Text>
                      </MessagePreview>
                      <DiscoverButton
                        discoverable={props.discoverable}
                        disabled={isSubmitting()}
                        onDiscoverRequestClick={onDiscoverRequestClick}
                      />
                    </Match>
                    <Match
                      when={
                        typeof dr.status === "object" &&
                        (dr.status as { Removed: string | null }).Removed !==
                          undefined
                      }
                    >
                      <MessagePreview>
                        <Text class="title" size="small">
                          <Trans>Your discover request has been removed</Trans>
                        </Text>
                        <Text>
                          {(dr.status as { Removed: string | null }).Removed ? (
                            <>
                              <Trans>
                                Reason:{" "}
                                {
                                  (dr.status as { Removed: string | null })
                                    .Removed
                                }{" "}
                                Contact support for more information.
                              </Trans>
                              <br />
                            </>
                          ) : undefined}
                        </Text>
                      </MessagePreview>
                    </Match>
                  </Switch>
                );
              }}
            </Show>
          </ErrorBoundary>
        </Suspense>
      </Show>
    </Show>
  );
}

function DiscoverButton(props: {
  discoverable: Bot | Server;
  disabled?: boolean;
  onDiscoverRequestClick: () => void;
}) {
  return (
    <CategoryButton.Group>
      <CategoryButton
        description={
          props.discoverable instanceof Bot ? (
            <Trans>
              Allow others to add your bot to their servers from Discover
            </Trans>
          ) : (
            <Trans>Allow others to join your server from Discover</Trans>
          )
        }
        icon={<Symbol size={22}>public</Symbol>}
        action="chevron"
        disabled={props.disabled}
        onClick={props.onDiscoverRequestClick}
      >
        <Trans>Submit to Discover</Trans>
      </CategoryButton>
    </CategoryButton.Group>
  );
}

const MessagePreview = styled("div", {
  base: {
    display: "flex",
    flexDirection: "column",
    padding: "var(--gap-md)",
    gap: "var(--message-group-spacing)",
  },
});
