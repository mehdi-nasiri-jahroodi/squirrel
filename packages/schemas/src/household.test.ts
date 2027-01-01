import { expect, test } from "bun:test";
import { MAX_MEMBERS, newHouseholdSchema } from "./household";

const correct = {
  id: "6f0c5b1e-3a52-4f4e-9d5e-0b1c2d3e4f50",
  name: "Our home",
  displayCurrency: "EUR",
  timeZone: "Europe/Berlin",
  displayName: "Alex",
  otherMembers: [{ displayName: "Mika", type: "child" }],
};
const membersOf = (count: number) => Array(count).fill({ displayName: "Mika", type: "child" });

test.each([
  { name: "a correct household", change: {}, accepted: true },
  { name: "nobody else", change: { otherMembers: [] }, accepted: true },
  {
    name: "two members with the same name",
    change: { otherMembers: membersOf(2) },
    accepted: true,
  },
  { name: "20 members", change: { otherMembers: membersOf(MAX_MEMBERS - 1) }, accepted: true },
  { name: "21 members", change: { otherMembers: membersOf(MAX_MEMBERS) }, accepted: false },
  { name: "a name of spaces", change: { name: "  " }, accepted: false },
  { name: "a name of 41 characters", change: { name: "a".repeat(41) }, accepted: false },
  { name: "an unknown currency", change: { displayCurrency: "XXX" }, accepted: false },
  { name: "the time zone UTC", change: { timeZone: "UTC" }, accepted: true },
  { name: "an older name of a time zone", change: { timeZone: "Asia/Calcutta" }, accepted: true },
  { name: "an unknown time zone", change: { timeZone: "Europe/Nowhere" }, accepted: false },
  { name: "a short name of a time zone", change: { timeZone: "PST" }, accepted: false },
  { name: "an offset as time zone", change: { timeZone: "+01:00" }, accepted: false },
  { name: "an empty own name", change: { displayName: "" }, accepted: false },
  {
    name: "an own name of 31 characters",
    change: { displayName: "a".repeat(31) },
    accepted: false,
  },
  {
    name: "a member name of 31 characters",
    change: { otherMembers: [{ displayName: "a".repeat(31), type: "pet" }] },
    accepted: false,
  },
  {
    name: "an unknown type of member",
    change: { otherMembers: [{ displayName: "Mika", type: "robot" }] },
    accepted: false,
  },
])("$name is accepted: $accepted", ({ change, accepted }) => {
  expect(newHouseholdSchema.safeParse({ ...correct, ...change }).success).toBe(accepted);
});

test("spaces around names are removed", () => {
  const { name, displayName } = newHouseholdSchema.parse({
    ...correct,
    name: " Our home ",
    displayName: " Alex ",
  });

  expect({ name, displayName }).toEqual({ name: "Our home", displayName: "Alex" });
});
