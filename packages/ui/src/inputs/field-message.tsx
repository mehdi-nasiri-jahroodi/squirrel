import { Icon } from "../icons/icon";

export type FieldMessageProps = {
  id: string;
  help?: string | undefined;
  error?: string | undefined;
};

// The error takes the place of the help text, so the form does not jump more than needed.
export function FieldMessage({ id, help, error }: FieldMessageProps) {
  if (error) {
    return (
      <p id={id} className="flex items-center gap-1.5 px-1 text-sm text-status-over">
        <Icon name="error" size={20} />
        {error}
      </p>
    );
  }
  if (!help) return null;
  return (
    <p id={id} className="px-1 text-sm text-text-muted">
      {help}
    </p>
  );
}
