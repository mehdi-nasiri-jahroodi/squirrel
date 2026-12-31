import { Icon, type IconName, Table, type TableColumn } from "@squirrel/ui";

type CategoryMonths = { category: string; icon: IconName; amounts: number[] };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const ROWS: CategoryMonths[] = [
  { category: "Rent", icon: "key", amounts: MONTHS.map(() => 950) },
  { category: "Groceries", icon: "shopping_cart", amounts: MONTHS.map((_, month) => 540 + month) },
  { category: "Car", icon: "directions_car", amounts: MONTHS.map((_, month) => 390 - month) },
];

const COLUMNS: TableColumn<CategoryMonths>[] = [
  {
    key: "category",
    title: "Category",
    isRowTitle: true,
    render: ({ category, icon }) => (
      <span className="flex items-center gap-3">
        <Icon name={icon} />
        {category}
      </span>
    ),
    total: "Total",
  },
  ...MONTHS.map((title, month) => ({
    key: title,
    title,
    isNumber: true,
    render: ({ amounts }: CategoryMonths) => amounts[month],
    total: ROWS.reduce((sum, { amounts }) => sum + (amounts[month] ?? 0), 0),
  })),
];

export function ReportTable() {
  return (
    <div className="grid gap-4">
      <Table
        isWide
        label="Spending by month"
        columns={COLUMNS}
        rows={ROWS}
        getRowKey={({ category }) => category}
      />
    </div>
  );
}
