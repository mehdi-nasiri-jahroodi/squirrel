import { expect, test } from "bun:test";
import { newInviteSchema } from "./invite";

const NEW_ID = "6f0c5b1e-3a52-4f4e-9d5e-0b1c2d3e4f50";

test.each([
  { name: "someone in the list", input: { memberId: "member-sam" }, accepted: true },
  { name: "someone new", input: { memberId: NEW_ID, displayName: "Kim" }, accepted: true },
  { name: "nobody", input: {}, accepted: false },
  {
    name: "someone new without a random ID",
    input: { memberId: "kim", displayName: "Kim" },
    accepted: false,
  },
  {
    name: "someone new with an empty name",
    input: { memberId: NEW_ID, displayName: " " },
    accepted: false,
  },
])("inviting $name is accepted: $accepted", ({ input, accepted }) => {
  expect(newInviteSchema.safeParse(input).success).toBe(accepted);
});
