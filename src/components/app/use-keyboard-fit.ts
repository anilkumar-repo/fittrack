"use client";

import { useEffect, useEffectEvent } from "react";

/**
 * Keeps a full-screen chat inside the part of the screen the keyboard leaves free. An iPhone keeps the page at full
 * height behind the keyboard and pushes it up, so the chat follows the visible part instead (CSS: --vv-top, --vv-h,
 * html.kb-open). `onFit` runs right after the size changed, before the next picture is drawn.
 */
export function useKeyboardFit(onFit: () => void) {
  const fitted = useEffectEvent(onFit);
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const root = document.documentElement;
    let height = 0;
    const fit = () => {
      // Some browsers let people zoom anyway: the visible part shrinks too, but no keyboard opened.
      if (view.scale > 1.01) return;
      // Small phones use CSS zoom (globals.css), and screen pixels must be turned into the page's own.
      const zoom = Number(getComputedStyle(root).getPropertyValue("zoom")) || 1;
      const open = window.innerHeight - view.height > 120;
      root.classList.toggle("kb-open", open);
      root.style.setProperty("--vv-h", `${view.height / zoom}px`);
      root.style.setProperty("--vv-top", `${view.offsetTop / zoom}px`);
      if (!open && window.scrollY) window.scrollTo(0, 0);
      if (height && height !== view.height) fitted();
      height = view.height;
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => {
      view.removeEventListener("resize", fit);
      view.removeEventListener("scroll", fit);
      root.classList.remove("kb-open");
      root.style.removeProperty("--vv-h");
      root.style.removeProperty("--vv-top");
    };
  }, []);
}
