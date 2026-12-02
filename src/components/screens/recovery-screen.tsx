"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { useRecovery } from "@/components/app/recovery-carousel";
import { PageTop } from "@/components/ui/page-top";
import { sidePicture, startingSide } from "@/lib/muscle-images";
import { GROUP_LABELS, GROUP_REGIONS, readyCount, recoveryWords, type MuscleRecovery, type RecoveryStatus } from "@/lib/recovery";

/** What needs attention comes first. */
const ORDER: RecoveryStatus[] = ["sore", "fresh", "recovering", "ready", "no_data"];

/**
 * Recovery (approved preview 6, 2026-12-02): the chosen muscle on the body, one card per muscle group, and under them why
 * and what to do today, in words, from logged sets and check-ins only.
 */
export function RecoveryScreen() {
  const { figure } = useFitTrack();
  const { recovery, today } = useRecovery();
  const groups = [...recovery].sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status));
  const [picked, setPicked] = useState(groups[0].group);
  const item = recovery.find((entry) => entry.group === picked)!;
  const region = GROUP_REGIONS[picked][0];
  const picture = sidePicture(figure, startingSide(region), region);
  const words = recoveryWords(item, recovery, today);
  // Muscles still recovering sit above the explanation; the ready ones below it, so "Why" stays on screen.
  const busy = groups.filter((entry) => entry.status !== "ready" && entry.status !== "no_data");
  const why = useRef<HTMLDivElement>(null);
  const card = (entry: MuscleRecovery) => {
    const own = recoveryWords(entry, recovery, today);
    return (
      <button key={entry.group} type="button" aria-pressed={picked === entry.group} className={`recovery-group ${picked === entry.group ? "on" : ""}`}
        onClick={() => { setPicked(entry.group); if (busy.length && !busy.includes(entry)) why.current?.scrollIntoView({ block: "center" }); }}>
        <span><strong>{GROUP_LABELS[entry.group]}</strong><b>{own.status}</b></span>
        <span className={`recovery-days ${entry.status}`} aria-hidden="true">{Array.from({ length: own.days }, (_, index) => <i key={index} className={index < own.passed ? "full" : ""} />)}</span>
        <span><small>{own.left}</small><small>{own.right}</small></span>
      </button>
    );
  };
  return (
    <section className="recovery-page">
      <PageTop back="/progress" title="Recovery" sub={`${readyCount(recovery)} of 6 muscle groups ready`} />
      {picture && <Image key={picked} src={picture.src} width={picture.width} height={picture.height} alt={`${GROUP_LABELS[picked]} highlighted on the body`} sizes="160px" priority className="recovery-body" />}
      <div className="recovery-groups">{(busy.length ? busy : groups).map(card)}</div>
      <div className="recovery-why" ref={why} aria-live="polite"><b>Why</b><p>{words.why}</p><b>Today</b><p>{words.todo}</p></div>
      <details className="recovery-how">
        <summary>How is this worked out?</summary>
        <p>From your logged sets and check-ins: about 2 days after a few sets, about 3 after 6 or more. If you report soreness or discomfort, it says to go easy. It is a guide, not a medical measurement. Pain always means rest.</p>
      </details>
      {busy.length > 0 && busy.length < groups.length && <>
        <h2 className="recovery-ready">Ready</h2>
        <div className="recovery-groups">{groups.filter((entry) => !busy.includes(entry)).map(card)}</div>
      </>}
    </section>
  );
}
