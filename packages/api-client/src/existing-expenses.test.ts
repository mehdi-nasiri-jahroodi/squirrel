import { afterEach, beforeEach, expect, type Mock, spyOn, test } from "bun:test";
import type { Expense } from "@squirrel/schemas";
import { MutationObserver, type QueryClient } from "@tanstack/react-query";
import {
  changeExpenseMutation,
  deleteExpenseMutation,
  expensesQuery,
  restoreExpenseMutation,
} from "./expenses";
import { createQueryClient } from "./query-client";
import { EditConflictError, type RequestError, UnclearSaveError } from "./request-error";

// Changing, deleting and bringing back. Adding is in expenses.test.ts.
const EXPENSE: Expense = {
  id: "0b0f6c9e-6a57-4c7e-9a50-0d6f0f6f3c11",
  date: "2027-01-15",
  amountMinor: 500,
  currency: "EUR",
  categoryId: "car",
  description: null,
  paidBy: "alex",
  forWhom: null,
  version: 3,
};
const BY_SOMEONE_ELSE = { ...EXPENSE, amountMinor: 700, version: 5 };
const JANUARY = expensesQuery("home", { start: "2027-01-01", end: "2027-01-31" }).queryKey;

type Answer = () => Response | Promise<Response>;
let queryClient: QueryClient;
let request: Mock<typeof fetch>;
let answers: Answer[];

beforeEach(() => {
  queryClient = createQueryClient();
  answers = [];
  const answerNext = async () => {
    const answer = answers.shift();
    if (!answer) throw new Error("More requests than expected");
    return answer();
  };
  request = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(answerNext, { preconnect: fetch.preconnect }),
  );
});
afterEach(() => {
  request.mockRestore();
  queryClient.clear();
});

const lose: Answer = () => Promise.reject(new TypeError("Failed to fetch"));
const answer =
  (content: object): Answer =>
  () =>
    Response.json(content);
const refuse =
  (code: string, status: number, details?: object): Answer =>
  () =>
    Response.json({ code, requestId: "a1b2", details }, { status });
const conflict = refuse("edit_conflict", 409, BY_SOMEONE_ELSE);

type Action = "change" | "delete" | "restore";

function run(action: Action, mayBeSaved = false): Promise<unknown> {
  const sent = { expense: EXPENSE, mayBeSaved };
  if (action === "change") {
    const change = changeExpenseMutation(queryClient, "home");
    return new MutationObserver(queryClient, change).mutate(sent);
  }
  if (action === "delete") {
    const remove = deleteExpenseMutation(queryClient, "home");
    return new MutationObserver(queryClient, remove).mutate(sent);
  }
  const restore = restoreExpenseMutation(queryClient, "home");
  return new MutationObserver(queryClient, restore).mutate(sent);
}
const fail = (action: Action, mayBeSaved?: boolean) =>
  run(action, mayBeSaved).then(
    () => undefined,
    (error: RequestError) => ({ code: error.code, isUnclear: error instanceof UnclearSaveError }),
  );

test("a change names the seen version, and is sent once more when its answer is lost", async () => {
  answers = [lose, answer({ ...EXPENSE, version: 4 })];
  expect(await run("change")).toEqual({ ...EXPENSE, version: 4 });
  const { id: _id, ...content } = EXPENSE;
  const sent = request.mock.calls.map(([address, options]) => ({
    path: new URL(`${address}`, "http://localhost").pathname,
    method: options?.method,
    content: JSON.parse(`${options?.body}`),
  }));
  const path = `/api/households/home/expenses/${EXPENSE.id}`;
  expect(sent).toEqual([
    { path, method: "PUT", content },
    { path, method: "PUT", content },
  ]);
});

test.each(["delete", "restore"] as const)(
  "after a lost answer, it is unclear whether %s worked, and nothing is sent again by itself",
  async (action) => {
    answers = [lose];
    expect(await fail(action)).toEqual({ code: "no_connection", isUnclear: true });
    expect(request).toHaveBeenCalledTimes(1);
  },
);

test.each(["change", "delete"] as const)(
  "%s fails with what someone else has saved",
  async (action) => {
    answers = [conflict, conflict];
    for (const mayBeSaved of [false, true]) {
      const failure = await run(action, mayBeSaved).catch((error: unknown) => error);
      if (!(failure instanceof EditConflictError)) throw new Error("It should be a conflict");
      expect(failure.current).toEqual(BY_SOMEONE_ELSE);
    }
  },
);

test.each([
  { action: "change", code: "expense_deleted", status: 410, isSettled: true },
  { action: "change", code: "expense_not_found", status: 404, isSettled: true },
  { action: "change", code: "invalid_input", status: 400, isSettled: true },
  { action: "change", code: "too_many_requests", status: 429, isSettled: false },
  { action: "change", code: "not_signed_in", status: 401, isSettled: false },
  { action: "delete", code: "expense_not_found", status: 404, isSettled: true },
  { action: "delete", code: "too_many_requests", status: 429, isSettled: false },
  { action: "restore", code: "expense_deleted", status: 410, isSettled: true },
  { action: "restore", code: "household_not_found", status: 404, isSettled: false },
] as const)(
  "$code is clear for a first $action, and after a lost answer it is settled: $isSettled",
  async ({ action, code, status, isSettled }) => {
    answers = [refuse(code, status), refuse(code, status)];
    expect(await fail(action)).toEqual({ code, isUnclear: false });
    expect(await fail(action, true)).toEqual({ code, isUnclear: !isSettled });
  },
);

test("a deleted expense means success only when an earlier try can have deleted it", async () => {
  answers = [refuse("expense_deleted", 410), refuse("expense_deleted", 410)];
  expect(await fail("delete")).toEqual({ code: "expense_deleted", isUnclear: false });
  expect(await run("delete", true)).toEqual({ version: EXPENSE.version + 1 });
});

test("an expense that is not deleted any more is back, with its current values", async () => {
  answers = [conflict];
  expect(await run("restore")).toEqual(BY_SOMEONE_ELSE);
});

test("a conflict without readable values stays a plain refusal", async () => {
  answers = [refuse("edit_conflict", 409, { version: 5 })];
  const failure = await run("change").catch((error: unknown) => error);
  expect(failure).not.toBeInstanceOf(EditConflictError);
  expect(failure).toMatchObject({ code: "edit_conflict" });
});

test.each(["change", "delete", "restore"] as const)(
  "after %s, the list of the month loads again, also when the answer is lost",
  async (action) => {
    for (const next of [answer({ ...EXPENSE, version: 4 }), lose]) {
      queryClient.setQueryData(JANUARY, []);
      answers = [next, lose];
      await fail(action);
      expect(queryClient.getQueryState(JANUARY)?.isInvalidated).toBe(true);
    }
  },
);
