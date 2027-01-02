import { type ReactNode, useId } from "react";
import { Icon } from "../icons/icon";
import type { IconName } from "../icons/icon-list";
import { FieldMessage } from "./field-message";

// What every field takes. The shared form setup of the app fills these in.
export type FieldBasics = {
  label: string;
  help?: string | undefined;
  error?: string | undefined;
  icon?: IconName | undefined;
  isDisabled?: boolean | undefined;
};

export type FieldControl = {
  id: string;
  labelId: string;
  className: string;
  description: { "aria-describedby": string | undefined; "aria-invalid": true | undefined };
};

type FieldProps = Omit<FieldBasics, "isDisabled"> & {
  // The arrow of a field that opens something.
  trailingIcon?: IconName;
  // A button at the end, such as showing a password.
  trailingAction?: ReactNode;
  children: (control: FieldControl) => ReactNode;
};

// The control fills the whole surface and lies under the label, so a tap anywhere reaches it.
const CONTROL_CLASSES =
  "focus-ring block min-h-16 transition-colors w-full joined-corners border-2 border-transparent bg-surface pt-7 pb-2 text-start font-medium text-text placeholder:font-normal placeholder:text-text-muted aria-invalid:border-status-over disabled:cursor-not-allowed disabled:text-text-muted";

export function Field({
  label,
  help,
  error,
  icon,
  trailingIcon,
  trailingAction,
  children,
}: FieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;
  const start = icon ? "ps-13 md:in-data-field-row:ps-4" : "ps-4";
  const end = trailingIcon || trailingAction ? "pe-13" : "pe-4";

  return (
    <div className="grid grid-cols-1 content-start gap-1.5">
      <div className="relative text-text in-disabled:text-text-muted">
        {children({
          id,
          labelId,
          className: `${CONTROL_CLASSES} ${start} ${end}`,
          description: {
            "aria-describedby": help || error ? messageId : undefined,
            "aria-invalid": error ? true : undefined,
          },
        })}
        <label
          id={labelId}
          htmlFor={id}
          className={`pointer-events-none absolute inset-x-0 top-2.5 truncate border-x-2 border-transparent text-sm text-text-muted ${start} ${end}`}
        >
          {label}
        </label>
        {icon && (
          <span className="pointer-events-none absolute inset-s-4 top-5 md:in-data-field-row:hidden">
            <Icon name={icon} />
          </span>
        )}
        {trailingIcon && (
          <span className="pointer-events-none absolute inset-e-4 top-5">
            <Icon name={trailingIcon} />
          </span>
        )}
        {trailingAction && <span className="absolute inset-e-1 top-2">{trailingAction}</span>}
      </div>
      <FieldMessage id={messageId} help={help} error={error} />
    </div>
  );
}
