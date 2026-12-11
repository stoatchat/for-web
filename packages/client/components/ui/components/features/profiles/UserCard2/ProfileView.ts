import { useClient } from "@revolt/client";
import { Client, User } from "@stoat/lib";
import { useQueries } from "@tanstack/solid-query";
import { createMemo } from "solid-js";

async function fetchMutuals(client: () => Client, user: User) {
  if (user.self || user.bot) {
    return {
      users: [],
      groups: [],
    };
  }

  const clnt = client();
  const { users, servers } = await user.fetchMutual();

  return {
    users: users
      .map((userId) => clnt.users.get(userId)!)
      .filter((user) => user),
    groups: [
      ...servers
        .map((serverId) => clnt.servers.get(serverId)!)
        .filter((server) => server),
      ...clnt.channels.filter(
        (channel) =>
          channel.type === "Group" && channel.recipientIds.has(user.id),
      ),
    ],
  };
}
async function fetchProfile(user: User) {
  return await user.fetchProfile();
}

export function useFullProfile(user: User) {
  const sharedClient = useClient();

  const query = useQueries(() => ({
    queries: [
      {
        queryKey: ["profile", user.id],
        queryFn: () => fetchProfile(user),
      },
      {
        queryKey: ["mutuals", user.id],
        queryFn: () => fetchMutuals(sharedClient, user),
        enabled: !user.self,
      },
    ],
  }));

  // Solid requires us to create an intermediate variable so that it's
  // compiler can properly analyze reactivity. Which is stupid, because
  // it's not going to be used here anyway.
  // - Amelia
  const combinedResult = createMemo(() => {
    const [profile, mutuals] = query;

    return {
      data: {
        profile: profile.data,
        mutuals: mutuals.data,
      },
      isPending: query.some((r) => r.isPending),
      isFetching: query.some((r) => r.isFetching),
      isError: query.some((r) => r.isError),
      errors: query.map((r) => r.error).filter(Boolean),
    };
  });

  return combinedResult;
}
