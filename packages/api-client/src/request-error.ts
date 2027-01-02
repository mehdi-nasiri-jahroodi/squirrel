import { apiErrorSchema, type ErrorCode, type Expense } from "@squirrel/schemas";

// Without a connection the API cannot answer, so this code exists only here.
type RequestErrorCode = ErrorCode | "no_connection";

export class RequestError extends Error {
  override name = "RequestError";

  constructor(
    readonly code: RequestErrorCode,
    // Finds the line in the log. Missing when the API itself could not answer.
    readonly requestId?: string,
    readonly field?: string,
    // Not checked yet. Whoever needs it reads it with the schema that belongs to the code.
    readonly details?: unknown,
  ) {
    super(code);
  }
}

// Saving failed, and nobody knows whether it was saved anyway.
export class UnclearSaveError extends RequestError {
  override name = "UnclearSaveError";
}

// Someone else was faster, and nothing was saved.
export class EditConflictError extends RequestError {
  override name = "EditConflictError";

  constructor(
    // What is saved now.
    readonly current: Expense,
    requestId?: string,
  ) {
    super("edit_conflict", requestId);
  }
}

// Every query and mutation fails with this error, so a screen can read its code.
declare module "@tanstack/react-query" {
  interface Register {
    defaultError: RequestError;
  }
}

// The part of a response that is used here. The typed client and fetch both have it.
type Answer<Content> = { ok: boolean; status: number; json: () => Promise<Content> };

// A tab that stayed open can be older than the API and not know a new code.
const anyApiErrorSchema = apiErrorSchema.extend({
  code: apiErrorSchema.shape.code.catch("internal_error"),
});

async function readError(response: Answer<unknown>) {
  const parsed = anyApiErrorSchema.safeParse(await response.json().catch(() => null));
  if (parsed.success) {
    const { code, requestId, field, details } = parsed.data;
    return new RequestError(code, requestId, field, details);
  }
  // Cloudflare answers this itself when it stops a request that needs too much computing time.
  return new RequestError(response.status === 503 ? "service_busy" : "internal_error");
}

// Every request goes through one of these two, so a failure always has the same shape.
export async function sendRequest<Content>(request: Promise<Answer<Content>>) {
  const response = await request.catch(() => {
    throw new RequestError("no_connection");
  });
  if (!response.ok) throw await readError(response);
  return response;
}

export async function loadAnswer<Content>(request: Promise<Answer<Content>>) {
  const response = await sendRequest(request);
  // The sign-in page of a public Wi-Fi answers every address with its own page.
  return response.json().catch(() => {
    throw new RequestError("no_connection");
  });
}

// None of these says what happened to a change: the answer got lost, or the API stopped on its way.
const PASSING_FAILURES: RequestErrorCode[] = ["internal_error", "service_busy", "no_connection"];

export const isPassing = ({ code }: RequestError) => PASSING_FAILURES.includes(code);

// Asking again helps only when the cause can pass. Any other answer would stay the same.
export const shouldRetry = (failures: number, error: RequestError) =>
  failures < 3 && isPassing(error);

// For a change that can be sent twice without harm, in case only the answer was lost. Only once and
// at once, so a person without a connection does not wait for the message.
export const retryOnce = {
  retry: (failures: number, error: RequestError) => failures < 1 && shouldRetry(failures, error),
  retryDelay: 0,
};
