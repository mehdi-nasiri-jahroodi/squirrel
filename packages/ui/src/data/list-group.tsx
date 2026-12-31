import type { ReactNode } from "react";

export type ListGroupProps = {
  // "rows" takes ListRow and is a list for screen readers. "fields" takes the fields of a form.
  kind?: "rows" | "fields";
  children: ReactNode;
};

export function ListGroup({ kind = "rows", children }: ListGroupProps) {
  if (kind === "fields") return <div className="joined-group">{children}</div>;
  return (
    // Safari forgets that a list without dots is a list, unless the role says so.
    <ul role="list" className="joined-group">
      {children}
    </ul>
  );
}
