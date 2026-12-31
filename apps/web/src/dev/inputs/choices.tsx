import { Chip, FieldGroup, OptionGrid, RadioGroup, Switch } from "@squirrel/ui";
import { useState } from "react";
import { CATEGORIES, type Category, MEMBERS } from "../sample-data";

const CHANGES = [
  { value: "next", label: "Next month", detail: "May 2027" },
  { value: "this", label: "This month", detail: "April 2027" },
  { value: "other", label: "Another month", help: "Earlier or later" },
] as const;

export function OptionGrids() {
  const [category, setCategory] = useState<Category | "">("");

  return (
    <OptionGrid
      label="All categories"
      value={category}
      onChange={setCategory}
      options={CATEGORIES}
    />
  );
}

export function FieldGroups() {
  const [chosen, setChosen] = useState("");

  return (
    <FieldGroup label="Who took part?" error={chosen ? undefined : "This is needed."}>
      <div className="flex gap-2">
        {MEMBERS.map(({ value, label }) => (
          <Chip key={value} isChosen={value === chosen} onClick={() => setChosen(value)}>
            {label}
          </Chip>
        ))}
      </div>
    </FieldGroup>
  );
}

export function RadioGroups() {
  const [change, setChange] = useState<(typeof CHANGES)[number]["value"]>("next");

  return (
    // In a form, as in the app: Radix adds hidden inputs there.
    <form>
      <RadioGroup
        label="When does it change?"
        value={change}
        onChange={setChange}
        options={CHANGES}
      />
    </form>
  );
}

export function Switches() {
  const [isRefund, setIsRefund] = useState(false);

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Switch label="Refund" icon="undo" isOn={isRefund} onChange={setIsRefund} />
      <Switch label="Disabled" isOn isDisabled onChange={() => {}} />
    </div>
  );
}
