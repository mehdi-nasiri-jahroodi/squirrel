import { RadioGroup as RadixRadioGroup } from "radix-ui";
import type { Choice, ChoiceProps } from "./choice";

export type RadioOption<Value extends string> = Omit<Choice<Value>, "icon"> & {
  help?: string;
  // Shown at the end of the row, such as the month a choice stands for.
  detail?: string;
};

export function RadioGroup<Value extends string>({
  label,
  value,
  onChange,
  options,
}: ChoiceProps<Value, RadioOption<Value>>) {
  return (
    <RadixRadioGroup.Root
      aria-label={label}
      value={value}
      // Safe assertion: Radix only gives back a value of the options below.
      onValueChange={(chosen) => onChange(chosen as Value)}
      className="joined-group"
    >
      {options.map((option) => (
        // Its own element, because Radix adds a hidden input beside the button inside a form.
        <div key={option.value} className="relative grid">
          <RadixRadioGroup.Item
            value={option.value}
            className="group pressable focus-ring joined-corners flex min-h-16 items-center gap-3 bg-surface text-text px-4 py-2 text-start data-[state=checked]:bg-brand-tint data-[state=checked]:text-on-brand-tint"
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-full border-2">
              <RadixRadioGroup.Indicator className="size-3 rounded-full bg-current" />
            </span>
            <span className="grid min-w-0">
              <span className="font-bold">{option.label}</span>
              {option.help && (
                <span className="text-sm text-text-muted group-data-[state=checked]:text-on-brand-tint">
                  {option.help}
                </span>
              )}
            </span>
            {option.detail && <span className="ms-auto text-end text-sm">{option.detail}</span>}
          </RadixRadioGroup.Item>
        </div>
      ))}
    </RadixRadioGroup.Root>
  );
}
