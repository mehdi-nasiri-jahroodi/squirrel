import { Icon } from "../icons/icon";
import type { TableColumn, TableSort } from "./table";

type TableHeadingProps<Row> = {
  column: TableColumn<Row>;
  sort: TableSort | undefined;
  onSortChange: ((sort: TableSort) => void) | undefined;
  className: string;
};

function SortArrow({ direction }: Pick<TableSort, "direction">) {
  return (
    <span className={direction === "ascending" ? "rotate-180" : ""}>
      <Icon name="arrow_drop_down" size={20} />
    </span>
  );
}

export function TableHeading<Row>({
  column: { key, title, isNumber = false, isSortable = false },
  sort,
  onSortChange,
  className,
}: TableHeadingProps<Row>) {
  const look = `h-12 text-sm font-normal muted ${className}`;
  if (!isSortable || !onSortChange) {
    return (
      <th scope="col" className={look}>
        {title}
      </th>
    );
  }

  const direction = sort?.key === key ? sort.direction : undefined;
  const next = direction === "ascending" ? "descending" : "ascending";

  return (
    <th scope="col" aria-sort={direction ?? "none"} className={look}>
      <button
        type="button"
        onClick={() => onSortChange({ key, direction: next })}
        // The arrow of a number stands before the word, so the word lines up with the numbers.
        className={`pressable focus-ring -mx-2 inline-flex min-h-11 min-w-11 items-center rounded-sm px-2 ${isNumber ? "flex-row-reverse" : ""} ${direction ? "font-bold text-text" : ""}`}
      >
        {title}
        {direction && <SortArrow direction={direction} />}
      </button>
    </th>
  );
}
