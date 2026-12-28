import { For, Show, Suspense, createSignal, onCleanup } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { API, Channel } from "@stoat/lib";
import { useQuery } from "@tanstack/solid-query";

import { Message } from "@revolt/app";
import { useClient } from "@revolt/client";
import { Button, CircularProgress, Row } from "@revolt/ui";

/**
 * Message search sidebar
 */
export function TextSearchSidebar(props: {
  channel: Channel;
  query: Omit<API.DataMessageSearch, "include_users">;
}) {
  const client = useClient();
  const [sort, setSort] = createSignal<API.DataMessageSearch["sort"]>("Latest");

  const query = useQuery(() => ({
    queryKey: ["search", props.channel.id, props.query, sort()],
    queryFn: () =>
      props.channel
        .searchWithUsers(
          props.query.sort
            ? props.query
            : {
                ...props.query,
                sort: sort(),
              },
        )
        .then((result) => result.messages),
  }));

  return (
    <>
      <Show when={!props.query.sort}>
        <Row gap="xs" justify="stretch">
          <Button
            group="connected-start"
            groupActive={sort() === "Relevance"}
            onPress={() => setSort("Relevance")}
          >
            <Trans>Relevance</Trans>
          </Button>
          <Button
            group="connected"
            groupActive={sort() === "Latest"}
            onPress={() => setSort("Latest")}
          >
            <Trans>Latest</Trans>
          </Button>
          <Button
            group="connected-end"
            groupActive={sort() === "Oldest"}
            onPress={() => setSort("Oldest")}
          >
            <Trans>Oldest</Trans>
          </Button>
        </Row>
      </Show>
      <Suspense fallback={<CircularProgress />}>
        <For each={query.data}>
          {(message) => {
            // Keep displayed results from being trimmed while the
            // sidebar is open
            client().messageController.protect(message.id);
            onCleanup(() => client().messageController.unprotect(message.id));

            return (
              <a href={message.path}>
                <Message message={message} isLink />
              </a>
            );
          }}
        </For>
      </Suspense>
    </>
  );
}
