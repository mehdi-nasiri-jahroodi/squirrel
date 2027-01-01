import { afterEach, beforeEach, expect, type Mock, spyOn, test } from "bun:test";
import {
  MutationObserver,
  type MutationOptions,
  type QueryClient,
  QueryObserver,
} from "@tanstack/react-query";
import { createHouseholdMutation, householdQuery } from "./household";
import { type Me, meQuery } from "./me";
import { createQueryClient } from "./query-client";
import { type RequestError, sendRequest } from "./request-error";
import { registerMutation, signInMutation, signOutMutation } from "./sign-in";

const ALEX: Me = { id: "alex", name: "Alex", households: [] };
const ROBIN: Me = { id: "robin", name: "Robin", households: [] };
const LOGIN = { name: "Robin", email: "robin@example.com", password: "invented-password" };

let queryClient: QueryClient;
let request: Mock<typeof fetch>;
let answers: (() => Response | Promise<Response>)[];

beforeEach(() => {
  queryClient = createQueryClient();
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

  expect(queryClient.getQueryData(meQuery.queryKey) ?? null).toBeNull();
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

const NEW_HOME = {
  id: "home",
  name: "Our home",
  displayCurrency: "EUR" as const,
  timeZone: "Europe/Berlin",
  displayName: "Alex",
  otherMembers: [],
};
const HOME = { ...NEW_HOME, members: [{ id: "member" }], categories: [] };
const KNOWN_HOME = { id: "home", name: "Our home", role: "owner" as const, memberCount: 1 };
const createHome = () => run(createHouseholdMutation(queryClient), NEW_HOME);

test("a new home is known at once, without another request", async () => {
  answers = [() => Response.json(HOME, { status: 201 })];

  await createHome();

  expect(queryClient.getQueryData(meQuery.queryKey)).toMatchObject({ households: [KNOWN_HOME] });
  expect(queryClient.getQueryData(householdQuery("home").queryKey)).toMatchObject({ id: "home" });
  expect(request).toHaveBeenCalledTimes(1);
});

test("when the answer is lost, the home is found by sending the same ID again", async () => {
  answers = [() => Response.error(), () => Response.json(HOME, { status: 201 })];

  await createHome();

  expect(queryClient.getQueryData(meQuery.queryKey)).toMatchObject({ households: [KNOWN_HOME] });
});

test("when a home is saved, a late answer from before does not hide it", async () => {
  const late = Promise.withResolvers<Response>();
  answers = [() => late.promise, () => Response.json(HOME, { status: 201 })];
  const before = queryClient.query({ ...meQuery, staleTime: 0 }).catch(() => {});

  const saving = createHome();
  // Long enough for the save, which must not wait for the late answer.
  await Bun.sleep(20);
  late.resolve(Response.json(ALEX));
  await Promise.all([before, saving]);

  expect(queryClient.getQueryData(meQuery.queryKey)).toMatchObject({ households: [KNOWN_HOME] });
});

test("without a connection, creating a home fails after trying once more", async () => {
  const failure = await createHome().catch((cause: RequestError) => cause);

  expect(failure).toMatchObject({ code: "no_connection" });
  expect(request).toHaveBeenCalledTimes(2);
});

test("a refused home is not sent again", async () => {
  answers = [refuse("too_many_households", 409)];

  const failure = await createHome().catch((cause: RequestError) => cause);

  expect(failure).toMatchObject({ code: "too_many_households" });
  expect(request).toHaveBeenCalledTimes(1);
});

test("someone who is not signed in is asked only once, and that is no failure", async () => {
  queryClient.clear();
  answers = [refuse("not_signed_in", 401)];

  expect(await queryClient.query(meQuery)).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
});

test("a question about the person that fails is not taken for a sign-out", async () => {
  answers = [refuse("internal_error", 500)];

  await queryClient.query({ ...meQuery, staleTime: 0, retry: false }).catch(() => {});

  expect(queryClient.getQueryData(meQuery.queryKey)).toEqual(ALEX);
  expect(queryClient.getQueryData(["expenses"])).toEqual(["of Alex"]);
});

const askForSomething = () => sendRequest(fetch("/api/something"));

test.each([
  {
    answerTo: "loading something",
    start: () => queryClient.query({ queryKey: ["something"], queryFn: askForSomething }),
  },
  {
    answerTo: "saving something",
    start: () => run({ mutationFn: askForSomething }, undefined),
  },
  {
    answerTo: "asking who is signed in",
    start: () => queryClient.query({ ...meQuery, staleTime: 0 }),
  },
])("when $answerTo shows that the session ended, everything is removed", async ({ start }) => {
  answers = [refuse("not_signed_in", 401)];

  await start().catch(() => {});
  await Bun.sleep(0);

  expect(queryClient.getQueryData(meQuery.queryKey)).toBeNull();
  expect(queryClient.getQueryCache().getAll()).toHaveLength(1);
  expect(request).toHaveBeenCalledTimes(1);
});

test("when a home can no longer be reached, the list of homes is loaded again", async () => {
  const stop = new QueryObserver(queryClient, { ...meQuery, staleTime: Infinity }).subscribe(
    () => {},
  );
  queryClient.setQueryData(meQuery.queryKey, { ...ALEX, households: [KNOWN_HOME] });
  answers = [refuse("household_not_found", 404), () => Response.json(ALEX)];

  await queryClient.query(householdQuery("home")).catch(() => {});
  await Bun.sleep(5);

  expect(queryClient.getQueryData(meQuery.queryKey)).toEqual(ALEX);
  stop();
});

test("an answer that arrives after signing out does not bring the person back", async () => {
  const late = Promise.withResolvers<Me>();
  const loading = queryClient
    .query({ ...meQuery, queryFn: () => late.promise, staleTime: 0 })
    .catch(() => {});
  answers = [done];

  await run(signOutMutation(queryClient), undefined);
  late.resolve(ALEX);
  await loading;
  await Bun.sleep(0);

  expect(queryClient.getQueryData(meQuery.queryKey)).toBeNull();
});

test("loading tries again after a failure that can pass, and not after any other", async () => {
  const load = { queryKey: ["something"], queryFn: askForSomething, retryDelay: 0 };
  answers = [refuse("internal_error", 500), done];
  await queryClient.query(load);
  expect(request).toHaveBeenCalledTimes(2);

  answers = [refuse("not_found", 404), done];
  await queryClient.query({ ...load, queryKey: ["other"] }).catch(() => {});
  expect(request).toHaveBeenCalledTimes(3);
});

test("when another tab signed in someone else, nothing of the person before stays", async () => {
  answers = [() => Response.json(ALEX), () => Response.json(ALEX), () => Response.json(ROBIN)];
  const askAgain = () => queryClient.query({ ...meQuery, staleTime: 0 });

  await askAgain();
  await askAgain();
  expect(queryClient.getQueryData(["expenses"])).toEqual(["of Alex"]);

  await askAgain();
  expect(queryClient.getQueryData(["expenses"])).toBeUndefined();
  expect(queryClient.getQueryData(meQuery.queryKey)).toEqual(ROBIN);
});

test.each([
  { action: "registering", options: () => registerMutation(queryClient) },
  { action: "signing in", options: () => signInMutation(queryClient) },
])("after $action, the password does not stay in memory", async ({ options }) => {
  answers = [done];
  const page = new MutationObserver(queryClient, options());
  const leavePage = page.subscribe(() => {});

  await page.mutate(LOGIN);
  leavePage();
  await Bun.sleep(5);

  expect(queryClient.getMutationCache().getAll()).toEqual([]);
});
