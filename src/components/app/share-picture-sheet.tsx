"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SheetGrip } from "@/components/ui/sheet-grip";
import { workoutRecap } from "@/lib/insights";
import { drawSharePicture, heaviestSet, shareText } from "@/lib/share-picture";
import type { WorkoutSession } from "@/lib/types";
import { useFitTrack } from "./fit-track-provider";
import { useScrollLock } from "./use-scroll-lock";

const FILE_NAME = "rozfit-workout.png";

function save(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = FILE_NAME;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A finished workout as a story-sized picture for the phone's share menu. The name and weights start off. */
export function SharePictureSheet({ session, streak, onClose }: { session: WorkoutSession; streak: number; onClose: () => void }) {
  const { state, recordedSessions, weightUnit, setNotice } = useFitTrack();
  useScrollLock();
  const [showName, setShowName] = useState(false);
  const [showWeights, setShowWeights] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  // Made ahead of the tap: phones only open the share menu straight from a tap, never after waiting for a picture.
  const [file, setFile] = useState<File | null>(null);
  const bests = useMemo(() => workoutRecap(recordedSessions, session.date, state.profile)?.bests ?? [], [recordedSessions, session.date, state.profile]);
  // Only the first name: the picture is made for public stories.
  const name = state.profile.displayName.trim().split(/\s+/)[0];
  const text = useMemo(() => shareText({ session, bests, streak, name: showName ? name : null, showWeights, unit: weightUnit }), [session, bests, streak, showName, name, showWeights, weightUnit]);

  useEffect(() => {
    let stale = false;
    const next = document.createElement("canvas");
    void drawSharePicture(next, text).then(() => new Promise<Blob | null>((resolve) => next.toBlob(resolve, "image/png"))).then((blob) => {
      if (stale || !blob || !canvas.current) return;
      canvas.current.width = next.width; canvas.current.height = next.height;
      canvas.current.getContext("2d")?.drawImage(next, 0, 0);
      setFile(new File([blob], FILE_NAME, { type: "image/png" }));
      setError("");
    }).catch(() => { if (!stale) setError("The picture couldn’t be made. Check your connection and try again."); });
    return () => { stale = true; };
  }, [text]);

  const canShare = file !== null && Boolean(navigator.canShare?.({ files: [file] }));
  async function share() {
    if (!file) return;
    if (canShare) {
      try { await navigator.share({ files: [file] }); onClose(); return; }
      catch (cause) { if (cause instanceof DOMException && cause.name === "AbortError") return; }
    }
    save(file);
    setNotice("Picture saved to your downloads.");
    onClose();
  }
  /** The old picture must not go out with a name or weight that was just switched off. */
  const flip = (set: (on: boolean) => void, on: boolean) => { setFile(null); set(!on); };

  return createPortal(
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="share-picture-title" onClick={onClose}>
      <section className="modal share-picture" onClick={(event) => event.stopPropagation()}>
        <SheetGrip onClose={onClose} />
        <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>×</button>
        <h2 id="share-picture-title">Share your workout</h2>
        <canvas ref={canvas} width={1080} height={1920} role="img" aria-label={[text.title, text.badge.join(" "), ...text.lines, ...(text.name ? [text.name] : [])].join(", ")} />
        <div className="share-picture-rows">
          {name && <div><span>Show my name</span><button type="button" role="switch" aria-checked={showName} aria-label="Show my name" className={`toggle ${showName ? "on" : ""}`} onClick={() => flip(setShowName, showName)}><span /></button></div>}
          {heaviestSet(session) && <div><span>Show weights</span><button type="button" role="switch" aria-checked={showWeights} aria-label="Show weights" className={`toggle ${showWeights ? "on" : ""}`} onClick={() => flip(setShowWeights, showWeights)}><span /></button></div>}
        </div>
        {error && <p role="alert" className="form-error">{error}</p>}
        <button type="button" className="button button-primary full-width" disabled={!file} onClick={() => void share()}>{file && !canShare ? "Save picture" : "Share picture"}</button>
      </section>
    </div>,
    document.body,
  );
}
