import type { ComponentProps } from "react";
import { Field, type FieldBasics } from "./field";

export type TextFieldProps = FieldBasics &
  Pick<ComponentProps<"input">, "name" | "placeholder" | "maxLength" | "required"> & {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    // Lets the browser offer a known value, such as "name".
    autoComplete?: string;
    // Several lines; the field grows with its text.
    isMultiline?: boolean;
  };

export function TextField({
  label,
  help,
  error,
  icon,
  isDisabled,
  isMultiline = false,
  onChange,
  ...rest
}: TextFieldProps) {
  return (
    <Field label={label} help={help} error={error} icon={icon}>
      {({ id, className, description }) => {
        const shared = { ...rest, ...description, id, disabled: isDisabled };

        return isMultiline ? (
          <textarea
            {...shared}
            onChange={(event) => onChange(event.target.value)}
            className={`${className} field-sizing-content resize-none`}
            rows={2}
          />
        ) : (
          <input
            {...shared}
            type="text"
            onChange={(event) => onChange(event.target.value)}
            className={className}
          />
        );
      }}
    </Field>
  );
}
