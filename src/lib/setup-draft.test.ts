import assert from "node:assert/strict";
import test from "node:test";
import { clearSetupDraft, readSetupDraft, saveSetupDraft } from "./setup-draft.ts";

test("setup answers come back after a refresh, and a broken copy is ignored", () => {
  const store = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => void store.set(key, value), removeItem: (key: string) => void store.delete(key) } } });
  try {
    assert.deepEqual(readSetupDraft(), {});
    saveSetupDraft({ step: "birth", name: "Asha" });
    assert.deepEqual(readSetupDraft(), { step: "birth", name: "Asha" });
    for (const broken of ["{", "null", "[1]", "3"]) { store.set("rozfit-setup-draft-v1", broken); assert.deepEqual(readSetupDraft(), {}); }
    clearSetupDraft();
    assert.equal(store.size, 0);
  } finally {
    if (original) Object.defineProperty(globalThis, "window", original); else delete (globalThis as { window?: unknown }).window;
  }
});
