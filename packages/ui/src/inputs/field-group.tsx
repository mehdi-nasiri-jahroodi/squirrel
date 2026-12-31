import { type ReactNode, useId } from "react";
import { FieldMessage } from "./field-message";

export type FieldGroupProps = {
  // What is chosen, such as "Category". For screen readers.
  label: string;
  error?: string | undefined;
  children: ReactNode;
};

// For a choice without a field of its own, such as a row of Chips. It gives the choice an error text
// and a place for the focus.
export function FieldGroup({ label, error, children }: FieldGroupProps) {
  const messageId = useId();

  return (
    <div
      role="group"
      aria-label={label}
      aria-describedby={error ? messageId : undefined}
      data-invalid={error ? true : undefined}
      tabIndex={-1}
      className="focus-ring grid gap-1.5 rounded-md"
    >
      {children}
      <FieldMessage id={messageId} error={error} />
    </div>
  );
}
