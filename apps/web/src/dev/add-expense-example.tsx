import {
  AmountInput,
  Button,
  Chip,
  OptionGrid,
  ResponsiveOverlay,
  Select,
  Switch,
  TextField,
} from "@squirrel/ui";
import { useState } from "react";
import { Example } from "./example";
import { CATEGORIES, type Category, MEMBERS, type Member } from "./examples";

function CategoryChips() {
  const [category, setCategory] = useState<Category | "">("groceries");
  const [isChoosing, setIsChoosing] = useState(false);

  return (
    <div className="flex flex-wrap gap-2">
      {CATEGORIES.slice(0, 4).map(({ value, label, icon }) => (
        <Chip
          key={value}
          icon={icon}
          isChosen={value === category}
          onClick={() => setCategory(value)}
        >
          {label}
        </Chip>
      ))}
      <Chip trailingIcon="arrow_drop_down" onClick={() => setIsChoosing(true)}>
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
          value={category}
          onChange={(chosen) => {
            setCategory(chosen);
            setIsChoosing(false);
          }}
          options={CATEGORIES}
        />
      </ResponsiveOverlay>
    </div>
  );
}

// Only the look. The real form setup comes in step 6.
function ExpenseFields() {
  const [amount, setAmount] = useState("");
  const [payer, setPayer] = useState<Member>("alex");
  const [note, setNote] = useState("");
  const [isRefund, setIsRefund] = useState(false);

  return (
    <div className="grid gap-5">
      <AmountInput
        label="Amount"
        currencySymbol="€"
        value={amount}
        onChange={setAmount}
        autoFocus
      />
      <CategoryChips />
      <div className="grid gap-2">
        <Select label="Paid by" value={payer} onChange={setPayer} options={MEMBERS} />
        <TextField label="Shop or note" icon="edit_note" value={note} onChange={setNote} />
        <Switch label="Refund" icon="undo" isOn={isRefund} onChange={setIsRefund} />
      </div>
    </div>
  );
}

export function AddExpenseExample() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <Example name="ResponsiveOverlay">
      <div>
        <Button icon="add" onClick={() => setIsOpen(true)}>
          Open the form
        </Button>
      </div>
      <ResponsiveOverlay
        isOpen={isOpen}
        onClose={close}
        title="Add expense"
        actions={
          <Button size="large" onClick={close}>
            Save
          </Button>
        }
      >
        <ExpenseFields />
      </ResponsiveOverlay>
    </Example>
  );
}
