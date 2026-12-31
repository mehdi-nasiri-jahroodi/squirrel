import { RadioGroup } from "radix-ui";
import { Icon } from "../icons/icon";
import type { ChoiceProps } from "./choice";

export type OptionGridProps<Value extends string> = Omit<ChoiceProps<Value>, "value"> & {
  // Empty until something is chosen.
  value: Value | "";
};

// Two columns on a phone, three on the web.
export function OptionGrid<Value extends string>({
  label,
  value,
  onChange,
  options,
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
          className="pressable focus-ring flex min-h-12 min-w-0 items-center gap-3 rounded-md bg-surface text-text px-4 py-2 text-start font-bold data-[state=checked]:bg-brand data-[state=checked]:text-on-brand"
        >
          {option.icon && <Icon name={option.icon} />}
          <span className="min-w-0 wrap-break-word">{option.label}</span>
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
