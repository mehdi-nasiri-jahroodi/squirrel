import { Button, Chip, IconButton, SegmentedControl } from "@squirrel/ui";
import { useState } from "react";
import { Example } from "./example";
import { Section } from "./section";

const CATEGORIES = [
  { name: "Groceries", icon: "shopping_cart" },
  { name: "Dining out", icon: "restaurant" },
  { name: "Shopping", icon: "shopping_bag" },
  { name: "Car", icon: "directions_car" },
] as const;

const KINDS = [
  { value: "income", label: "Income", icon: "south_west" },
  { value: "cost", label: "Cost", icon: "north_east" },
] as const;

function Buttons() {
  const [clicks, setClicks] = useState(0);

  return (
    <Example name="Button">
      <div className="flex flex-wrap items-center gap-3">
        <Button icon="add">Add expense</Button>
        <Button variant="tonal">Save and add another</Button>
        <Button variant="outlined">Continue with Google</Button>
        <Button variant="text">See all</Button>
        <Button disabled>Disabled</Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button isLoading onClick={() => setClicks(clicks + 1)}>
          Saving
        </Button>
        <Button variant="tonal" onClick={() => setClicks(clicks + 1)}>
          Count
        </Button>
        <output>Clicks: {clicks}</output>
      </div>
      <div className="grid items-center gap-3 md:grid-cols-2">
        <Button size="large" isFullWidth>
          Save
        </Button>
        <div className="grid justify-items-start rounded-2xl bg-brand p-6">
          <Button variant="on_brand">Add income</Button>
        </div>
      </div>
    </Example>
  );
}

function Chips() {
  const [category, setCategory] = useState("Groceries");
  const [isAdded, setIsAdded] = useState(false);
  const [hasFilter, setHasFilter] = useState(true);

  return (
    <Example name="Chip">
      <div role="group" aria-label="Category" className="flex flex-wrap gap-2">
        {CATEGORIES.map(({ name, icon }) => (
          <Chip
            key={name}
            icon={icon}
            isChosen={category === name}
            onClick={() => setCategory(name)}
          >
            {name}
          </Chip>
        ))}
        <Chip trailingIcon="arrow_drop_down">More</Chip>
      </div>
      <div className="flex flex-wrap gap-2">
        <Chip icon="add" isChosen={isAdded} onClick={() => setIsAdded(!isAdded)}>
          Clothes
        </Chip>
        {hasFilter && (
          <Chip
            trailingIcon="close"
            aria-label="Remove filter Alex"
            onClick={() => setHasFilter(false)}
          >
            Alex
          </Chip>
        )}
        <Chip disabled>Disabled</Chip>
      </div>
    </Example>
  );
}

export function ActionSection() {
  const [kind, setKind] = useState<"income" | "cost">("income");

  return (
    <Section title="Actions" note="Use the mouse and the Tab key to see hover, pressed and focus.">
      <Buttons />
      <Example name="IconButton">
        <div className="flex flex-wrap gap-3">
          <IconButton icon="close" label="Close" />
          <IconButton icon="chevron_right" label="Next month" variant="neutral" />
          <IconButton icon="add" label="Add recurring" variant="tonal" />
          <IconButton icon="add" label="Add expense" variant="filled" />
          <IconButton icon="add" label="Not available" disabled />
        </div>
      </Example>
      <Chips />
      <Example name="SegmentedControl">
        <SegmentedControl label="Kind" value={kind} onChange={setKind} options={KINDS} />
      </Example>
    </Section>
  );
}
