"use client";

import { useId } from "react";
import { useClosing } from "@/components/app/use-closing";
import { useScrollLock } from "@/components/app/use-scroll-lock";
import { SheetGrip } from "./sheet-grip";

/** A titled panel that slides up from the bottom on phones: the same sheet as the yoga pose page. */
export function Sheet({ title, onClose, className = "", children }: { title: string; onClose: () => void; className?: string; children: React.ReactNode }) {
  const id = useId();
  const [closing, close] = useClosing(onClose);
  useScrollLock();
  return (
    <div className={`modal-backdrop yoga-sheet-backdrop ${closing ? "is-closing" : ""}`} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}>
      <section className={`exercise-modal yoga-sheet ${className}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={() => close()}>×</button>
        <h2 id={id}>{title}</h2>
        {children}
      </section>
    </div>
  );
}
