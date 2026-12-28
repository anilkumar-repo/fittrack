/** Setup answers kept on this phone until setup is finished, so a refresh or a closed app never starts it again. */
const KEY = "rozfit-setup-draft-v1";

export function readSetupDraft<T extends object>(): Partial<T> {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    return value && typeof value === "object" && !Array.isArray(value) ? value as Partial<T> : {};
  } catch { return {}; }
}

export function saveSetupDraft(draft: object): void {
  try { window.localStorage.setItem(KEY, JSON.stringify(draft)); } catch { /* storage blocked: setup still works in one go */ }
}

export function clearSetupDraft(): void {
  try { window.localStorage.removeItem(KEY); } catch { /* nothing saved */ }
}
