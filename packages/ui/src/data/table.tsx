import { type CSSProperties, type ReactNode, useId } from "react";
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
  // Its part of the whole width, such as "20%". With it on every column, the table does not change
  // with its content, and a longer text wraps.
  width?: string;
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
  // Makes every row open something. The cell with isRowTitle becomes its button for the keyboard.
  onOpenRow?: (row: Row) => void;
  // The tinted row below the titles, where something new is typed. One cell for all, so it can be a
  // form. With the class table-columns, its fields stand under the titles.
  entry?: ReactNode;
};

const CELL = "px-3 py-2 first:ps-4 last:pe-4";

type TableRowProps<Row> = {
  columns: readonly TableColumn<Row>[];
  render: (column: TableColumn<Row>) => ReactNode;
  getCellClass: (column: TableColumn<Row>) => string;
  onOpen?: (() => void) | undefined;
};

function TableRow<Row>({ columns, render, getCellClass, onOpen }: TableRowProps<Row>) {
  const id = useId();
  return (
    // A click on the button inside arrives here too, also one made by a key.
    <tr id={id} onClick={onOpen} className={onOpen && "pressable"}>
      {columns.map((column) => {
        const Cell = column.isRowTitle ? "th" : "td";
        return (
          <Cell
            key={column.key}
            scope={column.isRowTitle ? "row" : undefined}
            className={`h-13 border-t border-surface-high ${CELL} ${getCellClass(column)}`}
          >
            {onOpen && column.isRowTitle ? (
              <button
                type="button"
                // Reads the whole row, because several can have the same title.
                aria-describedby={id}
                className="focus-ring -mx-2 min-h-11 max-w-[calc(100%+1rem)] cursor-pointer rounded-sm px-2 text-start"
              >
                {render(column)}
              </button>
            ) : (
              render(column)
            )}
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
  onOpenRow,
  entry,
}: TableProps<Row>) {
  const widths = columns.map(({ width }) => width);
  const hasWidths = widths.every((width) => width !== undefined);
  const sticky = isWide ? "first:sticky first:inset-s-0 first:z-10 first:bg-page" : "";

  return (
    <div
      // relative: the words for screen readers inside would otherwise make the whole page wider.
      className={`relative overflow-x-auto ${isWide ? "focus-ring" : ""}`}
      // Something that scrolls must be reachable with the keyboard.
      {...(isWide && { role: "region", "aria-label": label, tabIndex: 0 })}
    >
      <table
        // Below this width it scrolls sideways, and no column gets too narrow.
        className={`w-full border-separate border-spacing-0 ${hasWidths ? "min-w-4xl table-fixed wrap-anywhere" : ""}`}
        // Safe assertion: React passes on a variable of CSS, which its types do not know.
        style={hasWidths ? ({ "--table-columns": widths.join(" ") } as CSSProperties) : undefined}
      >
        <caption className="sr-only">{label}</caption>
        {hasWidths && (
          <colgroup>
            {columns.map(({ key, width }) => (
              <col key={key} style={{ width }} />
            ))}
          </colgroup>
        )}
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
          {entry && (
            <tr>
              <td
                colSpan={columns.length}
                className="rounded-lg bg-brand-tint py-2 text-on-brand-tint [--error-color:currentColor] [--muted-color:currentColor]"
              >
                {entry}
              </td>
            </tr>
          )}
          {rows.map((row) => (
            <TableRow
              key={getRowKey(row)}
              columns={columns}
              render={(column) => column.render(row)}
              getCellClass={(column) => `font-normal ${sticky} ${alignCell(column)}`}
              onOpen={onOpenRow && (() => onOpenRow(row))}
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
