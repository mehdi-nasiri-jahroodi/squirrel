import {
  BottomSheet,
  Button,
  ConfirmDialog,
  Dialog,
  FullScreenPanel,
  OptionGrid,
} from "@squirrel/ui";
import { useState } from "react";
import { CATEGORIES, type Category } from "../sample-data";

const TIME_ZONES = Array.from({ length: 40 }, (_, index) => ({
  value: `${index}`,
  label: `Time zone ${index + 1}`,
}));

export function Dialogs() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div>
      <Button variant="tonal" onClick={() => setIsOpen(true)}>
        Dialog
      </Button>
      <Dialog
        isOpen={isOpen}
        onClose={close}
        title="Invite Sam"
        description="Send this link in any messaging app."
        actions={
          <Button size="large" onClick={close}>
            Share link
          </Button>
        }
      />
    </div>
  );
}

export function BottomSheets() {
  const [open, setOpen] = useState<"content" | "tall" | "none">("none");
  const [category, setCategory] = useState<Category | "">("");
  const [zone, setZone] = useState("");
  const close = () => setOpen("none");

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="tonal" onClick={() => setOpen("content")}>
        Sheet
      </Button>
      <Button variant="tonal" onClick={() => setOpen("tall")}>
        Tall sheet
      </Button>
      <BottomSheet isOpen={open === "content"} onClose={close} title="Choose a category">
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
    </div>
  );
}

export function FullScreenPanels() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div>
      <Button variant="tonal" onClick={() => setIsOpen(true)}>
        Full screen
      </Button>
      <FullScreenPanel
        isOpen={isOpen}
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
    </div>
  );
}

export function ConfirmDialogs() {
  const [open, setOpen] = useState<"normal" | "destructive" | "none">("none");
  const close = () => setOpen("none");

  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="tonal" onClick={() => setOpen("normal")}>
        Ask
      </Button>
      <Button variant="tonal" onClick={() => setOpen("destructive")}>
        Ask before ending
      </Button>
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
    </div>
  );
}
