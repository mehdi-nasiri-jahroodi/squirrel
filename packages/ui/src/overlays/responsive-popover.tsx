import { Slot } from "radix-ui";
import type { ReactElement, ReactNode } from "react";
import { BottomSheet } from "./bottom-sheet";
import { Popover } from "./popover";
import { useIsPhone } from "./use-is-phone";

export type ResponsivePopoverProps = {
  title: string;
  // One of our buttons, or the title of a PageHeader.
  trigger: ReactElement;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
};

// Beside its button on the web, and a sheet on a phone. For a short list or a calendar.
export function ResponsivePopover({
  title,
  trigger,
  isOpen,
  onOpenChange,
  children,
}: ResponsivePopoverProps) {
  const isPhone = useIsPhone();

  if (!isPhone) {
    return (
      <Popover label={title} trigger={trigger} isOpen={isOpen} onOpenChange={onOpenChange}>
        <div className="grid w-80 max-w-full gap-2">
          <p className="px-1 text-sm text-text-muted">{title}</p>
          {children}
        </div>
      </Popover>
    );
  }
  return (
    <>
      <Slot.Root aria-haspopup="dialog" aria-expanded={isOpen} onClick={() => onOpenChange(true)}>
        {trigger}
      </Slot.Root>
      <BottomSheet title={title} isOpen={isOpen} onClose={() => onOpenChange(false)}>
        {children}
      </BottomSheet>
    </>
  );
}
