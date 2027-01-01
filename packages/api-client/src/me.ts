import type { NewHousehold } from "@squirrel/schemas";
import {
  hashKey,
  mutationOptions,
  type Query,
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { InferResponseType } from "hono/client";
import { api } from "./api";
import { loadAnswer, RequestError } from "./request-error";

export type Me = InferResponseType<typeof api.me.$get>;

// Here, "not signed in" is an answer and not a failure. So asking again in the background never
// takes the sign-in page away from someone who is typing.
async function loadMe(): Promise<Me | null> {
  try {
    return await loadAnswer(api.me.$get());
  } catch (cause) {
    if (cause instanceof RequestError && cause.code === "not_signed_in") return null;
    throw cause;
  }
}

// The signed-in person and their household, which is null before setup. Null when nobody is
// signed in.
export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: loadMe,
  // Every page asks for it. Without this, each change of page would be a request.
  staleTime: 60 * 1000,
  // Another tab can have changed who is signed in.
  refetchOnWindowFocus: "always",
});

export const isAboutPerson = ({ queryHash }: Pick<Query, "queryHash">) =>
  queryHash === hashKey(meQuery.queryKey);
export const isAboutSomethingElse = (query: Query) => !isAboutPerson(query);

// Nobody is signed in any more, so nothing of the person before may stay.
export async function forgetPerson(queryClient: QueryClient) {
  // An answer that is still on its way would bring the person back.
  await queryClient.cancelQueries();
  queryClient.setQueryData(meQuery.queryKey, null);
  queryClient.removeQueries({ predicate: isAboutSomethingElse });
}

export const createHouseholdMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: (household: NewHousehold) => loadAnswer(api.household.$post({ json: household })),
    // Both stop a request that is still on its way, because its answer may not know the home yet.
    onSuccess: async (household) => {
      await queryClient.cancelQueries({ queryKey: meQuery.queryKey });
      queryClient.setQueryData(meQuery.queryKey, (me) => me && { ...me, household });
    },
    // If only the answer was lost, the household exists already. Asked once, so a person without a
    // connection does not wait for the message.
    onError: async () => {
      await queryClient.cancelQueries({ queryKey: meQuery.queryKey });
      await queryClient.query({ ...meQuery, staleTime: 0, retry: false }).catch(() => {});
    },
  });

export const useMe = () => useQuery(meQuery);
export const useCreateHousehold = () => useMutation(createHouseholdMutation(useQueryClient()));
