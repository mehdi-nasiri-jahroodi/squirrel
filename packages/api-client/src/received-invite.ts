import {
  mutationOptions,
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";
import { loadAnswer, type RequestError, retryOnce } from "./request-error";

export type ReceivedInvite = InferResponseType<typeof api.invites.open.$post>;

// The answer depends on who asks, so the person is part of the key. Undefined when signed out.
export const receivedInviteQuery = (secret: string, personId: string | undefined) =>
  queryOptions({
    queryKey: ["received-invite", secret, personId ?? null],
    queryFn: () => loadAnswer(api.invites.open.$post({ json: { secret } })),
    // Only ten of these requests a minute are allowed. Joining checks the invite again anyway.
    staleTime: Infinity,
  });

const CHANGED_INVITE: RequestError["code"][] = ["invite_ended", "already_in_household"];

export const acceptInviteMutation = (
  queryClient: QueryClient,
  secret: string,
  personId: string | undefined,
) => {
  const { queryKey } = receivedInviteQuery(secret, personId);
  return mutationOptions({
    mutationFn: () => loadAnswer(api.invites.accept.$post({ json: { secret } })),
    ...retryOnce,
    // The same as opening the link once more.
    onSuccess: ({ householdId }) => {
      queryClient.setQueryData(queryKey, { status: "joined", householdId });
    },
    onError: async ({ code }) => {
      if (CHANGED_INVITE.includes(code)) await queryClient.invalidateQueries({ queryKey });
    },
  });
};

export const useReceivedInvite = (secret: string, personId: string | undefined) =>
  useQuery(receivedInviteQuery(secret, personId));
export const useAcceptInvite = (secret: string, personId: string | undefined) =>
  useMutation(acceptInviteMutation(useQueryClient(), secret, personId));
