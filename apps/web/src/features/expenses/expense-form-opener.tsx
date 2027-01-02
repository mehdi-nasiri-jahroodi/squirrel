import type { Me } from "@squirrel/api-client";
import { createContext, type ReactNode, use, useState } from "react";
import { ExpenseForm } from "./expense-form";

const OpenerContext = createContext<(() => void) | null>(null);

// Opens the form for a new expense, from any page of a home.
export function useOpenExpenseForm() {
  const openForm = use(OpenerContext);
  if (!openForm) throw new Error("useOpenExpenseForm needs an ExpenseFormOpener around it");
  return openForm;
}

type ExpenseFormOpenerProps = {
  home: Me["households"][number];
  // The bars and the page. The bars are another feature, so they get the function from outside.
  children: (openForm: () => void) => ReactNode;
};

// Around the bars and every page of a home, so the form stays open when the page behind it changes.
export function ExpenseFormOpener({ home, children }: ExpenseFormOpenerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const openForm = () => setIsOpen(true);

  return (
    <OpenerContext value={openForm}>
      {children(openForm)}
      <ExpenseForm home={home} isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </OpenerContext>
  );
}
