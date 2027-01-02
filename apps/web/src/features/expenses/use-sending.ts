import { UnclearSaveError } from "@squirrel/api-client";
import { useEffect, useRef, useState } from "react";

// False as soon as the form was closed, also while it is still sending.
function useIsStillOpen(isOpen: boolean) {
  const isStillOpen = useRef(false);
  useEffect(() => {
    isStillOpen.current = isOpen;
    return () => {
      isStillOpen.current = false;
    };
  }, [isOpen]);
  return isStillOpen;
}

// What an open form is sending, and what it sent without a clear answer. In both cases nothing in
// the form may be changed, because it may be saved already.
export function useSending<Sent>(isOpen: boolean) {
  const [sending, setSending] = useState<Sent | null>(null);
  const [unclear, setUnclear] = useState<Sent | null>(null);
  const isStillOpen = useIsStillOpen(isOpen);

  // Stays locked after success: a form that disappears must not take another tap.
  async function send<Answer>(sent: Sent, request: () => Promise<Answer>) {
    setSending(sent);
    try {
      return await request();
    } catch (cause) {
      if (isStillOpen.current) {
        setSending(null);
        setUnclear(cause instanceof UnclearSaveError ? sent : null);
      }
      throw cause;
    }
  }

  return {
    sending,
    unclear,
    isLocked: sending !== null || unclear !== null,
    isStillOpen,
    send,
    unlock: () => {
      setSending(null);
      setUnclear(null);
    },
  };
}
