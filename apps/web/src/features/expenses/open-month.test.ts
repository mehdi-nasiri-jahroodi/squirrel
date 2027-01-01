import { expect, test } from "bun:test";
import { canOpenMonth } from "./open-month";

test.each([
  { month: "2027-01", startDay: 1, canOpen: true },
  { month: "2000-01", startDay: 1, canOpen: true },
  { month: "1999-12", startDay: 1, canOpen: false },
  { month: "2000-01", startDay: 25, canOpen: false },
  { month: "2099-12", startDay: 1, canOpen: true },
  { month: "2099-12", startDay: 10, canOpen: false },
  { month: "2100-01", startDay: 1, canOpen: false },
])("$month with start day $startDay can be opened: $canOpen", ({ month, startDay, canOpen }) => {
  expect(canOpenMonth(month, startDay)).toBe(canOpen);
});
