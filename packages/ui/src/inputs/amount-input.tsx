import { useId } from "react";
import { FieldMessage } from "./field-message";

export type AmountInputProps = {
  label: string;
  // The text as typed. Reading it as an amount is not the job of this component.
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  currencySymbol: string;
  // What stands there before something is typed, such as "0.00".
  placeholder: string;
  help?: string | undefined;
  error?: string | undefined;
  // Explains something at the moment it happens, such as why a digit does not appear. Screen readers
  // say it at once.
  hint?: string | undefined;
  size?: "large" | "small";
  isDisabled?: boolean;
  // For a form that opens ready to type.
  autoFocus?: boolean;
};

// Long amounts get smaller, so they still fit on a phone.
function chooseTextSize(length: number) {
  if (length <= 6) return "text-6xl";
  return length <= 9 ? "text-5xl" : "text-3xl";
}

// The large one stands directly on the page or a card, the small one has its own surface.
function chooseLook(isLarge: boolean, length: number) {
  if (isLarge) {
    return `justify-center font-bold tracking-tight font-stretch-112% ${chooseTextSize(length)} ${length > 0 ? "" : "muted"}`;
  }
  return `min-h-11 justify-end rounded-md border-2 border-transparent bg-surface px-3 font-bold focus-within:border-brand-text has-aria-invalid:border-status-over ${length > 0 ? "text-text" : "text-text-muted"}`;
}

export function AmountInput({
  label,
  value,
  onChange,
  currencySymbol,
  help,
  error,
  hint,
  size = "large",
  isDisabled = false,
  ...rest
}: AmountInputProps) {
  const messageId = useId();
  const hintId = useId();
  const descriptions = [(help || error) && messageId, hint && hintId].filter(Boolean).join(" ");
  const isLarge = size === "large";
  const look = chooseLook(isLarge, value.length);

  return (
    <div
      className={`grid gap-1.5 ${isLarge ? "justify-items-center" : "grid-cols-[minmax(0,1fr)]"}`}
    >
      {/* An amount reads from left to right in every language. */}
      <label
        dir="ltr"
        className={`flex max-w-full cursor-text items-center tabular-nums in-disabled:cursor-not-allowed in-disabled:text-text-muted ${look}`}
      >
        <span className="sr-only">{label}</span>
        <span aria-hidden>{currencySymbol}</span>
        <input
          {...rest}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          disabled={isDisabled}
          onChange={(event) => onChange(event.target.value)}
          aria-describedby={descriptions || undefined}
          aria-invalid={error ? true : undefined}
          // The width follows the text. size does the same, less exactly, in older browsers.
          size={Math.max(value.length || rest.placeholder.length, 1)}
          className="field-sizing-content max-w-full min-w-0 caret-brand-text outline-none placeholder:text-inherit"
        />
      </label>
      {/* The small one is narrow and ends its row, so its words reach over the space before it. */}
      <div
        className={
          isLarge ? "contents" : "grid w-max max-w-96 justify-items-end justify-self-end text-end"
        }
      >
        <FieldMessage id={messageId} help={help} error={error} />
        {/* Always there, because screen readers only notice a change inside of it. */}
        <p id={hintId} role="status" className="px-1 text-sm muted empty:sr-only">
          {hint}
        </p>
      </div>
    </div>
  );
}
