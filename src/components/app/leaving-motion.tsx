"use client";

import { useEffect } from "react";
import { feelOn } from "@/lib/feel";

/** Sheets and windows that React removes in one frame. Those with their own closing animation (is-closing) are left alone. */
const LEAVES = ".modal-backdrop, .avatar-sheet-backdrop, .missed-backdrop, .celebrate-backdrop, .tour-backdrop, .gate-backdrop, .player-backdrop, .rozi-drawer, .settings-sheet";
const EASE = "cubic-bezier(.4, 0, .6, 1)";

/**
 * Closing motion for every sheet, from one place (2026-12-03). When React has removed a sheet, the same element is shown
 * once more, untouchable and silent for screen readers, slides away, and is gone in a quarter of a second. It sits next
 * to <body>, so page rules such as body:has(.settings-sheet) already see the new page.
 * Nothing happens with reduced motion or with Settings → Feel → Page motion off.
 */
export function LeavingMotion() {
  useEffect(() => {
    // An element forgets its scroll position when it is removed; so does the page when the next one opens.
    const scrolled = new WeakMap<Element, number>();
    let pageY = window.scrollY;
    let poppedAt = -1000;
    const onScroll = (event: Event) => {
      if (event.target instanceof Element) scrolled.set(event.target, event.target.scrollTop);
      else if (!document.documentElement.classList.contains("scroll-locked")) pageY = window.scrollY;
    };
    // The iPhone's back swipe already moves the page itself.
    const onPop = () => { poppedAt = performance.now(); };

    function leave(node: HTMLElement) {
      const phone = window.matchMedia("(max-width: 700px)").matches;
      const settings = node.matches(".settings-sheet");
      const list = document.querySelector<HTMLElement>(".settings-sheet");
      if (settings && (!phone || performance.now() - poppedAt < 500 || (list && !node.matches(".settings-detail")))) return;
      if (settings && list) list.style.animation = "none"; // back to the list: it was there all along

      const stage = document.createElement("div");
      stage.className = `sheet-leaving ${settings ? "sheet-leaving-page" : ""}`;
      stage.inert = true;
      stage.setAttribute("aria-hidden", "true");
      const { font, color } = getComputedStyle(document.body);
      Object.assign(stage.style, { font, color });
      stage.append(node);
      document.documentElement.append(stage);
      if (settings) stage.scrollTop = pageY;
      for (const element of node.querySelectorAll("*")) { const top = scrolled.get(element); if (top) element.scrollTop = top; }

      const options: KeyframeAnimationOptions = { duration: 260, easing: EASE, fill: "forwards" };
      if (settings) node.animate({ transform: list ? "translateX(100%)" : `translateY(${window.innerHeight}px)` }, options);
      else {
        // Only the dimming fades: a see-through sheet would mix its text with the page.
        node.animate({ backgroundColor: "transparent", backdropFilter: "blur(0px)" }, options);
        const sheet = node.matches(".rozi-drawer") ? node.querySelector<HTMLElement>(".rozi-history") : node.querySelector<HTMLElement>(":scope > section, :scope > div, :scope > article, :scope > form");
        // Already pulled down with a finger: only the dimming is left to fade.
        if (sheet && !sheet.style.transform.includes("110%")) {
          const bottom = phone && sheet.getBoundingClientRect().bottom >= window.innerHeight - 4;
          sheet.animate(node.matches(".rozi-drawer") ? { transform: "translateX(-100%)" } : bottom ? { transform: "translateY(100%)" } : { transform: "scale(.96)", opacity: 0 }, options);
        }
      }
      window.setTimeout(() => stage.remove(), 270);
    }

    const watcher = new MutationObserver((changes) => {
      if (!feelOn("motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      for (const change of changes) for (const node of change.removedNodes) {
        if (node instanceof HTMLElement && !node.isConnected && node.matches(LEAVES) && !node.matches(".is-closing")) leave(node);
      }
    });
    watcher.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("popstate", onPop);
    return () => {
      watcher.disconnect();
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  return null;
}
