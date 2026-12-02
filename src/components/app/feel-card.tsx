"use client";

import { Vibrate } from "lucide-react";
import { useSyncExternalStore } from "react";
import { feelOn, setFeel, subscribeFeel, type FeelSetting } from "@/lib/feel";
import { haptic } from "@/lib/haptics";

const ROWS: { id: FeelSetting; label: string; note: string }[] = [
  { id: "haptics", label: "Haptics", note: "A light tick when you choose something, change tabs or tick a set. Saved on this device." },
  { id: "lights", label: "Tab lights", note: "A soft coloured light at the top of each tab." },
  { id: "motion", label: "Page motion", note: "Pages slide in when you move around. Off: they only fade." },
];

/** Settings → Feel: vibration ticks, tab lights and page motion on this device. */
export function FeelCard() {
  return (
    <article className="panel settings-group">
      <h3><Vibrate aria-hidden="true" /> Feel</h3>
      {ROWS.map((row) => <FeelRow key={row.id} {...row} />)}
    </article>
  );
}

function FeelRow({ id, label, note }: (typeof ROWS)[number]) {
  const on = useSyncExternalStore(subscribeFeel, () => feelOn(id), () => true);
  return <>
    <div className="settings-row">
      <div><strong>{label}</strong><small>{note}</small></div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={`toggle ${on ? "on" : ""}`} onClick={() => { setFeel(id, !on); if (id === "haptics" && !on) haptic(); }}><span /></button>
    </div>
    {id === "haptics" && <div className="settings-row">
      <div><strong>Try it</strong><small>No buzz? Some phones and all computers can’t do this in a web app. On iPhone it needs iOS 18 or later, with Settings → Sounds & Haptics → System Haptics on. From iOS 26.5, only buttons you tap can tick, not wheels or the end of a rest.</small></div>
      <button type="button" className="button button-subtle small feel-try" disabled={!on} onClick={() => haptic("strong")}>Feel it</button>
    </div>}
  </>;
}
