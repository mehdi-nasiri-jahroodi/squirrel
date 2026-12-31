import type { ComponentProps } from "react";
import { Field, type FieldBasics } from "./field";

export type PickerFieldProps = FieldBasics &
  Omit<ComponentProps<"button">, "className" | "children" | "disabled" | "value"> & {
    // The chosen value as a person reads it, such as "Today".
    value: string;
  };

// Looks like a field and opens something, such as a calendar. What it opens comes from outside.
export function PickerField({
  label,
  help,
  error,
  icon,
  isDisabled = false,
  value,
  ...rest
}: PickerFieldProps) {
  return (
    <Field label={label} help={help} error={error} icon={icon} trailingIcon="arrow_drop_down">
      {({ id, labelId, className, description }) => (
        <button
          type="button"
          {...rest}
          id={id}
          aria-describedby={description["aria-describedby"]}
          // A label alone would hide the value from screen readers.
          aria-labelledby={`${labelId} ${id}`}
          disabled={isDisabled}
          className={`${className} pressable truncate ${error ? "border-status-over" : ""}`}
        >
          {value}
        </button>
      )}
    </Field>
  );
}
