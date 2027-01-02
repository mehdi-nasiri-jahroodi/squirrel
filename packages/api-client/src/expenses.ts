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
import { isPassing, loadAnswer, type RequestError, UnclearSaveError } from "./request-error";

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
const reloadHome = (queryClient: QueryClient, householdId: string) =>
  void queryClient.invalidateQueries({ queryKey: householdQuery(householdId).queryKey });

const reloading = (queryClient: QueryClient, householdId: string) => ({
  onSettled: () => reloadHome(queryClient, householdId),
});

// The API looks for the ID before it checks the content. So with one of these answers, an earlier
// try was not saved either. Any other refusal comes before that and says nothing about it.
const REFUSALS_OF_CONTENT = ["invalid_input", "category_not_found", "member_not_found"];

const readFailure = (error: RequestError, mayBeSaved: boolean) =>
  isPassing(error) || (mayBeSaved && !REFUSALS_OF_CONTENT.includes(error.code))
    ? new UnclearSaveError(error.code, error.requestId)
    : error;

// For both tries together. Without it, a dead connection keeps a form waiting for minutes.
const LONGEST_SAVE = 20_000;

export type ExpenseToAdd = {
  expense: NewExpense;
  // An earlier try of exactly this expense ended without a clear answer.
  mayBeSaved: boolean;
};

// Fails with an UnclearSaveError when the expense may be saved anyway, and with any other error only
// when it is certain that it is not.
export const addExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: async ({ expense, mayBeSaved }: ExpenseToAdd) => {
      const init = { signal: AbortSignal.timeout(LONGEST_SAVE) };
      const send = (isRepeated: boolean) =>
        loadAnswer(expenses.$post({ param: { householdId }, json: expense }, { init })).catch(
          (error: RequestError) => {
            throw readFailure(error, isRepeated);
          },
        );

      // Once more at once, because with the same ID it finds the saved expense. Not with the retry of
      // TanStack Query: that would forget that the first try was unclear.
      return send(mayBeSaved).catch((error: RequestError) => {
        if (!isPassing(error)) throw error;
        return send(true);
      });
    },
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
export const useDeleteExpense = (householdId: string) =>
  useMutation(deleteExpenseMutation(useQueryClient(), householdId));

// For someone who stops waiting for a clear answer: the list shows whether the expense is there.
export function useReloadHome(householdId: string) {
  const queryClient = useQueryClient();
  return () => reloadHome(queryClient, householdId);
}
