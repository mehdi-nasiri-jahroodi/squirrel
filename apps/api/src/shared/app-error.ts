import type { ErrorCode } from "@squirrel/schemas";

// A failure we expect, such as a category that does not exist. The app shows a text for its code.
export class AppError extends Error {
  override name = "AppError";

  constructor(
    // Not internal_error: that one is for failures nobody expected.
    readonly code: Exclude<ErrorCode, "internal_error">,
    readonly field?: string,
    // Goes to the app and never to the log, because it can hold amounts and notes.
    readonly details?: object,
  ) {
    super(code);
  }
}
