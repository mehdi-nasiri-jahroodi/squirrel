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

export function AmountInput({
  label,
  value,
  onChange,
  currencySymbol,
  help,
  error,
  size = "large",
  isDisabled = false,
  ...rest
}: AmountInputProps) {
  const messageId = useId();
  const isLarge = size === "large";
  const look = isLarge
    ? `justify-center font-bold tracking-tight font-stretch-112% ${chooseTextSize(value.length)}`
    : "min-h-11 justify-end rounded-md border-2 border-transparent bg-surface px-3 font-bold focus-within:border-brand-text has-aria-invalid:border-status-over";
  // The large one stands directly on the page or a card, the small one has its own surface.
  const emptyColor = isLarge ? "muted" : "text-text-muted";
  const filledColor = isLarge ? "" : "text-text";

  return (
    <div className={`grid gap-1.5 ${isLarge ? "justify-items-center" : ""}`}>
      {/* An amount reads from left to right in every language. */}
      <label
        dir="ltr"
        className={`flex max-w-full cursor-text items-center tabular-nums ${look} ${value ? filledColor : emptyColor}`}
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
          aria-describedby={help || error ? messageId : undefined}
          aria-invalid={error ? true : undefined}
          // The width follows the text. size does the same, less exactly, in older browsers.
          size={Math.max(value.length || rest.placeholder.length, 1)}
          className="field-sizing-content max-w-full min-w-0 caret-brand-text outline-none placeholder:text-inherit"
        />
      </label>
      <FieldMessage id={messageId} help={help} error={error} />
    </div>
  );
}
