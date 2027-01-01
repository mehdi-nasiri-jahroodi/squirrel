import { isAPIError } from "better-auth/api";
import type { Db } from "../../db/client";
import type { Auth } from "../../shared/auth";
import { deleteUnfinishedUsers } from "./auth.queries";

// The person changed their mind, or the address was opened without signing in first.
const EXPECTED_ERRORS = [
  "access_denied",
  "account_not_linked",
  "invalid_callback_request",
  "no_code",
  "state_invalid",
  "state_mismatch",
  "state_not_found",
];

// Anything else is logged as "other", because a caller can write any text into the address.
const NAMED_FAILURES = [
  "internal_server_error",
  "invalid_code",
  "unable_to_create_session",
  "unable_to_create_user",
  "unable_to_get_user_info",
  "unable_to_link_account",
];

// `failure` is the cause for the log. The person only sees the sign-in page again.
type CallbackResult = { answer: Response; failure?: string };

const sendToSignIn = (error: string) =>
  new Response(null, { status: 302, headers: { Location: `/sign-in?error=${error}` } });

async function askBetterAuth(auth: Auth, request: Request): Promise<CallbackResult> {
  try {
    const answer = await auth.handler(request);
    return answer.status === 302
      ? { answer }
      : { answer: sendToSignIn("invalid_callback_request") };
  } catch (cause) {
    if (isAPIError(cause) && cause.statusCode < 500) {
      return { answer: sendToSignIn("invalid_callback_request") };
    }
    const name = cause instanceof Error ? cause.name : "unknown";
    return { answer: sendToSignIn("internal_server_error"), failure: `GoogleSignIn ${name}` };
  }
}

const readError = (answer: Response) =>
  new URL(answer.headers.get("Location") ?? "/", "http://app").searchParams.get("error");

export async function finishGoogleSignIn(
  db: Db,
  auth: Auth,
  request: Request,
): Promise<CallbackResult> {
  const result = await askBetterAuth(auth, request);
  const error = readError(result.answer);
  if (!error || result.failure) return result;

  if (error === "account_not_linked" && (await deleteUnfinishedUsers(db)) > 0) {
    return { answer: sendToSignIn("try_again") };
  }
  if (EXPECTED_ERRORS.includes(error)) return result;
  return { ...result, failure: `GoogleSignIn ${NAMED_FAILURES.includes(error) ? error : "other"}` };
}
