// ---------- Haptics: a light "tick" under the finger ----------
//
// Android (and other browsers with the Vibration API): a short vibration.
// iPhone: Safari has no Vibration API, but since iOS 18 it plays the system haptic when a switch control
// (<input type="checkbox" switch>) is toggled, so a hidden switch is toggled through its label. From iOS 26.5 a script
// can no longer do that, only the finger's own tap: tap-haptics.tsx covers the buttons for it. Ticks without a tap on a
// button (wheels, ruler, rest over, saved) are silent there. Older iPhones and desktops simply do nothing. Best effort only: it never throws, and nothing depends on it.

import { feelOn } from "./feel.ts";

/** What ticks on a tap (tap-haptics.tsx): choices, tabs, switches, menus and main buttons. */
export const TAP_HAPTIC = "[role='radio'], [role='tab'], [role='switch'], [role='menuitem'], [role='menuitemradio'], [aria-pressed], [aria-haspopup], .segmented button, .library-chips button, .onb-option, .mobile-nav a, .button-primary";
/** These already tick by themselves, or have their own switch logic. */
export const TAP_HAPTIC_SKIP = ".rest-bar, .rest-full, .wheel, .ruler, [aria-label='Haptics']";

/** iPhone: no Vibration API, but a switch control that ticks under the finger. */
export function tapOverlayNeeded(): boolean {
  return typeof navigator.vibrate !== "function" && "switch" in HTMLInputElement.prototype && navigator.maxTouchPoints > 0;
}

let tickedAt = -1000;
/** The finger's tap on a covered button ticked by itself: the button's own tick right after it is skipped. */
export function markTicked(): void { tickedAt = performance.now(); }

let iosLabel: HTMLLabelElement | null = null;

function iosSwitchLabel(): HTMLLabelElement | null {
  if (iosLabel?.isConnected) return iosLabel;
  if (typeof document === "undefined" || !document.body) return null;
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.id = "rozfit-haptic-switch";
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  const label = document.createElement("label");
  label.htmlFor = input.id;
  label.setAttribute("aria-hidden", "true");
  for (const element of [input, label]) {
    Object.assign(element.style, { position: "fixed", left: "-9999px", top: "0", width: "1px", height: "1px", opacity: "0", pointerEvents: "none" });
    // The hidden click must not reach menus that close on an outside click.
    element.addEventListener("click", (event) => event.stopPropagation());
    document.body.appendChild(element);
  }
  iosLabel = label;
  return label;
}

/** Milliseconds on, off, on… Each big moment has its own: a medal landing, a weight going up, climbing steps. */
const PATTERNS = { tick: 8, strong: [30, 40, 30], medal: [70, 90, 25], record: [12, 60, 18, 60, 26, 60, 80], level: [25, 200, 25, 200, 80] };

/** A light tick, e.g. when a picker moves to the next value. `strong` for confirmations (rest finished). */
export function haptic(kind: keyof typeof PATTERNS = "tick"): void {
  if (typeof window === "undefined" || !feelOn("haptics")) return;
  if (kind === "tick" && performance.now() - tickedAt < 80) return;
  try {
    if (typeof navigator.vibrate === "function" && navigator.vibrate(PATTERNS[kind])) return;
  } catch { /* fall through */ }
  try {
    const label = iosSwitchLabel();
    label?.click();
    if (kind !== "tick") window.setTimeout(() => label?.click(), 90);
  } catch { /* haptics are optional */ }
}
