import { AmountInput, PickerField, SearchField, Select, TextField } from "@squirrel/ui";
import { useState } from "react";
import { Example } from "./example";
import { Section } from "./section";

const MEMBERS = [
  { value: "alex", label: "Alex" },
  { value: "sam", label: "Sam" },
  { value: "mia", label: "Mia" },
] as const;

type Member = (typeof MEMBERS)[number]["value"];

function TextFields() {
  const [name, setName] = useState("Our home");
  const [shop, setShop] = useState("");
  const [note, setNote] = useState("");

  return (
    <Example name="TextField">
      <div className="grid gap-3 md:grid-cols-2">
        <TextField
          label="Home name"
          value={name}
          onChange={setName}
          error={name ? undefined : "Enter a name"}
        />
        <TextField
          label="Shop"
          icon="edit_note"
          placeholder="Supermarket"
          help="Optional"
          value={shop}
          onChange={setShop}
        />
        <TextField label="Note" isMultiline value={note} onChange={setNote} />
        <TextField label="Disabled" isDisabled value="Cannot be changed" onChange={() => {}} />
      </div>
    </Example>
  );
}

function AmountInputs() {
  const [amount, setAmount] = useState("34.20");
  const [budget, setBudget] = useState("400");

  return (
    <Example name="AmountInput">
      <AmountInput
        label="Amount"
        currencySymbol="€"
        value={amount}
        onChange={setAmount}
        help="€900 now"
        error={amount.includes("-") ? "Enter an amount without a minus" : undefined}
      />
      <div className="flex items-center justify-between gap-4">
        Groceries
        <div className="w-32">
          <AmountInput
            size="small"
            label="Budget for Groceries"
            currencySymbol="€"
            value={budget}
            onChange={setBudget}
          />
        </div>
      </div>
    </Example>
  );
}

export function FieldSection() {
  const [search, setSearch] = useState("");
  const [member, setMember] = useState<Member>("alex");
  const [owner, setOwner] = useState<Member | "">("");

  return (
    <Section
      title="Fields"
      note="Empty the home name, or type a minus in the amount, for an error."
    >
      <TextFields />
      <AmountInputs />
      <Example name="SearchField">
        <SearchField label="Search expenses" value={search} onChange={setSearch} />
      </Example>
      <Example name="Select">
        <div className="grid gap-3 md:grid-cols-3">
          <Select label="Paid by" value={member} onChange={setMember} options={MEMBERS} />
          <Select
            label="For whom"
            placeholder="Choose"
            value={owner}
            onChange={setOwner}
            options={MEMBERS}
            error={owner ? undefined : "Choose a person"}
          />
          <Select label="Not now" isDisabled value="sam" onChange={() => {}} options={MEMBERS} />
        </div>
      </Example>
      <Example name="PickerField">
        <div className="grid gap-3 md:grid-cols-3">
          <PickerField label="Date" icon="calendar_today" value="Today" />
          <PickerField label="Starts" value="January 2027" error="Choose a later month" />
          <PickerField label="Ends" value="Never" isDisabled />
        </div>
      </Example>
    </Section>
  );
}
