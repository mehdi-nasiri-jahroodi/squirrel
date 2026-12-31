import { useEffect, useRef, useState } from "react";

// Gives every opening of a form its own number. Used as the key of the form, each opening starts
// empty. A save that ends late closes only its own form, not a newer one.
export function useOpening(isOpen: boolean, onClose: () => void) {
  const [wasOpen, setWasOpen] = useState(isOpen);
  const [opening, setOpening] = useState(0);
  const latest = useRef(opening);

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) setOpening(opening + 1);
  }
  useEffect(() => {
    latest.current = opening;
  }, [opening]);

  const close = () => {
    if (latest.current === opening) onClose();
  };
  return { opening, close };
}
