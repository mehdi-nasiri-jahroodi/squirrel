import { afterEach, beforeEach, expect, type Mock, spyOn, test } from "bun:test";
import {
  MutationObserver,
  type MutationOptions,
  QueryClient,
  QueryObserver,
} from "@tanstack/react-query";
import { createHouseholdMutation, type Me, meQuery } from "./me";
import type { RequestError } from "./request-error";
import { registerMutation, signInMutation, signOutMutation } from "./sign-in";

const ALEX: Me = { name: "Alex", household: null };
const ROBIN: Me = { name: "Robin", household: null };
const LOGIN = { name: "Robin", email: "robin@example.com", password: "invented-password" };

let queryClient: QueryClient;
let request: Mock<typeof fetch>;
let answers: (() => Response)[];

beforeEach(() => {
  // Three more tries is the default in a browser. Outside one, as here, it is none.
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: 3 } } });
  queryClient.setQueryData(meQuery.queryKey, ALEX);
  queryClient.setQueryData(["expenses"], ["of Alex"]);
  answers = [];
  const answerNext = async () => {
    const answer = answers.shift();
    if (!answer) throw new TypeError("Failed to fetch");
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

const done = () => new Response(null, { status: 204 });
const refuse = (code: string, status: number) => () =>
  Response.json({ code, requestId: "a1b2" }, { status });

const run = <Data, Input>(options: MutationOptions<Data, RequestError, Input>, input: Input) =>
  new MutationObserver(queryClient, options).mutate(input);

test.each([
  { action: "registering", start: () => run(registerMutation(queryClient), LOGIN) },
  { action: "signing in", start: () => run(signInMutation(queryClient), LOGIN) },
  { action: "signing out", start: () => run(signOutMutation(queryClient), undefined) },
])("$action removes everything loaded for the person before", async ({ start }) => {
  answers = [done];

  await start();

  expect(queryClient.getQueryData(meQuery.queryKey)).toBeUndefined();
  expect(queryClient.getQueryData(["expenses"])).toBeUndefined();
});

test("a failed sign-in keeps what is loaded", async () => {
  answers = [refuse("wrong_credentials", 401)];

  await run(signInMutation(queryClient), LOGIN).catch(() => {});

  expect(queryClient.getQueryData(["expenses"])).toEqual(["of Alex"]);
});

test("after signing in, an open page loads the new person", async () => {
  const stop = new QueryObserver(queryClient, { ...meQuery, staleTime: Infinity }).subscribe(
    () => {},
  );
  answers = [done, () => Response.json(ROBIN)];

  await run(signInMutation(queryClient), LOGIN);

  expect(queryClient.getQueryData(meQuery.queryKey)).toEqual(ROBIN);
  stop();
});

test("setting up a home loads the person again, also when the answer was lost", async () => {
  const household = {
    name: "Our home",
    displayCurrency: "EUR" as const,
    timeZone: "Europe/Berlin",
    displayName: "Alex",
    otherMembers: [],
  };

  await run(createHouseholdMutation(queryClient), household).catch(() => {});

  expect(queryClient.getQueryState(meQuery.queryKey)?.isInvalidated).toBe(true);
});

// Watched as a screen does it, because fetchQuery never tries again by itself.
test("someone who is not signed in gets the answer without waiting for more tries", async () => {
  queryClient.clear();
  answers = [refuse("not_signed_in", 401)];

  const observer = new QueryObserver(queryClient, meQuery);
  const { promise, resolve } = Promise.withResolvers<unknown>();
  const stop = observer.subscribe((result) => {
    if (result.failureCount > 0) resolve(result);
  });

  expect(await promise).toMatchObject({ status: "error", error: { code: "not_signed_in" } });
  expect(request).toHaveBeenCalledTimes(1);
  stop();
});
