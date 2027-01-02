import type { Household } from "@squirrel/api-client";
import { rankCategories } from "@squirrel/core";
import { useTranslation } from "@squirrel/i18n";
import { Button, IconButton } from "@squirrel/ui";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { EVERYONE } from "./expense-form-schema";
import { useCategoryLook } from "./use-category-look";
import type { ExpenseEntry } from "./use-expense-entry";
import { useSaveFailureText } from "./use-save-failure-text";

type EntryProps = { entry: ExpenseEntry; home: Household };

// After saving, the next expense starts in the category, the first field to fill in. Not for someone
// who has moved on meanwhile.
function useFocusOnNext(entryId: string) {
  const row = useRef<HTMLDivElement>(null);
  const lastId = useRef(entryId);
  useEffect(() => {
    if (lastId.current === entryId) return;
    lastId.current = entryId;
    const active = document.activeElement;
    // The button that was pressed can be gone, and then nothing has the focus.
    if (active !== document.body && !row.current?.contains(active)) return;
    row.current?.querySelector<HTMLElement>("[role=combobox]")?.focus();
  }, [entryId]);
  return row;
}

const Cell = ({ children }: { children: ReactNode }) => (
  <div className="row-start-2 min-w-0 px-0.5 first:ps-1.5">{children}</div>
);

function PeopleFields({ entry: { form }, home }: EntryProps) {
  const { t } = useTranslation();
  const people = home.members.map(({ id, displayName, type }) => ({
    value: id,
    label: displayName,
    type,
  }));

  return (
    <>
      <Cell>
        <form.AppField name="paidBy">
          {(field) => (
            <field.Select
              size="small"
              label={t("expense_form.paid_by.label")}
              // Only adults pay.
              options={people.filter(({ type }) => type === "adult")}
            />
          )}
        </form.AppField>
      </Cell>
      <Cell>
        <form.AppField name="forWhom">
          {(field) => (
            <field.Select
              size="small"
              label={t("expense_form.for_whom.label")}
              options={[{ value: EVERYONE, label: t("expense_form.everyone.label") }, ...people]}
            />
          )}
        </form.AppField>
      </Cell>
    </>
  );
}

function EntryFields({ entry, home }: EntryProps) {
  const { t } = useTranslation();
  const describeCategory = useCategoryLook();
  const { form, today } = entry;
  // As they were when this row started, so none moves away from under the pointer.
  const [categories] = useState(() => rankCategories(home.categories));

  return (
    <>
      <Cell>
        <form.AppField name="date">
          {(field) => (
            <field.DateField size="small" label={t("expense_form.date.label")} today={today} />
          )}
        </form.AppField>
      </Cell>
      <Cell>
        <form.AppField name="categoryId">
          {(field) => (
            <field.Select
              size="small"
              label={t("expense_form.category.label")}
              placeholder={t("expenses.entry_category.help")}
              options={categories.map((category) => ({
                value: category.id,
                ...describeCategory(category),
              }))}
            />
          )}
        </form.AppField>
      </Cell>
      <Cell>
        <form.AppField name="note">
          {(field) => (
            <field.TextField
              size="small"
              label={t("expense_form.note.label")}
              placeholder={t("expenses.entry_note.help")}
              autoComplete="off"
            />
          )}
        </form.AppField>
      </Cell>
      <PeopleFields entry={entry} home={home} />
      {/* The button stands in the same place of the grid, so this leaves room for it. */}
      <div className="-col-end-1 row-start-2 min-w-0 ps-0.5 pe-15">
        <form.AppField name="amount">
          {(field) => (
            <field.AmountInput
              size="small"
              label={t("expense_form.amount.label")}
              currency={home.displayCurrency}
              isRefund={false}
              // The row has no switch for money back. The form has it.
              minusHint={t("expenses.entry_minus.help")}
            />
          )}
        </form.AppField>
      </div>
    </>
  );
}

// The first row of the table: a new expense without opening the form.
export function ExpenseEntryRow({ entry, home }: EntryProps) {
  const { t } = useTranslation();
  const formId = useId();
  const row = useFocusOnNext(entry.entryId);
  const describeFailure = useSaveFailureText();
  const { form, isLocked, isSending, isUnclear, close } = entry;

  // None is filled: the main button of the page is "Add expense" at its top.
  const actions =
    isUnclear && !isSending ? (
      <div className="col-span-full row-start-3 flex justify-end gap-2 px-2 pt-2">
        <Button variant="text" onClick={close}>
          {t("expenses.clear_entry.action")}
        </Button>
        <Button variant="outlined" type="submit">
          {t("expense_form.try_again.action")}
        </Button>
      </div>
    ) : (
      <div className="-col-end-1 row-start-2 -my-0.5 justify-self-end pe-2">
        <IconButton
          type="submit"
          variant="neutral"
          icon="add"
          label={t("expenses.entry.action")}
          isLoading={isSending}
        />
      </div>
    );

  return (
    <div ref={row} role="group" aria-label={t("expense_form.add.title")}>
      <form.AppForm>
        <form.Form
          // A message about the last expense, such as an error or a hint, goes with it.
          key={entry.entryId}
          id={formId}
          layout="table_row"
          isLocked={isLocked}
          describeFailure={describeFailure}
          actions={actions}
        >
          <EntryFields entry={entry} home={home} />
        </form.Form>
      </form.AppForm>
    </div>
  );
}
