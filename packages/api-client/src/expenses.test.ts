import { afterEach, beforeEach, expect, type Mock, spyOn, test } from "bun:test";
import type { NewExpense } from "@squirrel/schemas";
import { MutationObserver, type QueryClient } from "@tanstack/react-query";
import { addExpenseMutation, expensesQuery } from "./expenses";
import { createQueryClient } from "./query-client";
import { type RequestError, UnclearSaveError } from "./request-error";

const EXPENSE: NewExpense = {
  id: "0b0f6c9e-6a57-4c7e-9a50-0d6f0f6f3c11",
  date: "2027-01-15",
  amountMinor: 500,
  currency: "EUR",
  categoryId: "car",
  description: null,
  paidBy: "alex",
  forWhom: null,
};
const JANUARY = expensesQuery("home", { start: "2027-01-01", end: "2027-01-31" }).queryKey;

type Answer = (signal?: AbortSignal | null) => Response | Promise<Response>;
let queryClient: QueryClient;
let request: Mock<typeof fetch>;
let answers: Answer[];

beforeEach(() => {
  queryClient = createQueryClient();
  answers = [];
  const answerNext = async (_address: unknown, options?: RequestInit) => {
    const answer = answers.shift();
    if (!answer) throw new TypeError("Failed to fetch");
    return answer(options?.signal);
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
const save: Answer = () => Response.json({ ...EXPENSE, version: 1 }, { status: 201 });
const refuse =
  (code: string, status: number): Answer =>
  () =>
    Response.json({ code, requestId: "a1b2" }, { status });

const add = (mayBeSaved = false) =>
  new MutationObserver(queryClient, addExpenseMutation(queryClient, "home")).mutate({
    expense: EXPENSE,
    mayBeSaved,
  });
const failToAdd = (mayBeSaved?: boolean) =>
  add(mayBeSaved).then(
    () => undefined,
    (error: RequestError) => ({ code: error.code, isUnclear: error instanceof UnclearSaveError }),
  );

test("when the first answer is lost, the same expense is sent once more", async () => {
  answers = [lose, save];
  expect(await add()).toMatchObject({ amountMinor: 500, version: 1 });
  expect(request).toHaveBeenCalledTimes(2);
  const [first, second] = request.mock.calls.map(([, options]) => options?.body);
  expect(first).toBe(JSON.stringify(EXPENSE));
  expect(second).toBe(first);
});

test.each([
  { failure: "no connection", answer: lose, code: "no_connection" },
  {
    failure: "a mistake of the API",
    answer: refuse("internal_error", 500),
    code: "internal_error",
  },
  {
    failure: "a stop by Cloudflare",
    answer: () => new Response("<html>", { status: 503 }),
    code: "service_busy",
  },
  {
    failure: "the sign-in page of a public Wi-Fi",
    answer: () => new Response("<html>"),
    code: "no_connection",
  },
])("after $failure, it is unclear whether the expense is saved", async ({ answer, code }) => {
  answers = [answer, answer];
  expect(await failToAdd()).toEqual({ code, isUnclear: true });
  expect(request).toHaveBeenCalledTimes(2);
});

const REFUSALS = [
  { code: "invalid_input", status: 400, isSettled: true },
  { code: "category_not_found", status: 404, isSettled: true },
  { code: "member_not_found", status: 404, isSettled: true },
  { code: "too_many_requests", status: 429, isSettled: false },
  { code: "not_signed_in", status: 401, isSettled: false },
  { code: "household_not_found", status: 404, isSettled: false },
] as const;

test.each(REFUSALS)("$code on the first try means that nothing is saved", async (refusal) => {
  answers = [refuse(refusal.code, refusal.status)];
  expect(await failToAdd()).toEqual({ code: refusal.code, isUnclear: false });
  expect(request).toHaveBeenCalledTimes(1);
});

test.each(REFUSALS)(
  "$code after a lost answer settles it: $isSettled",
  async ({ code, status, isSettled }) => {
    // Lost a moment ago, by the try the app repeats itself.
    answers = [lose, refuse(code, status)];
    expect(await failToAdd()).toEqual({ code, isUnclear: !isSettled });
    // Lost earlier, before the person tried again.
    answers = [refuse(code, status)];
    expect(await failToAdd(true)).toEqual({ code, isUnclear: !isSettled });
  },
);

test("without any answer, waiting ends after a while, and it is unclear", async () => {
  const limit = new AbortController();
  const timeout = spyOn(AbortSignal, "timeout").mockReturnValue(limit.signal);
  const wait: Answer = (signal) =>
    new Promise((_resolve, reject) => {
      if (signal?.aborted) reject(signal.reason);
      signal?.addEventListener("abort", () => reject(signal.reason));
    });
  answers = [wait, wait];
  const failure = failToAdd();
  await Bun.sleep(5);
  limit.abort();
  expect(await failure).toEqual({ code: "no_connection", isUnclear: true });
  expect(timeout).toHaveBeenCalledWith(20_000);
  timeout.mockRestore();
});

test.each([
  { result: "saving", first: save },
  { result: "a refusal", first: refuse("invalid_input", 400) },
  { result: "a lost answer", first: lose },
])("after $result, the list of the month loads again", async ({ first }) => {
  queryClient.setQueryData(JANUARY, []);
  answers = [first];
  await failToAdd();
  expect(queryClient.getQueryState(JANUARY)?.isInvalidated).toBe(true);
});
