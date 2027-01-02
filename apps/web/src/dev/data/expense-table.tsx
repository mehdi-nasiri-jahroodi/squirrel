import {
  Amount,
  AmountInput,
  DateField,
  Icon,
  type IconName,
  IconButton,
  Select,
  Table,
  type TableColumn,
  type TableSort,
  TextField,
} from "@squirrel/ui";
import { useState } from "react";

type Expense = {
  day: number;
  name: string;
  category: string;
  icon: IconName;
  amountMinor: number;
};

const EXPENSES: Expense[] = [
  { day: 16, name: "Supermarket", category: "Groceries", icon: "shopping_cart", amountMinor: 3420 },
  { day: 15, name: "Fuel", category: "Car", icon: "directions_car", amountMinor: 6800 },
  {
    day: 15,
    name: "Returned shoes",
    category: "Shopping",
    icon: "shopping_bag",
    amountMinor: -2500,
  },
  { day: 12, name: "Pizza", category: "Dining out", icon: "restaurant", amountMinor: 2600 },
];

const COLUMNS: TableColumn<Expense>[] = [
  {
    key: "day",
    width: "16%",
    title: "Date",
    isSortable: true,
    render: ({ day }) => <span className="text-text-muted">{day} Jan</span>,
  },
  {
    key: "name",
    width: "32%",
    title: "Expense",
    isRowTitle: true,
    render: ({ name }) => <span className="font-bold">{name}</span>,
  },
  {
    key: "category",
    width: "28%",
    title: "Category",
    render: ({ category, icon }) => (
      <span className="flex items-center gap-2.5">
        <Icon name={icon} />
        {category}
      </span>
    ),
  },
  {
    key: "amount",
    width: "24%",
    title: "Amount",
    isNumber: true,
    isSortable: true,
    render: ({ amountMinor }) => (
      <span className="font-bold">
        <Amount money={{ amountMinor, currency: "EUR" }} />
      </span>
    ),
  },
];

function sortExpenses({ key, direction }: TableSort) {
  const sorted = EXPENSES.toSorted((one, two) =>
    key === "day" ? one.day - two.day : one.amountMinor - two.amountMinor,
  );
  return direction === "ascending" ? sorted : sorted.toReversed();
}

// The small fields, each under the title of its column.
function NewExpense() {
  const [day, setDay] = useState("2027-01-16");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");

  return (
    <div className="table-columns">
      <DateField
        size="small"
        label="Date of the new expense"
        value={day}
        onChange={setDay}
        today="2027-01-16"
      />
      <TextField
        size="small"
        label="Name of the new expense"
        placeholder="What did you buy?"
        value={name}
        onChange={setName}
      />
      <Select
        size="small"
        label="Category of the new expense"
        placeholder="Choose"
        value={category}
        onChange={setCategory}
        options={EXPENSES.map((expense) => ({
          value: expense.category,
          label: expense.category,
          icon: expense.icon,
        }))}
      />
      <div className="flex items-start justify-end gap-1 pe-2">
        <AmountInput
          size="small"
          label="Amount of the new expense"
          currencySymbol="€"
          placeholder="0.00"
          value={amount}
          onChange={setAmount}
          error={amount.includes("-") ? "Enter an amount without a minus" : undefined}
        />
        <span className="-my-0.5">
          <IconButton icon="add" label="Add this expense" variant="neutral" />
        </span>
      </div>
    </div>
  );
}

export function ExpenseTable() {
  const [opened, setOpened] = useState("");
  const [sort, setSort] = useState<TableSort>({ key: "day", direction: "descending" });

  return (
    <div className="grid gap-4">
      <Table
        label="Expenses in January"
        columns={COLUMNS}
        rows={sortExpenses(sort)}
        getRowKey={({ name }) => name}
        sort={sort}
        onSortChange={setSort}
        onOpenRow={({ name }) => setOpened(name)}
        entry={<NewExpense />}
      />
      {opened && <p role="status">Opened from the table: {opened}</p>}
    </div>
  );
}
