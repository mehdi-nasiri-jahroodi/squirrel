import { expect, test } from "bun:test";
import { MAX_PASSWORD_LENGTH, MAX_USER_NAME_LENGTH, MIN_PASSWORD_LENGTH } from "@squirrel/schemas";
import { registerFormSchema, signInFormSchema } from "./form-schemas";

const correct = {
  name: "Alex",
  email: "alex@example.com",
  password: "invented-password",
  repeatedPassword: "invented-password",
};
const passwordOf = (length: number) => {
  const password = "a".repeat(length);
  return { password, repeatedPassword: password };
};
const readMessage = (result: { error?: { issues: { message: string }[] } | undefined }) =>
  result.error?.issues.at(0)?.message;

test.each([
  { name: "everything correct", change: {}, message: undefined },
  {
    name: "the longest name",
    change: { name: "a".repeat(MAX_USER_NAME_LENGTH) },
    message: undefined,
  },
  {
    name: "a longer name",
    change: { name: "a".repeat(MAX_USER_NAME_LENGTH + 1) },
    message: "too_long",
  },
  { name: "the shortest password", change: passwordOf(MIN_PASSWORD_LENGTH), message: undefined },
  {
    name: "a shorter password",
    change: passwordOf(MIN_PASSWORD_LENGTH - 1),
    message: "password_too_short",
  },
  { name: "a longer password", change: passwordOf(MAX_PASSWORD_LENGTH + 1), message: "too_long" },
  { name: "another password", change: { repeatedPassword: "other" }, message: "passwords_differ" },
])("registering with $name says $message", ({ change, message }) => {
  expect(readMessage(registerFormSchema.safeParse({ ...correct, ...change }))).toBe(message);
});

test("signing in refuses only an empty or a too long password", () => {
  const sign = (length: number) =>
    readMessage(signInFormSchema.safeParse({ ...correct, ...passwordOf(length) }));

  expect([sign(0), sign(1), sign(MAX_PASSWORD_LENGTH), sign(MAX_PASSWORD_LENGTH + 1)]).toEqual([
    "required",
    undefined,
    undefined,
    "too_long",
  ]);
});
