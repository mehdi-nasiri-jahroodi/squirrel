import { OptionGrid, RadioGroup, Switch } from "@squirrel/ui";
import { useState } from "react";
import { Example } from "./example";
import { Section } from "./section";

const CATEGORIES = [
  { value: "groceries", label: "Groceries", icon: "shopping_cart" },
  { value: "dining", label: "Dining out", icon: "restaurant" },
  { value: "shopping", label: "Shopping", icon: "shopping_bag" },
  { value: "car", label: "Car", icon: "directions_car" },
  { value: "other", label: "Other", icon: "more_horiz" },
] as const;

const CHANGES = [
  { value: "next", label: "Next month", detail: "May 2027" },
  { value: "this", label: "This month", detail: "April 2027" },
  { value: "other", label: "Another month", help: "Earlier or later" },
] as const;

export function ChoiceSection() {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]["value"] | "">("");
  const [change, setChange] = useState<(typeof CHANGES)[number]["value"]>("next");
  const [isRefund, setIsRefund] = useState(false);

  return (
    <Section title="Choices" note="The arrow keys move inside a group.">
      <Example name="OptionGrid">
        <OptionGrid
          label="All categories"
          value={category}
          onChange={setCategory}
          options={CATEGORIES}
        />
      </Example>
      <Example name="RadioGroup">
        <RadioGroup
          label="When does it change?"
          value={change}
          onChange={setChange}
          options={CHANGES}
        />
      </Example>
      <Example name="Switch">
        <div className="grid gap-3 md:grid-cols-2">
          <Switch label="Refund" icon="undo" isOn={isRefund} onChange={setIsRefund} />
          <Switch label="Disabled" isOn isDisabled onChange={() => {}} />
        </div>
      </Example>
    </Section>
  );
}
