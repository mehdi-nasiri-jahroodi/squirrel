import type { ComponentProps } from "react";
import { Field, type FieldBasics } from "./field";

export type PickerFieldProps = FieldBasics &
  Omit<ComponentProps<"button">, "className" | "children" | "disabled" | "value"> & {
    // The chosen value as a person reads it, such as "Today". Empty until something is chosen.
    value: string;
    placeholder?: string | undefined;
  };

// Looks like a field and opens something, such as a calendar. What it opens comes from outside.
export function PickerField({
  label,
  help,
  error,
  icon,
  size,
  isDisabled = false,
  value,
  placeholder,
  ...rest
}: PickerFieldProps) {
  return (
    <Field
      label={label}
      help={help}
      error={error}
      icon={icon}
      size={size}
      trailingIcon="arrow_drop_down"
    >
      {({ id, labelId, className, description }) => (
        <button
          type="button"
          {...rest}
          id={id}
          aria-describedby={description["aria-describedby"]}
          // A button cannot be aria-invalid. A form finds it with this.
          data-invalid={error ? true : undefined}
          // A label alone would hide the value from screen readers.
          aria-labelledby={`${labelId} ${id}`}
          disabled={isDisabled}
          className={`${className} pressable data-invalid:border-status-over ${value ? "" : "font-normal text-text-muted"}`}
        >
          {/* A button itself cuts its text only at its edge, under the arrow. */}
          <span className="block truncate">{value || placeholder}</span>
        </button>
      )}
    </Field>
  );
}
