import type { Household } from "@squirrel/api-client";
import { formatShortDate, useTranslation } from "@squirrel/i18n";
import type { CalendarDate } from "@squirrel/schemas";
import { Button, FieldRow, Icon, ListGroup, SectionHeader } from "@squirrel/ui";
import { useSelector } from "@tanstack/react-form";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { EVERYONE } from "./expense-form-schema";
import type { ExpenseFormApi } from "./use-expense-form";

type DetailsProps = { form: ExpenseFormApi; home: Household; today: CalendarDate };

function DetailFields({ form, home, today }: DetailsProps) {
  const { t } = useTranslation();
  const people = home.members.map(({ id, displayName }) => ({ value: id, label: displayName }));
  const isAdult = (memberId: string) =>
    home.members.some(({ id, type }) => id === memberId && type === "adult");

  return (
    <ListGroup kind="fields">
      <FieldRow>
        <form.AppField name="date">
          {(field) => (
            <field.DateField
              label={t("expense_form.date.label")}
              icon="calendar_today"
              today={today}
            />
          )}
        </form.AppField>
        <form.AppField name="paidBy">
          {(field) => (
            <field.Select
              label={t("expense_form.paid_by.label")}
              icon="person"
              options={people.filter(({ value }) => isAdult(value))}
            />
          )}
        </form.AppField>
        <form.AppField name="forWhom">
          {(field) => (
            <field.Select
              label={t("expense_form.for_whom.label")}
              icon="group"
              options={[{ value: EVERYONE, label: t("expense_form.everyone.label") }, ...people]}
            />
          )}
        </form.AppField>
      </FieldRow>
      <form.AppField name="note">
        {(field) => (
          <field.TextField
            label={t("expense_form.note.label")}
            icon="edit_note"
            autoComplete="off"
          />
        )}
      </form.AppField>
      <form.AppField name="isRefund">
        {(field) => <field.Switch label={t("expense_form.refund.label")} icon="undo" />}
      </form.AppField>
    </ListGroup>
  );
}

// Always there in a wide window. On a phone, one line says what is filled in, and "Change" opens the
// fields.
export function ExpenseDetails({
  form,
  home,
  today,
  startsOpen,
}: DetailsProps & { startsOpen: boolean }) {
  const { t, i18n } = useTranslation();
  const [isOpened, setIsOpened] = useState(startsOpen);
  const group = useRef<HTMLDivElement>(null);
  const { date, paidBy, forWhom, note, isRefund } = useSelector(form.store, ({ values }) => values);
  // The line does not name these, so they are never hidden, such as after a phone was turned.
  const isOpen = isOpened || isRefund || note !== "";

  const findName = (memberId: string) =>
    home.members.find(({ id }) => id === memberId)?.displayName ?? "";
  const summary = {
    day: date === today ? t("expenses.today.label") : formatShortDate(date, today, i18n.language),
    payer: findName(paidBy),
  };

  function open() {
    // At once, because "Change" disappears and would take the focus with it.
    flushSync(() => setIsOpened(true));
    group.current?.focus();
  }

  return (
    <>
      {!isOpen && (
        <div className="flex items-center gap-3 ps-1 text-sm text-text-muted md:hidden">
          <Icon name="tune" />
          <p className="min-w-0 flex-1 wrap-anywhere">
            {forWhom === EVERYONE
              ? t("expense_form.summary_everyone.text", summary)
              : t("expense_form.summary.text", { ...summary, person: findName(forWhom) })}
          </p>
          <span className="-me-3 text-base in-disabled:invisible">
            <Button variant="text" onClick={open}>
              {t("expense_form.change_details.action")}
            </Button>
          </span>
        </div>
      )}
      <div
        ref={group}
        role="group"
        aria-label={t("expense_form.details.title")}
        tabIndex={-1}
        className={`gap-1 outline-none md:grid ${isOpen ? "grid" : "hidden"}`}
      >
        <div className="md:hidden">
          <SectionHeader level={3} title={t("expense_form.details.title")} />
        </div>
        <DetailFields form={form} home={home} today={today} />
      </div>
    </>
  );
}
