import { expect, test } from "bun:test";
import type { Money } from "@squirrel/schemas";
import { DEFAULT_FIRST_WARNING_DAY, getBudgetStatus } from "./budget-status";

function euros(amountMinor: number): Money {
  return { amountMinor, currency: "EUR" };
}

// June has 30 days, so on day 15 exactly half of the month has passed.
const JUNE = {
  month: "2027-06",
  startDay: 1,
  today: "2027-06-15",
  firstWarningDay: DEFAULT_FIRST_WARNING_DAY,
};
const BUDGET = euros(10000);

test.each([
  { name: "just under 15 points ahead", spent: 6499, status: "on_track" as const },
  { name: "exactly 15 points ahead", spent: 6500, status: "spending_fast" as const },
  { name: "just under the budget", spent: 9999, status: "spending_fast" as const },
  { name: "exactly the budget", spent: 10000, status: "used_up" as const },
  { name: "just over the budget", spent: 10001, status: "used_up" as const },
  { name: "more refunds than spending", spent: -500, status: "on_track" as const },
])("halfway through the month, $name is $status", ({ spent, status }) => {
  expect(getBudgetStatus({ ...JUNE, budget: BUDGET, everydayCosts: euros(spent) })).toBe(status);
});

test.each([
  { today: "2027-06-07", spent: 9000, status: "on_track" as const },
  { today: "2027-06-08", spent: 9000, status: "spending_fast" as const },
  { today: "2027-06-01", spent: 10000, status: "used_up" as const },
  { today: "2027-06-29", spent: 9500, status: "on_track" as const },
  { today: "2027-05-31", spent: 9000, status: "on_track" as const },
  { today: "2027-07-15", spent: 9000, status: "on_track" as const },
])("on $today, $spent of 10000 cents is $status", ({ today, spent, status }) => {
  expect(getBudgetStatus({ ...JUNE, today, budget: BUDGET, everydayCosts: euros(spent) })).toBe(
    status,
  );
});

test("the waiting time counts from the start of the budget month", () => {
  const february = {
    ...JUNE,
    month: "2027-02",
    startDay: 25,
    budget: BUDGET,
    everydayCosts: euros(9000),
  };

  expect(getBudgetStatus({ ...february, today: "2027-01-31" })).toBe("on_track");
  expect(getBudgetStatus({ ...february, today: "2027-02-01" })).toBe("spending_fast");
});

test.each([
  { firstWarningDay: 1, today: "2027-06-01", status: "spending_fast" as const },
  { firstWarningDay: 12, today: "2027-06-11", status: "on_track" as const },
  { firstWarningDay: 12, today: "2027-06-12", status: "spending_fast" as const },
])("with warnings from day $firstWarningDay, $today is $status", (expected) => {
  const { status, ...days } = expected;

  expect(getBudgetStatus({ ...JUNE, ...days, budget: BUDGET, everydayCosts: euros(9000) })).toBe(
    status,
  );
});

test("with a budget of 0, any spending is used up", () => {
  expect(getBudgetStatus({ ...JUNE, budget: euros(0), everydayCosts: euros(0) })).toBe("on_track");
  expect(getBudgetStatus({ ...JUNE, budget: euros(0), everydayCosts: euros(1) })).toBe("used_up");
});

test("a category without a budget has no status", () => {
  expect(getBudgetStatus({ ...JUNE, budget: null, everydayCosts: euros(5000) })).toBeNull();
});

test.each([
  { month: "2027-02", today: "2027-02-14", spent: 6499, status: "on_track" as const },
  { month: "2027-02", today: "2027-02-14", spent: 6500, status: "spending_fast" as const },
  { month: "2027-01", today: "2027-01-08", spent: 4080, status: "on_track" as const },
  { month: "2027-01", today: "2027-01-08", spent: 4081, status: "spending_fast" as const },
])("the length of $month counts: $spent of 10000 cents is $status", (expected) => {
  const { spent, status, ...days } = expected;

  expect(getBudgetStatus({ ...JUNE, ...days, budget: BUDGET, everydayCosts: euros(spent) })).toBe(
    status,
  );
});

test("a budget in another currency is refused", () => {
  const budget: Money = { amountMinor: 10000, currency: "USD" };

  expect(() => getBudgetStatus({ ...JUNE, budget, everydayCosts: euros(5000) })).toThrow();
});
