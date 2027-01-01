import type { NewHousehold } from "@squirrel/schemas";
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
import { type Me, meQuery } from "./me";
import { loadAnswer, shouldRetry } from "./request-error";

const oneHousehold = api.households[":householdId"];

export type Household = InferResponseType<typeof oneHousehold.$get>;

// Everything loaded for a household has its ID in the key, so one never shows data of another.
export const householdQuery = (householdId: string) =>
  queryOptions({
    queryKey: ["households", householdId],
    queryFn: () => loadAnswer(oneHousehold.$get({ param: { householdId } })),
    staleTime: 60 * 1000,
  });

const addHome = (me: Me, { id, name, members }: Household): Me => ({
  ...me,
  households: [
    ...me.households.filter((home) => home.id !== id),
    { id, name, role: "owner", memberCount: members.length },
  ],
});

export const createHouseholdMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: (household: NewHousehold) => loadAnswer(api.households.$post({ json: household })),
    // If only the answer was lost, asking again with the same ID finds the saved home. Only once
    // and at once, so a person without a connection does not wait for the message.
    retry: (failures, error) => failures < 1 && shouldRetry(failures, error),
    retryDelay: 0,
    onSuccess: async (household) => {
      // An answer that is still on its way may not know the home yet.
      await queryClient.cancelQueries({ queryKey: meQuery.queryKey });
      queryClient.setQueryData(householdQuery(household.id).queryKey, household);
      queryClient.setQueryData(meQuery.queryKey, (me) => me && addHome(me, household));
    },
  });

export const useHousehold = (householdId: string) => useQuery(householdQuery(householdId));
export const useCreateHousehold = () => useMutation(createHouseholdMutation(useQueryClient()));
