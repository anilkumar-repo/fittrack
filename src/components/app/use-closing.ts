"use client";

import { useCallback, useState } from "react";

/**
 * Closing with motion (2026-12-01): `close()` sets `closing` (the sheet or player plays its exit: slide down, backdrop
 * fades) and calls `onClose` once it has finished. Reduced motion closes straight away.
 */
export function useClosing<A extends unknown[]>(onClose: (...args: A) => void, ms = 280): [boolean, (...args: A) => void] {
  const [closing, setClosing] = useState(false);
  const close = useCallback((...args: A) => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onClose(...args); return; }
    setClosing(true);
    window.setTimeout(() => onClose(...args), ms);
  }, [onClose, ms]);
  return [closing, close];
}
