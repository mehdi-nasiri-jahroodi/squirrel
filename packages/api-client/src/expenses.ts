import { type Expense, expenseSchema, type NewExpense, type Period } from "@squirrel/schemas";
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
import {
  EditConflictError,
  isPassing,
  loadAnswer,
  type RequestError,
  UnclearSaveError,
} from "./request-error";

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
const REFUSALS_OF_CONTENT: RequestError["code"][] = [
  "invalid_input",
  "category_not_found",
  "member_not_found",
];
// For an expense that exists, these say what is true now, whatever happened to an earlier try.
const ANSWERS_ABOUT_EXPENSE: RequestError["code"][] = [
  ...REFUSALS_OF_CONTENT,
  "edit_conflict",
  "expense_deleted",
  "expense_not_found",
];

const readFailure = (error: RequestError, mayBeSaved: boolean, settling: RequestError["code"][]) =>
  isPassing(error) || (mayBeSaved && !settling.includes(error.code))
    ? new UnclearSaveError(error.code, error.requestId)
    : error;

// For all tries together. Without it, a dead connection keeps a form waiting for minutes.
const LONGEST_SAVE = 20_000;
const limitWaiting = () => ({ init: { signal: AbortSignal.timeout(LONGEST_SAVE) } });

// Once more at once, for a request that finds what the first one has saved. Not with the retry of
// TanStack Query: that would forget that the first try was unclear.
const sendTwice = <Answer>(send: (isRepeated: boolean) => Promise<Answer>, mayBeSaved: boolean) =>
  send(mayBeSaved).catch((error: RequestError) => {
    if (!isPassing(error)) throw error;
    return send(true);
  });

export type ExpenseToAdd = {
  expense: NewExpense;
  // An earlier try of exactly this ended without a clear answer.
  mayBeSaved: boolean;
};

// Each of the four below fails with an UnclearSaveError when it may have worked anyway, and with any
// other error only when it is certain that it did not.
export const addExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: ({ expense, mayBeSaved }: ExpenseToAdd) => {
      const limit = limitWaiting();
      return sendTwice(
        (isRepeated) =>
          loadAnswer(expenses.$post({ param: { householdId }, json: expense }, limit)).catch(
            (error: RequestError) => {
              throw readFailure(error, isRepeated, REFUSALS_OF_CONTENT);
            },
          ),
        mayBeSaved,
      );
    },
    ...reloading(queryClient, householdId),
  });

// The failure of a request about an expense that exists.
function readFailureOfExisting(error: RequestError, mayBeSaved: boolean) {
  const current = error.code === "edit_conflict" && expenseSchema.safeParse(error.details).data;
  if (current) return new EditConflictError(current, error.requestId);
  return readFailure(error, mayBeSaved, ANSWERS_ABOUT_EXPENSE);
}

export type ExpenseToChange = {
  // With the version the person has seen.
  expense: Expense;
  mayBeSaved: boolean;
};

export const changeExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: ({ expense: { id, ...change }, mayBeSaved }: ExpenseToChange) => {
      const limit = limitWaiting();
      const param = { householdId, expenseId: id };
      // A second request with the same values is answered as if just saved.
      return sendTwice(
        (isRepeated) =>
          loadAnswer(oneExpense.$put({ param, json: change }, limit)).catch(
            (error: RequestError) => {
              throw readFailureOfExisting(error, isRepeated);
            },
          ),
        mayBeSaved,
      );
    },
    ...reloading(queryClient, householdId),
  });

export type SeenExpense = {
  expense: Pick<Expense, "id" | "version">;
  mayBeSaved: boolean;
};

// Never repeated by itself: only a person who tries again knows that they still want it.
export const deleteExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: ({ expense: { id, version }, mayBeSaved }: SeenExpense) =>
      loadAnswer(
        oneExpense.$delete(
          { param: { householdId, expenseId: id }, query: { version: String(version) } },
          limitWaiting(),
        ),
      ).catch((error: RequestError) => {
        // The earlier try has worked and only its answer was lost. Should someone else have changed
        // it before it was deleted, the version is another one, and it cannot be restored with this.
        if (mayBeSaved && error.code === "expense_deleted") return { version: version + 1 };
        throw readFailureOfExisting(error, mayBeSaved);
      }),
    ...reloading(queryClient, householdId),
  });

export const restoreExpenseMutation = (queryClient: QueryClient, householdId: string) =>
  mutationOptions({
    mutationFn: ({ expense: { id, version }, mayBeSaved }: SeenExpense) =>
      loadAnswer(
        oneExpense.restore.$post(
          { param: { householdId, expenseId: id }, json: { version } },
          limitWaiting(),
        ),
      ).catch((error: RequestError) => {
        const failure = readFailureOfExisting(error, mayBeSaved);
        // It is not deleted any more, so it is back already.
        if (failure instanceof EditConflictError) return failure.current;
        throw failure;
      }),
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
export const useRestoreExpense = (householdId: string) =>
  useMutation(restoreExpenseMutation(useQueryClient(), householdId));

// For someone who stops waiting for a clear answer: the list shows whether the expense is there.
export function useReloadHome(householdId: string) {
  const queryClient = useQueryClient();
  return () => reloadHome(queryClient, householdId);
}
