import type { MemberToAdd, NewInvite } from "@squirrel/schemas";
import {
  mutationOptions,
  type QueryClient,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";
import { householdQuery } from "./household";
import { meQuery } from "./me";
import { loadAnswer, type RequestError, sendRequest, shouldRetry } from "./request-error";

const { members, invites } = api.households[":householdId"];

export type Invite = InferResponseType<typeof invites.$post>;

// The list of people, and the number of people in the list of homes.
async function reloadPeople(queryClient: QueryClient, householdId: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: householdQuery(householdId).queryKey }),
    queryClient.invalidateQueries({ queryKey: meQuery.queryKey }),
  ]);
}

// The same request again changes nothing more, so a lost answer is asked for once more.
const retryOnce = {
  retry: (failures: number, error: RequestError) => failures < 1 && shouldRetry(failures, error),
  retryDelay: 0,
};

// Done when the list shows the change. A failure can mean that the list is old, for example because
// the person has joined in the meantime.
const reloading = (queryClient: QueryClient, householdId: string) => ({
  onSuccess: () => reloadPeople(queryClient, householdId),
  onError: () => void reloadPeople(queryClient, householdId),
});

export const addMemberMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: (member: MemberToAdd) =>
      loadAnswer(members.$post({ param: { householdId }, json: member })),
    ...retryOnce,
    ...reloading(queryClient, householdId),
  });

export const removeAccessMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: (memberId: string) =>
      sendRequest(members[":memberId"].access.$delete({ param: { householdId, memberId } })),
    ...retryOnce,
    ...reloading(queryClient, householdId),
  });

export const createInviteMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: (invite: NewInvite) =>
      loadAnswer(invites.$post({ param: { householdId }, json: invite })),
    ...retryOnce,
    ...reloading(queryClient, householdId),
    // The link is shown at once. With gcTime 0 it leaves the memory together with the page.
    onSuccess: () => void reloadPeople(queryClient, householdId),
    gcTime: 0,
  });

export const cancelInviteMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: (memberId: string) =>
      sendRequest(invites[":memberId"].$delete({ param: { householdId, memberId } })),
    ...retryOnce,
    ...reloading(queryClient, householdId),
  });

export const useAddMember = (householdId: string) =>
  useMutation(addMemberMutation(useQueryClient(), householdId));
export const useRemoveAccess = (householdId: string) =>
  useMutation(removeAccessMutation(useQueryClient(), householdId));
export const useCreateInvite = (householdId: string) =>
  useMutation(createInviteMutation(useQueryClient(), householdId));
export const useCancelInvite = (householdId: string) =>
  useMutation(cancelInviteMutation(useQueryClient(), householdId));
