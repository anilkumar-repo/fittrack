"use client";

import { useBackClose } from "./use-back-close";
import { MoreHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface ExerciseMenuItem { label: string; note?: string; danger?: boolean; disabled?: boolean; onSelect: () => void }

/** "..." in the workout log: one glass menu for everything that isn't logging a set. It grows out of its button. */
export function ExerciseMenu({ name, items }: { name: string; items: ExerciseMenuItem[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useBackClose(() => setOpen(false), open);

  useEffect(() => {
    if (!open) return;
    const options = () => [...(root.current?.querySelectorAll<HTMLButtonElement>("[role='menuitem']:not(:disabled)") ?? [])];
    options()[0]?.focus({ preventScroll: true });
    const onPointer = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); return; }
      if (event.key === "Tab") { setOpen(false); return; }
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const list = options();
      const at = list.indexOf(document.activeElement as HTMLButtonElement);
      list[(at + (event.key === "ArrowDown" ? 1 : -1) + list.length) % list.length]?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <div ref={root} className="exercise-menu">
      <button ref={trigger} type="button" className="exercise-menu-open" aria-haspopup="menu" aria-expanded={open} aria-label={`More for ${name}`} onClick={() => setOpen((value) => !value)}><MoreHorizontal aria-hidden="true" /></button>
      {open && <div className="exercise-menu-list" role="menu" aria-label={`More for ${name}`}>
        {items.map((item) => (
          <button key={item.label} type="button" role="menuitem" className={item.danger ? "danger" : ""} disabled={item.disabled}
            onClick={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); item.onSelect(); }}>
            {item.label}{item.note && <small>{item.note}</small>}
          </button>
        ))}
      </div>}
    </div>
  );
}
