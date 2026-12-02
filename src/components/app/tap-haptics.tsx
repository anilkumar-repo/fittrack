"use client";

import { useEffect } from "react";
import { feelOn, subscribeFeel } from "@/lib/feel";
import { haptic, markTicked, TAP_HAPTIC, TAP_HAPTIC_SKIP, tapOverlayNeeded } from "@/lib/haptics";

/** Extra buttons that tick by themselves on Android; on iPhone their own tap has to do it. */
const OVERLAY_TOO = ".rest-bar button, .feel-try";

/**
 * One light tick for every choice, tab, switch and main button in the app (phase 1, 2026-12-02), from one place.
 * Android: a vibration. iPhone: since iOS 26.5 only the finger's own tap on a switch may tick, not a script. So each of
 * these controls gets an invisible label of a hidden switch on top: the tap toggles the switch (tick), and the switch
 * then clicks the control. The label is not the switch itself, so scrolling that starts on a button still works.
 */
export function TapHaptics() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      // Only a real tap: keyboard and scripted clicks have detail 0 or aren't trusted.
      if (!event.isTrusted || event.detail === 0 || !(event.target instanceof Element) || event.target.closest(".haptic-tap")) return;
      const control = event.target.closest(TAP_HAPTIC);
      if (control && !control.matches(":disabled, [aria-disabled='true']") && !control.closest(TAP_HAPTIC_SKIP)) haptic();
    }
    function cover(control: HTMLElement) {
      // A form's submit button would send twice: the browser also submits for the finger's own tap on the label.
      if (control instanceof HTMLButtonElement && control.type === "submit" && control.form) return;
      if (control.querySelector(":scope > .haptic-tap, a, button, input, select, textarea") || control.matches("input")) return;
      const label = document.createElement("label");
      label.className = "haptic-tap";
      label.setAttribute("aria-hidden", "true");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.setAttribute("switch", "");
      input.tabIndex = -1;
      label.append(input);
      // The label's click only ticks the switch. The control gets exactly one click, from the switch.
      label.addEventListener("click", (event) => {
        event.stopPropagation();
        if (control.matches(":disabled, [aria-disabled='true']")) event.preventDefault();
        else markTicked();
      });
      input.addEventListener("click", (event) => event.stopPropagation());
      input.addEventListener("change", (event) => { event.stopPropagation(); control.click(); });
      control.classList.add("haptic-host");
      control.append(label);
    }
    let timer = 0;
    const sync = () => {
      timer = 0;
      if (!tapOverlayNeeded() || !feelOn("haptics")) { document.querySelectorAll(".haptic-tap").forEach((label) => label.remove()); return; }
      document.querySelectorAll<HTMLElement>(`${TAP_HAPTIC}, ${OVERLAY_TOO}`).forEach((control) => {
        if (control.matches(OVERLAY_TOO) || !control.closest(TAP_HAPTIC_SKIP)) cover(control);
      });
    };
    const schedule = () => { if (!timer) timer = window.setTimeout(sync, 50); };
    const changes = new MutationObserver(schedule);
    if (tapOverlayNeeded()) changes.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["role", "aria-pressed", "aria-haspopup", "class"] });
    const stop = subscribeFeel(schedule);
    schedule();
    document.addEventListener("click", onClick, true);
    return () => { changes.disconnect(); stop(); if (timer) window.clearTimeout(timer); document.removeEventListener("click", onClick, true); };
  }, []);
  return null;
}
