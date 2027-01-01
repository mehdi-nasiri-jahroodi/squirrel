# Phase 5: Everyday expenses

**Status:** outline only. Do not build from this file yet.

The first really useful version: adding an expense takes a few taps, and the month list allows editing, deleting, undo and filters. Refunds are supported. Both adults try the form for a week before the next phase starts.

**Overview:** the section "Phase 5: Everyday expenses" in `docs/plan.md`.

**Design:** Add expense, category picker, Expenses and its calendar are drawn in `docs/design/README.md`. Until the month screen exists in Phase 9, saving returns to Expenses.

**Rules already decided:** "Dates and time zones" and "Two people editing the same entry" in `docs/plan.md`.

**From Phase 4:**

- The navigation shows which home is open and opens the list of homes: in `TopBar` on the web, above the page title on a phone. The list is `HomeSwitcher`.
- With more than one home, the form for a new expense names the home, so nothing is entered in the wrong one.
- Pages go below `/homes/$householdId`.
- "People" is opened from the list on "Our home", which this phase replaces. The navigation needs a way to it.

**Details:** to be written after Phase 4 is complete, based on the code that exists then and what was learned. Follow the format of `phase-01.md`, and let the owner approve it before building starts.
