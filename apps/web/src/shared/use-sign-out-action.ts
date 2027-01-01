import { useSignOut } from "@squirrel/api-client";
import { useFailureToast } from "./use-failure-toast";

// Signs out once, however often it is tapped, and says what failed.
export function useSignOutAction() {
  const { mutate, isPending } = useSignOut();
  const sayWhatFailed = useFailureToast();
  return {
    isPending,
    signOut: () => {
      if (!isPending) mutate(undefined, { onError: sayWhatFailed });
    },
  };
}
