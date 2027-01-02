import type { Me } from "@squirrel/api-client";
import type { Expense } from "@squirrel/schemas";
import { createContext, type ReactNode, use, useState } from "react";
import { ExpenseForm, type ExpenseFormPurpose } from "./expense-form";

type Opener = {
  addExpense: () => void;
  changeExpense: (expense: Expense) => void;
};

const OpenerContext = createContext<Opener | null>(null);

// Opens the form for a new or an existing expense, from any page of a home.
export function useOpenExpenseForm() {
  const opener = use(OpenerContext);
  if (!opener) throw new Error("useOpenExpenseForm needs an ExpenseFormOpener around it");
  return opener;
}

type ExpenseFormOpenerProps = {
  home: Me["households"][number];
  // The bars and the page. The bars are another feature, so they get the function from outside.
  children: (addExpense: () => void) => ReactNode;
};

// Around the bars and every page of a home, so the form stays open when the page behind it changes.
export function ExpenseFormOpener({ home, children }: ExpenseFormOpenerProps) {
  const [purpose, setPurpose] = useState<ExpenseFormPurpose>({ kind: "add" });
  const [isOpen, setIsOpen] = useState(false);

  function open(next: ExpenseFormPurpose) {
    setPurpose(next);
    setIsOpen(true);
  }
  const opener: Opener = {
    addExpense: () => open({ kind: "add" }),
    changeExpense: (expense) => open({ kind: "change", expense }),
  };

  return (
    <OpenerContext value={opener}>
      {children(opener.addExpense)}
      <ExpenseForm
        home={home}
        purpose={purpose}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onRefund={(expense) => open({ kind: "refund", expense })}
      />
    </OpenerContext>
  );
}
