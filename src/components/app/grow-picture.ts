import { flushSync } from "react-dom";
import { feelOn } from "@/lib/feel";

/**
 * Opens the exercise guide so the small picture in the tapped row grows into the guide's big one (Phase 3, 2026-12-25).
 * Uses the browser's View Transitions, styled under "html.picture-grows" in globals.css. Without them, with reduced
 * motion or with "Page motion" off, the guide opens as it always did.
 */
export function growPicture(row: HTMLElement, open: () => void) {
  const picture = row.querySelector<HTMLElement>("img, svg");
  const doc = document as Document & { startViewTransition?: (update: () => void) => { finished: Promise<void>; skipTransition: () => void } };
  if (!picture || !doc.startViewTransition || !feelOn("motion") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { open(); return; }
  const root = document.documentElement;
  root.classList.add("picture-grows");
  picture.style.viewTransitionName = "move-picture";
  const done = () => { picture.style.viewTransitionName = ""; root.classList.remove("picture-grows"); };
  let opened = false;
  const motion = doc.startViewTransition(() => {
    opened = true;
    flushSync(open);
    picture.style.viewTransitionName = ""; // the guide's picture has the name now; two at once would cancel the motion
  });
  motion.finished.then(done, done);
  // A slow phone can take long to prepare the motion; the tap must never look dead, so open without it.
  window.setTimeout(() => { if (!opened) motion.skipTransition(); }, 300);
}
