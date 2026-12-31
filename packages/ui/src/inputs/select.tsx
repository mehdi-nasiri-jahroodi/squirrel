import { Select as RadixSelect } from "radix-ui";
import { Icon } from "../icons/icon";
import type { ChoiceProps } from "./choice";
import { Field, type FieldBasics } from "./field";

export type SelectProps<Value extends string> = FieldBasics &
  Omit<ChoiceProps<Value>, "value"> & {
    // Empty until something is chosen.
    value: Value | "";
    placeholder?: string;
    onBlur?: () => void;
  };

export function Select<Value extends string>({
  label,
  help,
  error,
  icon,
  isDisabled = false,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
}: SelectProps<Value>) {
  return (
    <Field label={label} help={help} error={error} icon={icon} trailingIcon="arrow_drop_down">
      {({ id, className, description }) => (
        <RadixSelect.Root
          value={value}
          // Safe assertion: Radix only gives back a value of the options below.
          onValueChange={(chosen) => onChange(chosen as Value)}
          disabled={isDisabled}
        >
          <RadixSelect.Trigger
            id={id}
            {...description}
            onBlur={onBlur}
            className={`${className} pressable truncate data-placeholder:font-normal data-placeholder:text-text-muted`}
          >
            <RadixSelect.Value placeholder={placeholder} />
          </RadixSelect.Trigger>
          <RadixSelect.Portal>
            <RadixSelect.Content
              position="popper"
              sideOffset={6}
              className="z-50 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg border border-surface-high bg-page text-text shadow-xl"
            >
              <RadixSelect.Viewport className="p-1.5">
                {options.map((option) => (
                  <RadixSelect.Item
                    key={option.value}
                    value={option.value}
                    className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md px-3 outline-none transition-colors data-highlighted:bg-surface data-[state=checked]:font-bold"
                  >
                    {option.icon && <Icon name={option.icon} />}
                    <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                    <RadixSelect.ItemIndicator className="ms-auto text-brand-text">
                      <Icon name="check" size={20} />
                    </RadixSelect.ItemIndicator>
                  </RadixSelect.Item>
                ))}
              </RadixSelect.Viewport>
            </RadixSelect.Content>
          </RadixSelect.Portal>
        </RadixSelect.Root>
      )}
    </Field>
  );
}
