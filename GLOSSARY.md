# Glossary

The words Squirrel uses for people, money and time. Code, docs and screens use the same word for the same thing. How something is calculated is in `docs/plan.md`.

## People and categories

| Word          | In code     | Meaning                                                                                                                         |
| ------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| **Household** | `household` | The people and pets who share one list of costs. The screen says "home"                                                         |
| **Member**    | `member`    | One adult, child or pet of a household. Not every member has a login. The screen says "person" or "people"                      |
| **Owner**     | `owner`     | The role of the member who set up the household. Only the owner invites people and removes their access                         |
| **Editor**    | `editor`    | The role of every other member with a login. Sees and changes everything in the household, but does not invite or remove anyone |
| **Invite**    | `invite`    | A link with which an adult gets a login in a household. It works once, for seven days                                           |
| **Category**  | `category`  | What kind of cost something is, such as groceries. A new household starts with 14, named by a key such as `dining_out`          |

## Minor and major: how amounts are written in code

The same amount can be written in two ways:

|           | Meaning                                        | Example | Where                                  |
| --------- | ---------------------------------------------- | ------- | -------------------------------------- |
| **Major** | The main unit of a currency, such as euros     | €12.50  | Only on the screen and while typing    |
| **Minor** | The smallest unit of a currency, such as cents | `1250`  | Everywhere in code and in the database |

A name that ends in `Minor`, or in `_minor` in the database, always holds the minor value. There is no name with `Major`, because code never calculates with it.

| Major (on the screen) | Minor (in the code) | Why                                                        |
| --------------------- | ------------------- | ---------------------------------------------------------- |
| €12.50                | `1250`              | 1 euro is 100 cents                                        |
| €12.00                | `1200`              | The cents are always there, also when they are zero        |
| €3,000                | `300000`            | So for this amount `incomeMinor` is `300000`, never `3000` |
| ¥1,250                | `1250`              | The yen has no smaller unit                                |

- **Why whole numbers:** computers cannot store most decimals exactly, so `0.1 + 0.2` gives `0.30000000000000004`. Whole numbers never lose a cent.
- **In:** `readAmount` turns the major value a person types into the minor one.
- **Out:** `formatMoney` turns the minor value into the text on the screen. Never show a `Minor` value without it.

## The month

The examples here and under "Budget and savings" belong together: a household earns €3,000 in January, pays €900 rent, spends €200 on groceries and wants to save €500.

| Word               | In code              | Meaning                                                                     | Major (on the screen) | Minor (in the code) |
| ------------------ | -------------------- | --------------------------------------------------------------------------- | --------------------- | ------------------- |
| **Income**         | `incomeMinor`        | Money earned in a month, such as a salary or a gift. A refund is not income | €3,000                | `300000`            |
| **Fixed costs**    | `fixedCostsMinor`    | Costs that repeat and are entered automatically, such as rent or a loan     | €900                  | `90000`             |
| **Everyday costs** | `everydayCostsMinor` | All other costs, such as groceries or fuel. Only these use up a budget      | €200                  | `20000`             |
| **Total spent**    | `totalSpentMinor`    | Fixed and everyday costs together                                           | €1,100                | `110000`            |
| **Left**           | `leftMinor`          | Income minus total spent. It is not saved yet, because the month goes on    | €1,900                | `190000`            |

## Budget and savings

| Word               | In code            | Meaning                                                                                         | Major (on the screen) | Minor (in the code)        |
| ------------------ | ------------------ | ----------------------------------------------------------------------------------------------- | --------------------- | -------------------------- |
| **Budget**         | `budget`           | The most a household wants to spend in one category in a month. Optional, one for each category | €400 for groceries    | `40000`, with its currency |
| **Savings target** | `SavingsTarget`    | What the whole household wants to keep of a month's money. Optional, one for each month         | €500                  | `50000`, with its currency |
| **Safe to spend**  | `safeToSpendMinor` | What can still be spent without using savings. Fixed costs still to come are already taken off  | €1,400                | `140000`                   |
| **Savings used**   | `savingsUsedMinor` | The part of the savings target that is already spent, or needed for fixed costs still to come   | €0                    | `0`                        |
| **Savings kept**   | `savingsKeptMinor` | The part of the savings target that is still there                                              | €500                  | `50000`                    |

A budget has one of three statuses:

| Status                | In code         | Meaning                                                         |
| --------------------- | --------------- | --------------------------------------------------------------- |
| **On track**          | `on_track`      | Spending fits the days that have passed                         |
| **Spending too fast** | `spending_fast` | Some budget is left, but spending is well ahead of the calendar |
| **Used up**           | `used_up`       | The whole budget is spent, or more                              |

**First warning day** (`firstWarningDay`): the day of the budget month from which "spending too fast" can appear. A household chooses the start of the month, or after one, two or three weeks: day 1, 8, 15 or 22. "Used up" never waits.

## Entries and time

| Word             | In code           | Meaning                                                                                                                                                     | Example                                              |
| ---------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **Expense**      | `expense`         | One cost with its day, amount and category                                                                                                                  | Groceries for €46.20 on 2 January                    |
| **Paid by**      | `paidBy`          | The adult who paid an expense                                                                                                                               | Alex                                                 |
| **For whom**     | `forWhom`         | The member an expense was for. Empty means everyone                                                                                                         | Mika                                                 |
| **Note**         | `description`     | The shop or a few words about an expense. Optional                                                                                                          | Weekly shop                                          |
| **Refund**       | A negative amount | Own money that comes back. It lowers the spending of its category in the month it arrives, and is the same kind of cost, fixed or everyday, as the original | Returned shoes for €60: `-6000`                      |
| **Budget month** | `BudgetMonth`     | The month an entry counts for. It can start on any day, such as payday                                                                                      | Starting on the 25th, 25 January counts for February |
| **Start day**    | `startDay`        | The day a budget month begins                                                                                                                               | 25                                                   |

## Report

| Word                | In code           | Meaning                                                                                                           |
| ------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Period**          | `Period`          | The first and last day of what is shown                                                                           |
| **Column**          | `ReportColumn`    | One month of the period, or one year when the period is long                                                      |
| **Complete**        | `complete`        | A month or year that is fully in the period and over. Only these count in the average, the highest and the lowest |
| **Not finished**    | `not_finished`    | A month or year that is still running or has not started. For the running one, the screen says "so far"           |
| **Partly included** | `partly_included` | A month or year that the period cuts through                                                                      |
| **Empty**           | `isEmpty`         | Without a single expense. A total of 0 after a refund is not empty                                                |
| **Average**         | `averageMinor`    | What a complete month or year costs on average. Empty ones are left out                                           |
| **Share**           | `share`           | The part one category has of all categories that are not below zero, from 0 to 1. The screen shows a percentage   |

## Words to avoid

| Not this                    | Use instead                                | Why                              |
| --------------------------- | ------------------------------------------ | -------------------------------- |
| Savings, for what is left   | Left                                       | It can still be spent this month |
| Room, room before savings   | Safe to spend                              | Unclear for money                |
| Spent, for one kind of cost | Everyday costs, fixed costs or total spent | It could mean any of the three   |
| Limit, for a category       | Budget                                     | One word for one thing           |
| Left over                   | Left                                       | One word for one thing           |
