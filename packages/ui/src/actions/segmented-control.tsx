import { RadioGroup } from "radix-ui";
import { Icon } from "../icons/icon";
import type { ChoiceProps } from "../inputs/choice";

export function SegmentedControl<Value extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceProps<Value>) {
  return (
    <RadioGroup.Root
      aria-label={label}
      value={value}
      // Safe assertion: Radix only gives back a value of the options below.
      onValueChange={(chosen) => onChange(chosen as Value)}
      className="grid auto-cols-fr grid-flow-col gap-0.75"
    >
      {options.map((option, index) => {
        // Only the two ends of the whole group are round, also when a part is chosen.
        const start = index === 0 ? "rounded-s-full" : "";
        const end = index === options.length - 1 ? "rounded-e-full" : "";

        return (
          <RadioGroup.Item
            key={option.value}
            value={option.value}
            className={`pressable focus-ring flex min-h-12 items-center justify-center gap-2 bg-surface text-text px-3 font-bold data-[state=checked]:bg-brand data-[state=checked]:text-on-brand ${start} ${end}`}
          >
            {option.icon && <Icon name={option.icon} size={20} />}
            {option.label}
          </RadioGroup.Item>
        );
      })}
    </RadioGroup.Root>
  );
}
