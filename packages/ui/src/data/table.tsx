import type { ReactNode } from "react";
import { TableHeading } from "./table-heading";

export type TableSort = { key: string; direction: "ascending" | "descending" };

export type TableColumn<Row> = {
  key: string;
  title: string;
  render: (row: Row) => ReactNode;
  // Numbers and amounts stand at the end of the column, with digits of equal width.
  isNumber?: boolean;
  // The column that says what the row is about, for screen readers.
  isRowTitle?: boolean;
  isSortable?: boolean;
  // The cell in the last row.
  total?: ReactNode;
  // The cell in the tinted row below the titles, where something new is typed.
  input?: ReactNode;
};

export type TableProps<Row> = {
  // What the table shows, for screen readers.
  label: string;
  columns: readonly TableColumn<Row>[];
  rows: readonly Row[];
  getRowKey: (row: Row) => string;
  // The app sorts the rows. The table only shows the order and asks for another one.
  sort?: TableSort;
  onSortChange?: (sort: TableSort) => void;
  // For many columns: it scrolls sideways, and the first column stays in view.
  isWide?: boolean;
};

const CELL = "px-3 py-2 first:ps-4 last:pe-4";

type TableRowProps<Row> = {
  columns: readonly TableColumn<Row>[];
  render: (column: TableColumn<Row>) => ReactNode;
  getCellClass: (column: TableColumn<Row>) => string;
};

function TableRow<Row>({ columns, render, getCellClass }: TableRowProps<Row>) {
  return (
    <tr>
      {columns.map((column) => {
        const Cell = column.isRowTitle ? "th" : "td";
        return (
          <Cell
            key={column.key}
            scope={column.isRowTitle ? "row" : undefined}
            className={`h-13 border-t border-surface-high ${CELL} ${getCellClass(column)}`}
          >
            {render(column)}
          </Cell>
        );
      })}
    </tr>
  );
}

function alignCell<Row>({ isNumber }: TableColumn<Row>) {
  return isNumber ? "text-end tabular-nums" : "text-start";
}

export function Table<Row>({
  label,
  columns,
  rows,
  getRowKey,
  sort,
  onSortChange,
  isWide = false,
}: TableProps<Row>) {
  const sticky = isWide ? "first:sticky first:inset-s-0 first:z-10 first:bg-page" : "";

  return (
    <div
      className={`overflow-x-auto ${isWide ? "focus-ring" : ""}`}
      // Something that scrolls must be reachable with the keyboard.
      {...(isWide && { role: "region", "aria-label": label, tabIndex: 0 })}
    >
      <table className="w-full border-separate border-spacing-0">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <TableHeading
                key={column.key}
                column={column}
                sort={sort}
                onSortChange={onSortChange}
                className={`${CELL} ${sticky} ${alignCell(column)}`}
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {columns.some(({ input }) => input !== undefined) && (
            <tr>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`${CELL} bg-brand-tint text-on-brand-tint first:rounded-s-lg last:rounded-e-lg ${alignCell(column)}`}
                >
                  {column.input}
                </td>
              ))}
            </tr>
          )}
          {rows.map((row) => (
            <TableRow
              key={getRowKey(row)}
              columns={columns}
              render={(column) => column.render(row)}
              getCellClass={(column) => `font-normal ${sticky} ${alignCell(column)}`}
            />
          ))}
        </tbody>
        {columns.some(({ total }) => total !== undefined) && (
          <tfoot>
            <TableRow
              columns={columns}
              render={({ total }) => total}
              getCellClass={(column) => `font-bold ${sticky} ${alignCell(column)}`}
            />
          </tfoot>
        )}
      </table>
    </div>
  );
}
