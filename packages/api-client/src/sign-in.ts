import type { Register, SignIn } from "@squirrel/schemas";
import {
  mutationOptions,
  type QueryClient,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./api";
import { forgetPerson } from "./me";
import { loadAnswer, sendRequest } from "./request-error";

// A new person on this device never sees what was loaded for the one before, so signing in and
// out both remove everything. A finished request keeps what was sent, so with gcTime 0 the password
// leaves the memory together with the page.

export const registerMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: (person: Register) => sendRequest(api.auth.register.$post({ json: person })),
    gcTime: 0,
    onSuccess: () => queryClient.resetQueries(),
  });

export const signInMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: (person: SignIn) => sendRequest(api.auth["sign-in"].$post({ json: person })),
    gcTime: 0,
    onSuccess: () => queryClient.resetQueries(),
  });

export const signOutMutation = (queryClient: QueryClient) =>
  mutationOptions({
    mutationFn: () => sendRequest(api.auth["sign-out"].$post()),
    onSuccess: () => forgetPerson(queryClient),
  });

export const useRegister = () => useMutation(registerMutation(useQueryClient()));
export const useSignIn = () => useMutation(signInMutation(useQueryClient()));
export const useSignOut = () => useMutation(signOutMutation(useQueryClient()));

// Gives the address of Google's page. The app then leaves for it.
export const useStartGoogleSignIn = () =>
  useMutation({
    mutationFn: async () => (await loadAnswer(api.auth.google.$post())).url,
  });
