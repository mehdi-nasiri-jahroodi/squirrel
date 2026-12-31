import {
  BottomSheet,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  Dialog,
  FullScreenPanel,
  IconButton,
  Menu,
  OptionGrid,
  PickerField,
  Popover,
} from "@squirrel/ui";
import { useState } from "react";
import { AddExpenseExample } from "./add-expense-example";
import { CATEGORIES, type Category } from "./examples";
import { Example } from "./example";
import { Section } from "./section";

const TIME_ZONES = Array.from({ length: 40 }, (_, index) => ({
  value: `${index}`,
  label: `Time zone ${index + 1}`,
}));

function Cards() {
  return (
    <Example name="Card">
      <div className="grid items-start gap-3 md:grid-cols-3">
        <Card variant="brand">Left this month</Card>
        <Card variant="tint">Savings target</Card>
        <Card>Report total</Card>
      </div>
    </Example>
  );
}

function Panels() {
  const [open, setOpen] = useState<"dialog" | "sheet" | "tall" | "full" | "none">("none");
  const [category, setCategory] = useState<Category | "">("");
  const [zone, setZone] = useState("");
  const close = () => setOpen("none");

  return (
    <Example name="Dialog, BottomSheet, FullScreenPanel">
      <div className="flex flex-wrap gap-3">
        <Button variant="tonal" onClick={() => setOpen("dialog")}>
          Dialog
        </Button>
        <Button variant="tonal" onClick={() => setOpen("sheet")}>
          Sheet
        </Button>
        <Button variant="tonal" onClick={() => setOpen("tall")}>
          Tall sheet
        </Button>
        <Button variant="tonal" onClick={() => setOpen("full")}>
          Full screen
        </Button>
      </div>
      <Dialog
        isOpen={open === "dialog"}
        onClose={close}
        title="Invite Sam"
        description="Send this link in any messaging app."
        actions={
          <Button size="large" onClick={close}>
            Share link
          </Button>
        }
      />
      <BottomSheet isOpen={open === "sheet"} onClose={close} title="Choose a category">
        <OptionGrid
          label="All categories"
          value={category}
          onChange={(chosen) => {
            setCategory(chosen);
            close();
          }}
          options={CATEGORIES}
        />
      </BottomSheet>
      <BottomSheet isOpen={open === "tall"} onClose={close} title="Choose a time zone" isTall>
        <OptionGrid label="All time zones" value={zone} onChange={setZone} options={TIME_ZONES} />
      </BottomSheet>
      <FullScreenPanel
        isOpen={open === "full"}
        onClose={close}
        title="Budgets"
        actions={
          <Button size="large" onClick={close}>
            Save budgets
          </Button>
        }
      >
        The button stays at the bottom.
      </FullScreenPanel>
    </Example>
  );
}

function Confirmations() {
  const [open, setOpen] = useState<"normal" | "destructive" | "none">("none");
  const close = () => setOpen("none");

  return (
    <Example name="ConfirmDialog">
      <div className="flex flex-wrap gap-3">
        <Button variant="tonal" onClick={() => setOpen("normal")}>
          Ask
        </Button>
        <Button variant="tonal" onClick={() => setOpen("destructive")}>
          Ask before ending
        </Button>
      </div>
      <ConfirmDialog
        isOpen={open === "normal"}
        onClose={close}
        onConfirm={close}
        title="Change two months?"
        description="April and May 2027 get the new amount."
        confirmLabel="Change"
      />
      <ConfirmDialog
        isOpen={open === "destructive"}
        onClose={close}
        onConfirm={close}
        isDestructive
        title="Cancel this invite?"
        description="The link stops working. You can invite Sam again later."
        confirmLabel="Cancel invite"
        cancelLabel="Keep it"
      />
    </Example>
  );
}

function Floating() {
  const [isOpen, setIsOpen] = useState(false);
  const [day, setDay] = useState("Today");
  const [payer, setPayer] = useState("Everyone");
  const [lastAction, setLastAction] = useState("nothing");

  return (
    <Example name="Popover, Menu">
      <div className="flex flex-wrap items-center gap-3">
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
    </Example>
  );
}

export function OverlaySection() {
  return (
    <Section
      title="Surfaces and overlays"
      note="Close them with their button, a tap outside, Escape or the back button."
    >
      <Cards />
      <AddExpenseExample />
      <Panels />
      <Confirmations />
      <Floating />
    </Section>
  );
}
