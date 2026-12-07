import { User } from "@stoat/lib";
import { useQuery } from "@tanstack/solid-query";

import { useClient } from ".";

/**
 * Create a new resource for current account's MFA configuration
 * @returns MFA configuration
 */
export function createMfaResource() {
  const client = useClient();

  return useQuery(() => ({
    queryKey: ["mfa", client().user?.id],
    queryFn: () => client().account.mfa(),
    enabled: !!client().user,
    throwOnError: true,
  }));
}

/**
 * Create a new resource for user profile
 * @param user User
 * @returns User profile resource
 */
export function createProfileResource(user: User) {
  return useQuery(() => ({
    queryKey: ["profile", user.id],
    queryFn: () => user!.fetchProfile(),
    throwOnError: true,
  }));
}

/**
 * Create a new resource for own user profile
 * @returns User profile resource
 */
export function createOwnProfileResource() {
  const client = useClient();
  return useQuery(() => ({
    queryKey: ["profile", client().user?.id],
    queryFn: () => client().user!.fetchProfile(),
    enabled: !!client().user,
    throwOnError: true,
  }));
}

/**
 * Create a new resource for own bots
 * @returns List of owned bots
 */
export function createOwnBotsResource() {
  const client = useClient();
  return useQuery(() => ({
    queryKey: ["bots", client().user?.id],
    queryFn: () => client().bots.fetchOwned(),
    enabled: !!client().user,
    throwOnError: true,
  }));
}
