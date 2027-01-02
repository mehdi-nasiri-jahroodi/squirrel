import type { Expense, NewExpense, Period } from "@squirrel/schemas";
import {
  mutationOptions,
  type QueryClient,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./api";
import { householdQuery } from "./household";
import { loadAnswer, retryOnce } from "./request-error";

const { expenses } = api.households[":householdId"];
const oneExpense = expenses[":expenseId"];

// Never fresh for long: someone else in the home can add an expense at any time.
export const expensesQuery = (householdId: string, { start, end }: Period) =>
  queryOptions({
    queryKey: [...householdQuery(householdId).queryKey, "expenses", start, end],
    queryFn: async () => {
      const answer = await loadAnswer(
        expenses.$get({ param: { householdId }, query: { start, end } }),
      );
      return answer.expenses;
    },
  });

// After a failure too: it can mean that the list is old, or that only the answer was lost. Nothing
// waits for it, because the expense is saved already. The key of the home covers every month, and
// the home itself, which counts how often a category is used.
const reloading = (queryClient: QueryClient, householdId: string) => ({
  onSettled: () =>
    void queryClient.invalidateQueries({ queryKey: householdQuery(householdId).queryKey }),
});

export const addExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: (expense: NewExpense) =>
      loadAnswer(expenses.$post({ param: { householdId }, json: expense })),
    // With the same ID, a second request finds the saved expense.
    ...retryOnce,
    ...reloading(queryClient, householdId),
  });

export const changeExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    // With the version the person has seen.
    mutationFn: ({ id, ...change }: Expense) =>
      loadAnswer(oneExpense.$put({ param: { householdId, expenseId: id }, json: change })),
    ...retryOnce,
    ...reloading(queryClient, householdId),
  });

export const deleteExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    // Not sent twice: if only the answer was lost, the second one would say that it is deleted.
    mutationFn: ({ id, version }: Pick<Expense, "id" | "version">) =>
      loadAnswer(
        oneExpense.$delete({
          param: { householdId, expenseId: id },
          query: { version: String(version) },
        }),
      ),
    ...reloading(queryClient, householdId),
  });

// The expenses of a period, the newest day first.
export const useExpenses = (householdId: string, period: Period) =>
  useQuery(expensesQuery(householdId, period));
export const useAddExpense = (householdId: string) =>
  useMutation(addExpenseMutation(useQueryClient(), householdId));
export const useChangeExpense = (householdId: string) =>
  useMutation(changeExpenseMutation(useQueryClient(), householdId));
export const useDeleteExpense = (householdId: string) =>
  useMutation(deleteExpenseMutation(useQueryClient(), householdId));
