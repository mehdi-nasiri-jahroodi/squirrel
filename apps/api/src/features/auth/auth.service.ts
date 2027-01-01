import type { ErrorCode, Register, SignIn } from "@squirrel/schemas";
import { isAPIError } from "better-auth/api";
import type { Db } from "../../db/client";
import { AppError } from "../../shared/app-error";
import type { Auth } from "../../shared/auth";
import { deleteUnfinishedUsers } from "./auth.queries";

const EXPECTED_FAILURES: Record<string, Exclude<ErrorCode, "internal_error">> = {
  USER_ALREADY_EXISTS: "email_taken",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email_taken",
  // The same for an unknown address, so nobody can find out who has a login.
  INVALID_EMAIL_OR_PASSWORD: "wrong_credentials",
};

function translateFailure(cause: unknown) {
  const code = isAPIError(cause) ? cause.body?.code : undefined;
  const expected = code ? EXPECTED_FAILURES[code] : undefined;
  return expected ? new AppError(expected) : cause;
}

// Each function returns the headers with the cookies of the session.

async function createLogin(auth: Auth, { name, email, password }: Register) {
  try {
    const { headers } = await auth.api.signUpEmail({
      body: { name, email, password },
      returnHeaders: true,
    });
    return headers;
  } catch (cause) {
    throw translateFailure(cause);
  }
}

export async function register(db: Db, auth: Auth, person: Register) {
  try {
    return await createLogin(auth, person);
  } catch (cause) {
    const isTaken = cause instanceof AppError && cause.code === "email_taken";
    if (isTaken && (await deleteUnfinishedUsers(db, person.email)) > 0) {
      return createLogin(auth, person);
    }
    throw cause;
  }
}

export async function signIn(auth: Auth, { email, password }: SignIn) {
  try {
    const { headers } = await auth.api.signInEmail({
      body: { email, password },
      returnHeaders: true,
    });
    return headers;
  } catch (cause) {
    throw translateFailure(cause);
  }
}

// Google's page sends the person back to /api/auth/callback/google, and from there to the app.
export async function startGoogleSignIn(auth: Auth) {
  const { headers, response } = await auth.api.signInSocial({
    body: { provider: "google", callbackURL: "/", errorCallbackURL: "/sign-in" },
    returnHeaders: true,
  });
  if (!response.url) throw new Error("Better Auth gave no address for Google");
  return { headers, url: response.url };
}

export async function signOut(auth: Auth, requestHeaders: Headers) {
  const current = await auth.api.getSession({ headers: requestHeaders });
  // Better Auth's own sign-out hides a failure here, and a copied cookie would keep working.
  if (current) await (await auth.$context).internalAdapter.deleteSession(current.session.token);

  const { headers } = await auth.api.signOut({ headers: requestHeaders, returnHeaders: true });
  return headers;
}
