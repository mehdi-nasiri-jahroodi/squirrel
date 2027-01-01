import type { ErrorCode } from "@squirrel/schemas";

// A failure we expect, such as a category that does not exist. The app shows a text for its code.
export class AppError extends Error {
  override name = "AppError";

  // Not internal_error: that one is for failures nobody expected, and the log treats them differently.
  constructor(readonly code: Exclude<ErrorCode, "internal_error">) {
    super(code);
  }
}
