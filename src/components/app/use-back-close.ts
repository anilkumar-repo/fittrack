"use client";

import { useEffect, useRef } from "react";

interface Watcher { onclose: (() => void) | null; destroy: () => void }

/** Chrome tells the page about Back (and Escape on a computer) through this; TypeScript has no type for it yet. */
export function watchesBack(): boolean {
  return "CloseWatcher" in window;
}

/**
 * The phone's Back button (2026-12-28): while `active`, Back runs `onBack` (close this sheet, go to the last question)
 * instead of leaving the page. The newest open thing gets it first. Every sheet with a `SheetGrip` already has this.
 * Android (Chrome 126+, Samsung Internet) only; iPhones have no Back button and keep their own behaviour.
 */
export function useBackClose(onBack: () => void, active = true) {
  const back = useRef(onBack);
  useEffect(() => { back.current = onBack; }, [onBack]);
  useEffect(() => {
    if (!active || !watchesBack()) return;
    const CloseWatcher = (window as unknown as { CloseWatcher: new () => Watcher }).CloseWatcher;
    let watcher: Watcher;
    // A watcher works once, so a new one is ready before the page changes (setup goes back many times).
    const watch = () => {
      watcher = new CloseWatcher();
      watcher.onclose = () => { watch(); back.current(); };
    };
    watch();
    return () => { watcher.onclose = null; watcher.destroy(); };
  }, [active]);
}
