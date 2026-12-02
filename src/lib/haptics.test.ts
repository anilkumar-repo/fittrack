import assert from "node:assert/strict";
import test from "node:test";
import { feelOn, setFeel, subscribeFeel } from "./feel.ts";
import { haptic } from "./haptics.ts";

test("haptics: on by default, and off means no vibration at all", () => {
  const store = new Map<string, string>();
  const buzzes: unknown[] = [];
  const before = ["window", "navigator"].map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const);
  const fake = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  fake("window", { localStorage: { getItem: (key: string) => store.get(key) ?? null, setItem: (key: string, value: string) => store.set(key, value) } });
  fake("navigator", { vibrate: (pattern: unknown) => { buzzes.push(pattern); return true; } });
  try {
    let changes = 0;
    const stop = subscribeFeel(() => { changes += 1; });
    assert.equal(feelOn("haptics"), true);
    haptic();
    setFeel("haptics", false);
    haptic();
    haptic("strong");
    assert.equal(feelOn("haptics"), false);
    assert.deepEqual(buzzes, [8], "nothing while switched off");
    setFeel("haptics", true);
    haptic("strong");
    assert.deepEqual(buzzes, [8, [30, 40, 30]]);
    stop();
    setFeel("haptics", false);
    assert.equal(changes, 2, "listeners hear changes until they stop");
  } finally {
    for (const [name, descriptor] of before) { if (descriptor) Object.defineProperty(globalThis, name, descriptor); else Reflect.deleteProperty(globalThis, name); }
  }
});
