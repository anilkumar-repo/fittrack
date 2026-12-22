"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Flag } from "lucide-react";
import { SheetGrip } from "@/components/ui/sheet-grip";
import { reportAnswer, type RoziReportReason } from "@/lib/rozi-ai/report";
import { useFitTrack } from "./fit-track-provider";
import { useScrollLock } from "./use-scroll-lock";

const REASONS: Array<{ id: RoziReportReason; label: string }> = [
  { id: "unsafe", label: "Unsafe advice" }, { id: "inappropriate", label: "Offensive or inappropriate" }, { id: "wrong", label: "Wrong" }, { id: "other", label: "Something else" },
];

/** Report one of Rozi's AI answers. */
export function RoziReportSheet({ question, answer, onClose }: { question: string; answer: string; onClose: () => void }) {
  const { browserClient, setNotice } = useFitTrack();
  useScrollLock();
  const [reason, setReason] = useState<RoziReportReason | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    if (!browserClient || busy || !reason) return;
    setBusy(true);
    const problem = await reportAnswer(browserClient, { question, answer, reason, note }).catch(() => "That didn’t send. Please try again.");
    if (problem) { setError(problem); setBusy(false); return; }
    setNotice("Thanks. The answer was reported.");
    onClose();
  }

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Report this answer" onClick={onClose}>
      <section className="modal chat-sheet" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <h2>Report this answer</h2>
        <p className="card-note">Your question and Rozi’s answer are sent to RozFit so we can check them.</p>
        <div className="chip-row">{REASONS.map((item) => <button key={item.id} type="button" className={`chip ${reason === item.id ? "chip-on" : ""}`} aria-pressed={reason === item.id} onClick={() => setReason(item.id)}>{item.label}</button>)}</div>
        <label className="field-label">More details <small className="field-hint">optional</small><textarea rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label>
        <button type="button" className="button button-primary full-width" disabled={busy || !reason} onClick={() => void send()}><Flag aria-hidden="true" /> {busy ? "Sending…" : "Report"}</button>
        {error && <p role="alert" className="form-error">{error}</p>}
      </section>
    </div>,
    document.body,
  );
}
