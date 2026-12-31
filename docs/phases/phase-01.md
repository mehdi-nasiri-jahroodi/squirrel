# Phase 1: Money logic

**Status:** complete.

## Progress

Last updated: 2026-12-31. Numbers refer to "What this phase delivers".

- **Done:** amounts (1), budget months (2) with the time zone function, month summary (3), budget status (4), savings target (5) and report (6).
- **Compared with the sheet:** one real month, total spent and three categories, all exactly equal. The tab holds no income, so "left" was not compared.
- **Next step:** Phase 2.

**Goal:** every money calculation is correct and tested before any screen or table uses it.

**Read first:** `AGENTS.md`, and in `docs/plan.md` the sections "Data model" and "Brand and budget alerts".

**Needs:** Phase 0 complete.

## What this phase delivers

1. **Amounts.** Reading what a person types, such as 12, 12.5 or 12,50, and showing it in the right currency format.
2. **Budget months.** Deciding which month a date belongs to, for any month start day.
3. **Month summary.** Income, fixed costs, everyday costs, total spent, left and totals per category.
4. **Budget status.** On track, spending too fast, or used up.
5. **Savings target.** Which target applies to a month, how much is safe to spend before savings are used, and how much of them was used.
6. **Report.** For a chosen period: category by month, totals, averages, shares, highest and lowest month.

## Not in this phase

Tables, API, screens, translations, currency conversion, and editing fixed costs with versions.

## Rules to get right

**Amounts**

- An amount is typed as digits with at most one "." or ",", which always starts the decimals. Everything else is refused, also a minus and thousands separators. So "1,250" is refused and never read as 1250 or 1.25.
- More decimals than the currency has are refused, never rounded. The currency decides: two for EUR, none for JPY.
- Thousands separators exist only on the screen. Stored is the whole number of minor units.
- Large single numbers hide ".00", as in €3,000. Lists keep it, so amounts line up.
- Results use the names in `GLOSSARY.md`. A plain number in minor units always ends in `Minor`.
- A total never mixes currencies. Conversion comes in Phase 12.

**Budget months**

- A start day from 1 to 15 names the period after the month it starts in; a later one names it after the next month.
- If a month is too short for the start day, its last day is used.
- Every date belongs to exactly one budget month.
- Calculations receive today's date and never read the clock. One function gives the calendar date of a moment in a time zone; only it handles time zones.

| Start day | Date | Budget month | Period |
| --- | --- | --- | --- |
| 1 | 31 Jan 2027 | January | 1 Jan to 31 Jan |
| 10 | 9 Feb 2027 | January | 10 Jan to 9 Feb |
| 25 | 25 Jan 2027 | February | 25 Jan to 24 Feb |
| 31 | 28 Feb 2027 | March | 28 Feb to 30 Mar |

**Budgets**

- Only everyday costs count. Refunds lower the spent amount.
- Used up (red): the whole budget or more is spent.
- Warning (amber): some budget is left, and spending is at least 15 percentage points ahead of the days passed.
- On track (normal color): everything else, even at 95% near the end of the month.
- A category without a budget has no status.
- Today counts as a day passed: on 10 January, 10 of 31 days are 32%.
- The pace rule applies only while the month is running, and only from the first warning day of the budget month. The default is day 8; from Phase 11 the household can choose day 1, 8, 15 or 22. Red has no waiting time.
- With a budget of 0, any spending is used up; with no spending it is on track.

**Savings target**

- A target set for a single month wins over the usual one, for that month only.
- Safe to spend is income minus the month's fixed costs, minus the target, minus everyday costs. Fixed costs still due count too.
- The target never changes income, total spent or left.
- With no target or no income, there is no savings result.
- Used savings never exceed the target, even when "left" is negative.

**Report**

- The rules for periods are in "Report periods" in `docs/plan.md`.
- The current month and partly included months count in the total, but not in the average, the highest or the lowest month.
- The average counts only months that have expenses.
- "Left" is given only when the period has whole months.
- A month without entries is empty, not zero, so it is never the lowest month.
- If two months tie, the earlier one is shown.
- A period that touches more than 12 budget months is shown by year.
- A share is the part of all categories together. A category that refunds bring below zero has no share and is left out of that sum, so no share passes 100%.
- An average is rounded to the nearest minor unit. It is the only rounded amount.

## Example to match

Invented data for January 2027, on 10 January, in EUR.

| Entry | Category | Amount | Kind |
| --- | --- | --- | --- |
| Salary | | 3,000.00 | Income |
| Rent | Rent | 900.00 | Fixed |
| Car loan | Car | 250.00 | Fixed |
| Food | Groceries | 120.50 | Everyday |
| Food | Groceries | 79.50 | Everyday |
| Shoes | Shopping | 60.00 | Everyday |
| Returned item | Shopping | -20.00 | Everyday |
| Fuel | Car | 40.00 | Everyday |

Result: fixed costs 1,150.00, everyday costs 280.00, total spent 1,430.00, left 1,570.00.

| Category | Budget | Everyday costs | Status | Why |
| --- | --- | --- | --- | --- |
| Groceries | 400.00 | 200.00 | Warning | 50% used after 32% of the month |
| Shopping | 50.00 | 40.00 | Warning | 80% used after 32% of the month |
| Car | 100.00 | 40.00 | On track | The loan does not count |

Savings, using the same entries and a usual target of 500.00:

| Change to the example | Left | Result |
| --- | --- | --- |
| None | 1,570.00 | 1,070.00 safe to spend |
| Insurance of 45.00 is still due | 1,570.00 | 1,025.00 safe to spend |
| Everyday costs are 1,500.00 instead | 350.00 | 150.00 used, 350.00 still kept |
| Everyday costs are 2,000.00 instead | -150.00 | 500.00 used, nothing kept |
| January alone is set to 200.00 | 1,570.00 | 1,370.00 safe to spend; February uses 500.00 |

## The owner's part

- [x] Compare one real month from the sheet on the laptop only. Real figures never enter the public repository.

## Done when

- [x] Both examples above give exactly these results.
- [x] Tests cover an empty month, a month with only refunds, a negative "left", and a year with a missing month.
- [x] Report tests cover six months ending with a running month, six months that cross into a new year, a period of three years, a period with partly included years, and a custom period that starts and ends in the middle of a month.
- [x] Tests cover the exact limits: just under and exactly 15 points ahead of the days passed, days 7 and 8 of the budget month, and just under, exactly and just over 100%.
- [x] The budget month rules hold for every start day over a normal and a leap year.
- [x] Time zone tests cover 31 January 23:30 UTC, which is 1 February in Berlin, a day when the clocks change, and a time zone behind UTC.
- [x] The private comparison matches the sheet.
