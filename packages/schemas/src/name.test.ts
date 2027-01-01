import { expect, test } from "bun:test";
import { nameSchema } from "./name";

test.each([
  { kind: "a plain name", name: "Alex", accepted: true },
  { kind: "a Persian name with an invisible joiner", name: "علی\u200Cرضا", accepted: true },
  { kind: "an emoji", name: "🐿️", accepted: true },
  { kind: "a family emoji", name: "👨‍👩‍👧", accepted: true },
  { kind: "exactly the longest name", name: "a".repeat(30), accepted: true },
  { kind: "one character too many", name: "a".repeat(31), accepted: false },
  { kind: "only spaces", name: "   ", accepted: false },
  { kind: "only a zero-width space", name: "\u200B", accepted: false },
  { kind: "a control character", name: "Al\u0000ex", accepted: false },
])("$kind is accepted: $accepted", ({ name, accepted }) => {
  expect(nameSchema(30).safeParse(name).success).toBe(accepted);
});
