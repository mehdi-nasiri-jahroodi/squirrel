import type { ReactNode } from "react";

type ExampleProps = { name: string; children: ReactNode };

export function Example({ name, children }: ExampleProps) {
  return (
    <div className="grid content-start gap-3">
      <h3 className="text-lg font-bold">{name}</h3>
      {children}
    </div>
  );
}
