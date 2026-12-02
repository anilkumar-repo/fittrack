"use client";

import { useEffect } from "react";
import { haptic, TAP_HAPTIC, TAP_HAPTIC_SKIP } from "@/lib/haptics";

/** One light tick for every choice, tab, switch and main button in the app (phase 1, 2026-12-02), from one place. */
export function TapHaptics() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      // Only a real tap: keyboard and scripted clicks have detail 0 or aren't trusted.
      if (!event.isTrusted || event.detail === 0 || !(event.target instanceof Element)) return;
      const control = event.target.closest(TAP_HAPTIC);
      if (control && !control.matches(":disabled, [aria-disabled='true']") && !control.closest(TAP_HAPTIC_SKIP)) haptic();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
