"use client";

/* eslint-disable @next/next/no-img-element -- small static Rozi picture */
import { useEffect, useState } from "react";
import { LineChart } from "@/components/app/line-chart";
import { dateLabel, shortDate } from "@/lib/dates";
import { CHECKIN_EVERY_DAYS, REACH_LEVELS, checkinDue, mergeFlex, nextCheckin, reachChange, reachLabel, readLocalFlex, saveLocalFlex, type FlexEntry, type Reach } from "@/lib/flexibility";
import { loadFlexibility, saveFlexibility } from "@/lib/flexibility-repository";
import { deviceYogaFor, readPregnant } from "@/lib/yoga";
import { useFitTrack } from "./fit-track-provider";

/**
 * "Can you touch your toes?" (Yoga Phase 3, 2026-11-30): Rozi asks about once a month on Progress; the answers make a
 * small trend. Signed in, answers go to the account (owner-only); before that, they stay on this phone.
 */
export function FlexibilityCard() {
  const { isDemo, browserClient, currentDate, state, setNotice, figure } = useFitTrack();
  const signedIn = !isDemo && Boolean(browserClient);
  const [entries, setEntries] = useState<FlexEntry[] | null>(null);
  const [pregnant, setPregnant] = useState(false);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setPregnant(figure !== "male" && readPregnant());
      const local = signedIn && !deviceYogaFor(state.profile.id) ? [] : readLocalFlex();
      if (!signedIn || !browserClient) { setEntries(local); return; }
      void loadFlexibility(browserClient).then((remote) => { if (!cancelled) setEntries(mergeFlex(local, remote)); });
    }, 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [signedIn, browserClient, state.profile.id, figure]);

  if (!entries) return null;
  const due = checkinDue(entries, currentDate) || asking;
  const next = nextCheckin(entries, currentDate);
  const change = reachChange(entries);
  const last = entries[entries.length - 1];

  async function answer(reach: Reach) {
    if (busy) return;
    setBusy(true);
    const entry = { date: currentDate, reach };
    try {
      if (signedIn && browserClient) await saveFlexibility(browserClient, state.profile.id, entry);
      else saveLocalFlex(entry);
      setEntries((list) => mergeFlex(list ?? [], [entry]));
      setAsking(false);
      setNotice("Saved. Rozi will ask again in about a month.");
    } catch {
      setNotice("That didn’t save. Check your connection and try again.");
    } finally { setBusy(false); }
  }

  return (
    <article className="panel flex-card" aria-labelledby="flex-title">
      {due ? <>
        <div className="flex-ask">
          <img src="/rozi/yoga-breathe-in.webp" alt="" width={84} height={84} />
          <div>
            <span className="yoga-eyebrow">Monthly check-in</span>
            <h3 id="flex-title">Can you touch your toes?</h3>
            <p>{pregnant
              ? "Sit tall with your legs long and reach gently toward your feet. Skip it if anything feels off."
              : "Stand tall, soften your knees a little, and fold forward slowly. No bouncing; stop if it hurts."} How far do you reach?</p>
          </div>
        </div>
        <div className="flex-options" role="group" aria-label="How far you reach">
          {REACH_LEVELS.map((level) => (
            <button key={level.value} type="button" className={`flex-option ${last?.date === currentDate && last.reach === level.value ? "selected" : ""}`} disabled={busy} onClick={() => void answer(level.value)}>
              <span className="flex-dot" aria-hidden="true">{level.value}</span>{level.label}
            </button>
          ))}
        </div>
        {asking && <button type="button" className="text-button" onClick={() => setAsking(false)}>Not now</button>}
      </> : <>
        <div className="panel-title"><h3 id="flex-title">Touch your toes?</h3><span className="panel-count">{entries.length} {entries.length === 1 ? "check-in" : "check-ins"}</span></div>
        <p className="flex-summary">
          Last time you reached <strong>{reachLabel(last.reach).toLowerCase()}</strong> ({dateLabel(last.date, { month: "short", day: "numeric" })}).
          {change > 0 ? ` That’s ${change} ${change === 1 ? "step" : "steps"} further than your first check-in. Lovely.` : change < 0 ? " A little less than before, and that’s fine: bodies change day to day." : ""}
        </p>
        {entries.length >= 2 && <LineChart points={entries.slice(-12).map((entry) => ({ label: shortDate(entry.date), value: entry.reach }))} formatValue={(value) => reachLabel(value)} ariaLabel={`How far you reached at your last ${Math.min(entries.length, 12)} check-ins`} />}
        <p className="card-note">{next ? `Rozi asks again around ${dateLabel(next, { month: "short", day: "numeric" })} (every ${CHECKIN_EVERY_DAYS} days).` : ""} <button type="button" className="text-button" onClick={() => setAsking(true)}>Answer now</button></p>
      </>}
    </article>
  );
}
