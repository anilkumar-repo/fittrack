"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ChevronRight } from "lucide-react";
import { AvatarPicker } from "@/components/app/avatar";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { CountUp } from "@/components/ui/count-up";
import { calculateAchievements, yogaAchievements } from "@/lib/achievements";
import { feelOn, setFeel, subscribeFeel } from "@/lib/feel";
import { haptic } from "@/lib/haptics";
import { levelProgress, levelTitle } from "@/lib/levels";
import { GYM_OPTIONS } from "@/lib/onboarding";
import { calculatePersonalRecords } from "@/lib/progress";
import { currentPush, pushSupport } from "@/lib/push-client";
import { calculateStreak } from "@/lib/rozi";
import { loadRoutines } from "@/lib/routines-store";
import { challengeProgress } from "@/lib/yoga";

/** Profile (approved preview 9): your level drawn as a ring, three numbers, then everything in two short groups. */
export function ProfileScreen() {
  const { state, isDemo, browserClient, recordedSessions, currentDate, yogaDays, yogaLog } = useFitTrack();
  const profile = state.profile;
  const completed = useMemo(() => recordedSessions.filter((session) => session.status === "completed"), [recordedSessions]);
  const records = useMemo(() => calculatePersonalRecords(completed).length, [completed]);
  const streak = calculateStreak(profile, recordedSessions, currentDate, yogaDays);
  const level = levelProgress(profile, recordedSessions, currentDate);
  const percent = Math.floor(level.share * 100);
  const style = profile.trainingStyle ?? "strength";
  const badges = [
    ...(style === "yoga" ? [] : calculateAchievements(completed, profile.sessionsPerWeek, records)),
    ...(yogaLog.length || style !== "strength" ? yogaAchievements(yogaLog, challengeProgress(yogaLog, currentDate).done) : []),
  ].filter((badge) => badge.earned).length;
  const hapticsOn = useSyncExternalStore(subscribeFeel, () => feelOn("haptics"), () => true);
  const [routines, setRoutines] = useState<number | null>(null);
  useEffect(() => { void loadRoutines(isDemo ? null : browserClient).then((list) => setRoutines(list.length)).catch(() => undefined); }, [browserClient, isDemo]);
  // The morning reminder's time, when reminders are on for this device.
  const [reminder, setReminder] = useState("");
  useEffect(() => {
    if (isDemo || !browserClient || pushSupport().state !== "ready") return;
    void currentPush(browserClient).then((prefs) => setReminder(!prefs ? "Off" : prefs.morning ? `${prefs.morningHour}:00` : "On")).catch(() => undefined);
  }, [browserClient, isDemo]);
  // The ring draws itself in.
  const [drawn, setDrawn] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setDrawn(true), 80); return () => window.clearTimeout(timer); }, []);

  return (
    <section className="profile-page">
      <div className="pf-ring">
        <svg viewBox="0 0 108 108" aria-hidden="true"><circle cx="54" cy="54" r="51" /><circle cx="54" cy="54" r="51" pathLength={1} style={{ strokeDashoffset: drawn ? 1 - level.share : 1 }} /></svg>
        <AvatarPicker size={88} />
      </div>
      <h2>{profile.displayName}</h2>
      <p className="pf-level">{levelTitle(level.level)}{level.next ? ` · ${percent}% to ${levelTitle(level.next)}` : " · top level"}</p>
      <div className="pf-stats">
        <div><strong><CountUp value={completed.length} /></strong><small>Workouts</small></div>
        <div><strong><CountUp value={streak.current} /></strong><small>In a row</small></div>
        <div><strong><CountUp value={records} /></strong><small>Records</small></div>
      </div>
      <ul className="sheet-list">
        <Row href="/routines" label="My routines" value={routines ?? ""} />
        <Row href="/progress?view=body#body" label="Body and measurements" />
        <Row href="/progress?view=overview&open=badges" label="Achievements" value={badges} />
      </ul>
      <ul className="sheet-list">
        <Row href="/settings?section=plan" label="My equipment" value={GYM_OPTIONS.find((option) => option.id === profile.gymType)?.label} />
        <Row href="/settings?section=notifications" label="Reminders" value={reminder} />
        <li><button type="button" role="switch" aria-checked={hapticsOn} aria-label="Haptics" onClick={() => { setFeel("haptics", !hapticsOn); if (!hapticsOn) haptic(); }}><span>Haptics</span><b>{hapticsOn ? "On" : "Off"}</b></button></li>
      </ul>
    </section>
  );
}

function Row({ href, label, value }: { href: string; label: string; value?: string | number }) {
  return <li><Link href={href}><span>{label}</span><small>{value}</small><ChevronRight aria-hidden="true" /></Link></li>;
}
