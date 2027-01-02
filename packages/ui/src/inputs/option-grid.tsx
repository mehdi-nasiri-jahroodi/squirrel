import { RadioGroup } from "radix-ui";
import { Icon } from "../icons/icon";
import type { ChoiceProps } from "./choice";

export type OptionGridProps<Value extends string> = Omit<ChoiceProps<Value>, "value"> & {
  // Empty until something is chosen.
  value: Value | "";
  // After a tap or Enter, such as for closing what the grid stands in. Not after an arrow key, which
  // also chooses but may be on its way to another option.
  onDone?: () => void;
};

// Two columns on a phone, three on the web.
export function OptionGrid<Value extends string>({
  label,
  value,
  onChange,
  options,
  onDone,
}: OptionGridProps<Value>) {
  return (
    <RadioGroup.Root
      aria-label={label}
      value={value}
      // Safe assertion: Radix only gives back a value of the options below.
      onValueChange={(chosen) => onChange(chosen as Value)}
      className="grid grid-cols-2 gap-2 md:grid-cols-3"
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          // The browser counts the clicks of a finger or a mouse. One made by a key counts as 0.
          onClick={(event) => event.detail > 0 && onDone?.()}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            onChange(option.value);
            onDone?.();
          }}
          className="pressable focus-ring flex min-h-12 min-w-0 items-center gap-3 rounded-md bg-surface text-text px-4 py-2 md:gap-2 md:px-3 text-start font-bold data-[state=checked]:bg-brand data-[state=checked]:text-on-brand"
        >
          {option.icon && <Icon name={option.icon} />}
          <span className="min-w-0 wrap-break-word">{option.label}</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
