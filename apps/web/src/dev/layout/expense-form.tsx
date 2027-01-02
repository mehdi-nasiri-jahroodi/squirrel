import { Chip, ListGroup, OptionGrid, ResponsiveOverlay, useToast } from "@squirrel/ui";
import { formatMoney } from "@squirrel/i18n";
import { useSelector } from "@tanstack/react-form";
import { useId, useState } from "react";
import { z } from "zod";
import { amountText } from "../../shared/form/amount-text";
import type { FormError } from "../../shared/form/form-error";
import { checkOnSave, useAppForm } from "../../shared/form/use-app-form";
import { useOpening } from "../../shared/form/use-opening";
import { CATEGORIES, type Category, euros, MEMBERS } from "../sample-data";

// The last one is refused, to show the error of a Select.
const PAYERS = [...MEMBERS, { value: "nobody", label: "Someone else" }] as const;
type Payer = (typeof PAYERS)[number]["value"];

const isCategory = (value: unknown) => CATEGORIES.some((known) => known.value === value);

const sampleSchema = z
  .object({
    amount: amountText("EUR"),
    category: z.custom<Category | "">(isCategory, "required" satisfies FormError),
    payer: z.custom<Payer>((value) => MEMBERS.some((known) => known.value === value)),
    note: z.string().max(40, "too_long" satisfies FormError),
    isRefund: z.boolean(),
  })
  // A rule about two fields, to show where its error stands.
  .refine(({ isRefund, note }) => !isRefund || note !== "");

// What is typed: the amount is still text here.
const EMPTY: z.input<typeof sampleSchema> = {
  amount: "",
  category: "",
  payer: "alex",
  note: "",
  isRefund: false,
};

type CategoryChipsProps = { value: Category | ""; onChange: (category: Category) => void };

function CategoryChips({ value: chosen, onChange }: CategoryChipsProps) {
  const [isChoosing, setIsChoosing] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.slice(0, 4).map(({ value, label, icon }) => (
        <Chip key={value} icon={icon} isChosen={value === chosen} onClick={() => onChange(value)}>
          {label}
        </Chip>
      ))}
      <Chip trailingIcon="arrow_drop_down" isWideOnPhone onClick={() => setIsChoosing(true)}>
        More
      </Chip>
      <ResponsiveOverlay
        phone="sheet"
        isOpen={isChoosing}
        onClose={() => setIsChoosing(false)}
        title="Choose a category"
      >
        <OptionGrid
          label="All categories"
          value={chosen}
          onChange={onChange}
          onDone={() => setIsChoosing(false)}
          options={CATEGORIES}
        />
      </ResponsiveOverlay>
    </div>
  );
}

type ExpenseFormProps = { isOpen: boolean; onClose: () => void };

// A sample for the form setup. The real form comes in Phase 5.
export function ExpenseForm({ isOpen, onClose }: ExpenseFormProps) {
  const { opening, close } = useOpening(isOpen, onClose);
  return <OpenExpenseForm key={opening} isOpen={isOpen} onClose={close} />;
}

function OpenExpenseForm({ isOpen, onClose }: ExpenseFormProps) {
  const formId = useId();
  const showToast = useToast();
  const form = useAppForm({
    defaultValues: EMPTY,
    validationLogic: checkOnSave,
    validators: { onDynamic: sampleSchema },
    onSubmit: async ({ value }) => {
      const { amount } = sampleSchema.parse(value);
      // As long as a slow network would take.
      await new Promise((resolve) => setTimeout(resolve, 600));
      if (value.note === "offline") throw new Error("A sample of a failed save");
      showToast({ title: `${formatMoney(euros(amount), "en")} saved` });
      onClose();
    },
  });
  const isRefund = useSelector(form.store, ({ values }) => values.isRefund);

  return (
    <form.AppForm>
      <ResponsiveOverlay
        isOpen={isOpen}
        onClose={onClose}
        title="Add expense"
        actions={<form.SaveButton formId={formId}>Save</form.SaveButton>}
      >
        <form.Form id={formId}>
          <form.AppField name="amount">
            {(field) => (
              <field.AmountInput label="Amount" currency="EUR" isRefund={isRefund} autoFocus />
            )}
          </form.AppField>
          <form.AppField name="category">
            {(field) => (
              <field.Group label="Category">
                <CategoryChips value={field.state.value} onChange={field.handleChange} />
              </field.Group>
            )}
          </form.AppField>
          <ListGroup kind="fields">
            <form.AppField name="payer">
              {(field) => <field.Select label="Paid by" options={PAYERS} />}
            </form.AppField>
            <form.AppField name="note">
              {(field) => <field.TextField label="Shop or note" icon="edit_note" />}
            </form.AppField>
            <form.AppField name="isRefund">
              {(field) => <field.Switch label="Refund" icon="undo" />}
            </form.AppField>
          </ListGroup>
        </form.Form>
      </ResponsiveOverlay>
    </form.AppForm>
  );
}
