import {
  Amount,
  Icon,
  type IconName,
  IconButton,
  Table,
  type TableColumn,
  type TableSort,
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
    title: "Date",
    isSortable: true,
    render: ({ day }) => <span className="text-text-muted">{day} Jan</span>,
    input: "Today",
  },
  {
    key: "name",
    title: "Expense",
    isRowTitle: true,
    render: ({ name }) => <span className="font-bold">{name}</span>,
    input: "What did you buy?",
  },
  {
    key: "category",
    title: "Category",
    render: ({ category, icon }) => (
      <span className="flex items-center gap-2.5">
        <Icon name={icon} />
        {category}
      </span>
    ),
    input: "Category",
  },
  {
    key: "amount",
    title: "Amount",
    isNumber: true,
    isSortable: true,
    render: ({ amountMinor }) => (
      <span className="font-bold">
        <Amount money={{ amountMinor, currency: "EUR" }} />
      </span>
    ),
    input: (
      <span className="flex items-center justify-end gap-3">
        €0.00
        <IconButton icon="add" label="Add this expense" variant="filled" />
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

export function ExpenseTable() {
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
      />
    </div>
  );
}
