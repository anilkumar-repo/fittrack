/** Settings → Feel: small on/off choices saved on this device. Everything is on unless switched off. */
export type FeelSetting = "haptics" | "lights" | "motion";
const listeners = new Set<() => void>();

export function feelOn(setting: FeelSetting): boolean {
  try { return window.localStorage.getItem(`rozfit-${setting}`) !== "0"; } catch { return true; }
}

export function setFeel(setting: FeelSetting, on: boolean): void {
  try { window.localStorage.setItem(`rozfit-${setting}`, on ? "1" : "0"); } catch { /* storage blocked: stays on */ }
  listeners.forEach((listener) => listener());
}

export function subscribeFeel(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
