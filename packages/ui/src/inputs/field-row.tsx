import type { ReactNode } from "react";

export type FieldRowProps = { children: ReactNode };

// Two or three short fields of a ListGroup, beside each other in a wide window. They leave out their
// icons there, so the values have room.
export function FieldRow({ children }: FieldRowProps) {
  return (
    <div data-field-row className="joined-row">
      {children}
    </div>
  );
}
