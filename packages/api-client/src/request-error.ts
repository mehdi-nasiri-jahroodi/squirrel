import { apiErrorSchema, type ErrorCode } from "@squirrel/schemas";

// The API could not answer in these cases, so the codes exist only here. Cloudflare stops a
// request that needs too much computing time, such as checking a password.
type RequestErrorCode = ErrorCode | "service_busy" | "no_connection";

export class RequestError extends Error {
  override name = "RequestError";

  constructor(
    readonly code: RequestErrorCode,
    // Finds the line in the log. Missing when the API itself could not answer.
    readonly requestId?: string,
    readonly field?: string,
  ) {
    super(code);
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
    const { code, requestId, field } = parsed.data;
    return new RequestError(code, requestId, field);
  }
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

const PASSING_FAILURES: RequestErrorCode[] = ["internal_error", "service_busy", "no_connection"];

// Asking again helps only when the cause can pass. Any other answer would stay the same.
export const shouldRetry = (failures: number, { code }: RequestError) =>
  failures < 3 && PASSING_FAILURES.includes(code);
