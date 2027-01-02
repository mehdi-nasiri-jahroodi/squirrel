import { Select as RadixSelect } from "radix-ui";
import { Icon } from "../icons/icon";
import { FLOATING_OPTION, FLOATING_PANEL } from "../overlays/floating-classes";
import { useIsPhone } from "../overlays/use-is-phone";
import type { ChoiceProps } from "./choice";
import { Field, type FieldBasics } from "./field";
import { SelectSheet } from "./select-sheet";

export type SelectProps<Value extends string> = FieldBasics &
  Omit<ChoiceProps<Value>, "value"> & {
    // Empty until something is chosen.
    value: Value | "";
    placeholder?: string;
    onBlur?: () => void;
  };

// A menu on the web, a bottom sheet on a phone.
export function Select<Value extends string>(props: SelectProps<Value>) {
  return useIsPhone() ? <SelectSheet {...props} /> : <SelectMenu {...props} />;
}

function SelectMenu<Value extends string>({
  label,
  help,
  error,
  icon,
  size,
  isDisabled = false,
  value,
  onChange,
  onBlur,
  options,
  placeholder,
}: SelectProps<Value>) {
  return (
    <Field
      label={label}
      help={help}
      error={error}
      icon={icon}
      size={size}
      trailingIcon="arrow_drop_down"
    >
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
            className={`${className} pressable data-placeholder:font-normal data-placeholder:text-text-muted`}
          >
            {/* A button itself cuts its text only at its edge, under the arrow. */}
            <span className="block truncate">
              <RadixSelect.Value placeholder={placeholder} />
            </span>
          </RadixSelect.Trigger>
          <RadixSelect.Portal>
            <RadixSelect.Content
              position="popper"
              sideOffset={6}
              className={`${FLOATING_PANEL} max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) overflow-hidden rounded-lg`}
            >
              <RadixSelect.Viewport className="p-1.5">
                {options.map((option) => (
                  <RadixSelect.Item
                    key={option.value}
                    value={option.value}
                    className={FLOATING_OPTION}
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
