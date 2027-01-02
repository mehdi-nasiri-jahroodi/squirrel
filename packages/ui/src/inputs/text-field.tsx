import { useTranslation } from "@squirrel/i18n";
import { type ComponentProps, useState } from "react";
import { IconButton } from "../actions/icon-button";
import { Field, type FieldBasics } from "./field";

export type TextFieldProps = FieldBasics &
  Pick<ComponentProps<"input">, "name" | "placeholder" | "maxLength" | "required" | "autoFocus"> & {
    value: string;
    onChange: (value: string) => void;
    onBlur?: () => void;
    // Lets the browser or a password manager offer a known value, such as "name".
    autoComplete?: string;
  } & (
    | { kind?: "text" | "email" | "password"; isMultiline?: false }
    // Several lines; the field grows with its text.
    | { kind?: "text"; isMultiline: boolean }
  );

export function TextField({
  label,
  help,
  error,
  icon,
  size,
  isDisabled,
  kind = "text",
  isMultiline = false,
  onChange,
  ...rest
}: TextFieldProps) {
  const { t } = useTranslation();
  const [isShown, setIsShown] = useState(false);
  const isPassword = kind === "password";

  return (
    <Field
      label={label}
      help={help}
      error={error}
      icon={icon}
      size={size}
      trailingAction={
        isPassword && (
          <IconButton
            icon={isShown ? "visibility_off" : "visibility"}
            label={t(isShown ? "ui.hide.action" : "ui.show.action", { title: label })}
            disabled={isDisabled}
            onClick={() => setIsShown(!isShown)}
          />
        )
      }
    >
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
            type={isPassword && isShown ? "text" : kind}
            onChange={(event) => onChange(event.target.value)}
            className={className}
          />
        );
      }}
    </Field>
  );
}
