import { Chip, IconButton, Menu, PickerField, Popover } from "@squirrel/ui";
import { useState } from "react";

export function Popovers() {
  const [isOpen, setIsOpen] = useState(false);
  const [day, setDay] = useState("Today");

  return (
    <div className="w-56">
      <Popover
        label="Choose a day"
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        trigger={<PickerField label="Day" icon="calendar_today" value={day} />}
      >
        <div className="flex gap-2">
          {["Yesterday", "Today"].map((name) => (
            <Chip
              key={name}
              isChosen={name === day}
              onClick={() => {
                setDay(name);
                setIsOpen(false);
              }}
            >
              {name}
            </Chip>
          ))}
        </div>
      </Popover>
    </div>
  );
}

export function Menus() {
  const [payer, setPayer] = useState("Everyone");
  const [lastAction, setLastAction] = useState("nothing");

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Menu
        trigger={<Chip trailingIcon="arrow_drop_down">Who paid: {payer}</Chip>}
        options={["Everyone", "Alex", "Sam"].map((name) => ({
          label: name,
          isChosen: name === payer,
          onSelect: () => setPayer(name),
        }))}
      />
      <Menu
        trigger={<IconButton icon="person" label="Profile" variant="neutral" />}
        options={[
          { label: "Settings", icon: "settings", onSelect: () => setLastAction("Settings") },
          { label: "Sign out", icon: "logout", onSelect: () => setLastAction("Sign out") },
        ]}
      />
      <output>Last chosen: {lastAction}</output>
    </div>
  );
}
