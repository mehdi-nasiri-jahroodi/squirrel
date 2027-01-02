import { useTranslation } from "@squirrel/i18n";
import { Toast } from "radix-ui";
import { createContext, type ReactNode, use, useCallback, useState } from "react";
import { Icon } from "../icons/icon";
import { useToastFocus } from "./use-toast-focus";

export type ToastMessage = {
  title: string;
  text?: string;
  action?: { label: string; onClick: () => void };
};

type ShownToast = ToastMessage & { id: number; isOpen: boolean };

const ToastContext = createContext<((message: ToastMessage) => void) | null>(null);

// Shows a short message. A new one takes the place of the one before.
export function useToast() {
  const showToast = use(ToastContext);
  if (!showToast) throw new Error("useToast needs a ToastProvider around it");
  return showToast;
}

// Once around the whole app. The time stops while the pointer or the focus is on the message.
export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [toast, setToast] = useState<ShownToast | null>(null);
  const { region, returnFocus } = useToastFocus();

  const showToast = useCallback(
    (message: ToastMessage) => {
      returnFocus();
      setToast((last) => ({ ...message, id: (last?.id ?? 0) + 1, isOpen: true }));
    },
    [returnFocus],
  );
  // With the ID, because "Undo" may show a new message before its own one closes.
  const closeToast = (id: number) => {
    returnFocus();
    setToast((last) => (last?.id === id ? { ...last, isOpen: false } : last));
  };

  return (
    <ToastContext value={showToast}>
      <Toast.Provider duration={8000} swipeDirection="down" label={t("ui.message.label")}>
        {children}
        {toast && (
          <Toast.Root
            // A new message starts its own time.
            key={toast.id}
            open={toast.isOpen}
            onOpenChange={() => closeToast(toast.id)}
            // Also usable while a dialog is open. Radix then switches it off with an inline style, so this
            // needs the "!".
            className="overlay-motion pointer-events-auto! flex items-center gap-1 rounded-lg bg-text py-3 ps-5 pe-2 text-page shadow-xl [--focus-color:var(--color-page)] [--start-y:1rem]"
          >
            <div className="grid min-w-0 flex-1 gap-0.5 py-1">
              <Toast.Title className="font-bold wrap-anywhere">{toast.title}</Toast.Title>
              {toast.text && (
                <Toast.Description className="text-sm wrap-anywhere opacity-80">
                  {toast.text}
                </Toast.Description>
              )}
            </div>
            {toast.action && (
              <Toast.Action
                altText={toast.action.label}
                // A second tap can still reach a message that is already leaving.
                onClick={() => toast.isOpen && toast.action?.onClick()}
                className="pressable focus-ring min-h-11 shrink-0 rounded-md px-3 font-bold"
              >
                {toast.action.label}
              </Toast.Action>
            )}
            <Toast.Close
              aria-label={t("ui.hide.action", { title: toast.title })}
              className="pressable focus-ring grid size-11 shrink-0 place-items-center rounded-full"
            >
              <Icon name="close" />
            </Toast.Close>
          </Toast.Root>
        )}
        <div ref={region}>
          {/* On a phone above the navigation bar, on the web in the corner, beside an open dialog. */}
          <Toast.Viewport
            label={t("ui.messages.label")}
            className="fixed inset-x-4 bottom-28 z-60 mx-auto max-w-md outline-none md:inset-s-6 md:inset-e-auto md:bottom-6 md:mx-0 md:w-80"
          />
        </div>
      </Toast.Provider>
    </ToastContext>
  );
}
