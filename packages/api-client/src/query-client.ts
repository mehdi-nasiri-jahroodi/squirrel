import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { forgetPerson, isAboutPerson, isAboutSomethingElse, type Me, meQuery } from "./me";
import { type RequestError, shouldRetry } from "./request-error";

// Without "always", a request without a connection would wait silently instead of failing.
const networkMode = "always";

// The one store for everything loaded. A session can end at any time, so every answer is checked.
export function createQueryClient() {
  let personId: string | undefined;

  async function checkAccess({ code }: RequestError) {
    if (code === "not_signed_in") await forgetPerson(queryClient);
    // Someone removed the access. With the new list of homes, the app leaves this one.
    if (code === "household_not_found") {
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    }
  }

  function checkPerson(me: Me | null) {
    const isSomeoneElse = personId !== undefined && personId !== me?.id;
    personId = me?.id;
    if (!me) void forgetPerson(queryClient);
    // Another tab signed in as someone else. What is on screen loads again for the new person.
    else if (isSomeoneElse) void queryClient.resetQueries({ predicate: isAboutSomethingElse });
  }

  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      // "always" would also switch off loading again when the connection is back.
      queries: { retry: shouldRetry, networkMode, refetchOnReconnect: true },
      mutations: { networkMode },
    },
    queryCache: new QueryCache({
      onError: (error) => void checkAccess(error),
      onSuccess: (answer, query) => {
        // Safe assertion: only meQuery has this key.
        if (isAboutPerson(query)) checkPerson(answer as Me | null);
      },
    }),
    mutationCache: new MutationCache({ onError: checkAccess }),
  });
  return queryClient;
}
