import { Dialog } from "radix-ui";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { OverlayHeader } from "./overlay-header";
import { useBackToClose } from "./use-back-to-close";
import { useVisibleArea } from "./use-visible-area";

// What every overlay takes. The content does not know in which one it is shown.
export type OverlayProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string | undefined;
  // Buttons that stay in view while the content scrolls.
  actions?: ReactNode;
  children?: ReactNode;
};

// The thin line shows the edge in dark, where the page and the panel have nearly the same color.
const DIALOG_CLASSES =
  "inset-x-4 inset-y-0 m-auto h-fit max-h-[calc(100dvh-2rem)] rounded-2xl border border-surface-high p-6 [--start-y:1rem] md:p-8";
const SHEET_CLASSES =
  "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-2xl border-t border-surface-high px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] [--start-opacity:1] [--start-y:100%]";

const SHAPE_CLASSES = {
  small_dialog: `${DIALOG_CLASSES} max-w-md`,
  wide_dialog: `${DIALOG_CLASSES} max-w-xl`,
  sheet: SHEET_CLASSES,
  tall_sheet: `${SHEET_CLASSES} h-[92dvh]`,
  full_screen:
    "inset-x-0 top-(--visible-top,0px) h-(--visible-height,100dvh) px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] [--start-y:2rem]",
};

export type OverlayShape = keyof typeof SHAPE_CLASSES;

// A menu that opens an overlay closes at the same moment. Its button is still there afterwards.
function findOpener() {
  const active = document.activeElement;
  const buttonId = active?.closest("[role=menu]")?.getAttribute("aria-labelledby");
  return buttonId ? document.getElementById(buttonId) : active;
}

type OverlayFrameProps = OverlayProps & {
  shape: OverlayShape;
  // A question that needs an answer: a tap outside does not close it, and its first button has the
  // focus.
  isQuestion?: boolean;
};

// The one frame behind every dialog, sheet and full screen panel. Only its classes differ, so the
// content keeps what was typed when a phone is turned and the shape changes.
export function OverlayFrame({
  shape,
  isQuestion = false,
  isOpen,
  onClose,
  title,
  description,
  actions,
  children,
}: OverlayFrameProps) {
  const panel = useRef<HTMLDivElement>(null);
  // Read here for an overlay that is created open: its field takes the focus before any effect.
  const [firstOpener] = useState(() => (isOpen ? findOpener() : null));
  const opener = useRef(firstOpener);
  const isDialog = shape === "small_dialog" || shape === "wide_dialog";
  useBackToClose(isOpen, onClose);
  useVisibleArea(isOpen && shape === "full_screen");

  // Radix gives the focus back only to a button of its own. This runs before the panel takes it.
  useLayoutEffect(() => {
    if (isOpen) opener.current ??= findOpener();
  }, [isOpen]);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(willOpen) => !willOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-motion fixed inset-0 z-50 bg-scrim" />
        <Dialog.Content
          ref={panel}
          role={isQuestion ? "alertdialog" : "dialog"}
          onInteractOutside={(event) => isQuestion && event.preventDefault()}
          onOpenAutoFocus={(event) => {
            if (isQuestion) return;
            // The panel itself, so a phone does not open its keyboard. A field with autoFocus wins.
            event.preventDefault();
            panel.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            // What was done here can have removed the button, such as the one for an invite.
            const next = opener.current?.isConnected
              ? opener.current
              : document.querySelector("main");
            if (next instanceof HTMLElement) next.focus();
            opener.current = null;
          }}
          className={`overlay-motion fixed z-50 flex flex-col gap-4 bg-page text-text outline-none ${SHAPE_CLASSES[shape]}`}
        >
          <OverlayHeader shape={shape} title={title} hasClose={!isQuestion} />
          {description && (
            <Dialog.Description
              className={`text-text-muted ${shape === "full_screen" ? "text-center" : ""}`}
            >
              {description}
            </Dialog.Description>
          )}
          {children && (
            // The extra space at the sides keeps the focus ring visible.
            <div className="-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-1">{children}</div>
          )}
          {actions && (
            <div
              className={
                isDialog ? "flex flex-wrap gap-3 *:flex-1 *:whitespace-nowrap" : "grid gap-2"
              }
            >
              {actions}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
