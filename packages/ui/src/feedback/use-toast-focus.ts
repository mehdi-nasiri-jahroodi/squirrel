import { useCallback, useEffect, useRef } from "react";

// Lets the keyboard reach a message and brings the focus back when the message leaves.
export function useToastFocus() {
  const region = useRef<HTMLDivElement>(null);
  const cameFrom = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const isInRegion = (target: EventTarget | null) =>
      target instanceof Node && region.current?.contains(target) === true;

    // An open dialog listens on the document and pulls back every focus that leaves it. A move to
    // the message stops here, so the dialog does not hear of it. A move back is not stopped.
    const letIn = (event: FocusEvent) => {
      if (!isInRegion(event.target)) return;
      event.stopPropagation();
      const { relatedTarget } = event;
      if (relatedTarget instanceof HTMLElement && !isInRegion(relatedTarget)) {
        cameFrom.current = relatedTarget;
      }
    };
    const letOut = (event: FocusEvent) => {
      if (isInRegion(event.relatedTarget)) event.stopPropagation();
    };

    document.body.addEventListener("focusin", letIn);
    document.body.addEventListener("focusout", letOut);
    return () => {
      document.body.removeEventListener("focusin", letIn);
      document.body.removeEventListener("focusout", letOut);
    };
  }, []);

  const returnFocus = useCallback(() => {
    if (region.current?.contains(document.activeElement)) cameFrom.current?.focus();
  }, []);

  return { region, returnFocus };
}
