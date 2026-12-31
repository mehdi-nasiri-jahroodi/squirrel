import { Button, ResponsiveOverlay } from "@squirrel/ui";
import { useState } from "react";

export function ResponsiveOverlays() {
  const [isOpen, setIsOpen] = useState(false);
  const close = () => setIsOpen(false);

  return (
    <div>
      <Button variant="tonal" onClick={() => setIsOpen(true)}>
        Dialog or full screen
      </Button>
      <ResponsiveOverlay
        isOpen={isOpen}
        onClose={close}
        title="Edit budgets"
        actions={
          <Button size="large" onClick={close}>
            Done
          </Button>
        }
      >
        Make the window narrow while this is open.
      </ResponsiveOverlay>
    </div>
  );
}
