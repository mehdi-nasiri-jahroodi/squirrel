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
import { loadAnswer, shouldRetry } from "./request-error";

export type Me = InferResponseType<typeof api.me.$get>;

// The signed-in person and their household, which is null before setup.
export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: (): Promise<Me> => loadAnswer(api.me.$get()),
  retry: shouldRetry,
});

export const createHouseholdMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: (household: NewHousehold) => loadAnswer(api.household.$post({ json: household })),
    // Also after a failure: if the first answer was lost, the household exists already.
    onSettled: () => queryClient.invalidateQueries({ queryKey: meQuery.queryKey }),
  });

export const useMe = () => useQuery(meQuery);
export const useCreateHousehold = () => useMutation(createHouseholdMutation(useQueryClient()));
