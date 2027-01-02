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
  // "small" is for a table, whose column title names the field. Only screen readers hear its label.
  size?: "large" | "small" | undefined;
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

const CONTROL_CLASSES =
  "focus-ring block transition-colors w-full border-2 border-transparent bg-surface text-start font-medium text-text placeholder:font-normal placeholder:text-text-muted aria-invalid:border-status-over disabled:cursor-not-allowed disabled:text-text-muted";

const SIZES = {
  large: {
    // The control fills the whole surface and lies under the label, so a tap anywhere reaches it.
    control: "min-h-16 joined-corners pt-7 pb-2",
    start: "ps-4",
    end: "pe-4",
    endWithIcon: "pe-13",
    icon: "inset-e-4 top-5",
    iconSize: 24,
  },
  small: {
    control: "min-h-11 rounded-md py-1",
    start: "ps-2.5",
    end: "pe-2.5",
    endWithIcon: "pe-8",
    icon: "inset-e-2 top-3",
    iconSize: 20,
  },
} as const;

export function Field({
  label,
  help,
  error,
  icon,
  size = "large",
  trailingIcon,
  trailingAction,
  children,
}: FieldProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const messageId = `${id}-message`;
  const look = SIZES[size];
  const start = icon ? "ps-13 md:in-data-field-row:ps-4" : look.start;
  const end = trailingIcon || trailingAction ? look.endWithIcon : look.end;

  return (
    <div className="grid grid-cols-1 content-start gap-1.5">
      <div className="relative text-text in-disabled:text-text-muted">
        {children({
          id,
          labelId,
          className: `${CONTROL_CLASSES} ${look.control} ${start} ${end}`,
          description: {
            "aria-describedby": help || error ? messageId : undefined,
            "aria-invalid": error ? true : undefined,
          },
        })}
        <label
          id={labelId}
          htmlFor={id}
          className={
            size === "small"
              ? "sr-only"
              : `pointer-events-none absolute inset-x-0 top-2.5 truncate border-x-2 border-transparent text-sm text-text-muted ${start} ${end}`
          }
        >
          {label}
        </label>
        {icon && (
          <span className="pointer-events-none absolute inset-s-4 top-5 md:in-data-field-row:hidden">
            <Icon name={icon} />
          </span>
        )}
        {trailingIcon && (
          <span className={`pointer-events-none absolute ${look.icon}`}>
            <Icon name={trailingIcon} size={look.iconSize} />
          </span>
        )}
        {trailingAction && <span className="absolute inset-e-1 top-2">{trailingAction}</span>}
      </div>
      <FieldMessage id={messageId} help={help} error={error} />
    </div>
  );
}
