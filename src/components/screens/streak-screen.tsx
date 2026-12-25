"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bandage, Check, ChevronLeft, ChevronRight, Crown, Flag, Flame, Moon, Pause } from "lucide-react";
import { useFitTrack } from "@/components/app/fit-track-provider";
import { StreakTrail, type TrailDay } from "@/components/app/streak-trail";
import { todayHref } from "@/lib/dates";
import { canLogLate, missedReasonLabel } from "@/lib/missed-days";
import { REPAIR_WINDOW_DAYS, REPAIRS_PER_STREAK, buildStreakTimeline, isTrainingDay, monthGrid, streakMilestone } from "@/lib/streak";

const COUNTED: Array<{ status: TrailDay; label: string; icon: React.ReactNode }> = [
  { status: "done", label: "workouts", icon: <Check aria-hidden="true" /> },
  { status: "rest", label: "rest", icon: <Moon aria-hidden="true" /> },
  { status: "repaired", label: "repaired", icon: <Bandage aria-hidden="true" /> },
  { status: "paused", label: "paused", icon: <Pause aria-hidden="true" /> },
  { status: "missed", label: "missed", icon: <span className="trail-dot" aria-hidden="true" /> },
];

function monthName(year: number, month: number): string {
  return new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function shortDay(date: string): string {
  return new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`));
}

const TIP_ICON: Partial<Record<TrailDay, React.ReactNode>> = { done: <Check />, rest: <Moon />, repaired: <Bandage />, paused: <Pause />, missed: <span className="trail-dot" />, planned: <Flag />, today: <Flame /> };

/** The streak page (redesigned 2026-12-04): the month as a trail, a tap card per day, counts, and the next milestone. */
export function StreakScreen() {
  const { state, recordedSessions, currentDate, yogaDays } = useFitTrack();
  const profile = state.profile;
  const timeline = useMemo(() => buildStreakTimeline(profile, recordedSessions, currentDate, yogaDays), [profile, recordedSessions, currentDate, yogaDays]);
  const milestone = useMemo(() => streakMilestone(timeline, profile, currentDate), [timeline, profile, currentDate]);
  const [nowYear, nowMonth] = currentDate.split("-").map(Number);
  const [firstYear, firstMonth] = timeline.firstDate.split("-").map(Number);
  const [view, setView] = useState({ year: nowYear, month: nowMonth });
  const [picked, setPicked] = useState<string | null>(null);
  const atStart = view.year < firstYear || (view.year === firstYear && view.month <= firstMonth);
  const atEnd = view.year > nowYear || (view.year === nowYear && view.month >= nowMonth);
  const move = (step: number) => {
    setPicked(null);
    setView(({ year, month }) => {
      const next = month + step;
      return next < 1 ? { year: year - 1, month: 12 } : next > 12 ? { year: year + 1, month: 1 } : { year, month: next };
    });
  };

  const weeks = monthGrid(view.year, view.month);
  const monthDates = weeks.flat().filter((date): date is string => Boolean(date));
  const statusOf = (date: string): TrailDay => timeline.days[date] ?? (date > currentDate ? (isTrainingDay(profile, date) ? "planned" : "upcoming") : "before");
  const selected = picked ?? (monthDates.includes(currentDate) ? currentDate : null);
  const counts = (status: TrailDay) => monthDates.filter((date) => date <= currentDate && statusOf(date) === status).length;

  const explain = (date: string): { title: string; text: string } => {
    const status = statusOf(date);
    const session = recordedSessions.find((item) => item.date === date);
    const name = session?.plan.title.split(" · ")[0];
    switch (status) {
      case "done": return { title: "Workout done", text: name ? `${name}. One more stone on your trail.` : "One more stone on your trail." };
      case "rest": return { title: "Rest day", text: "Rest is part of the plan. It never breaks your streak." };
      case "repaired": {
        const by = timeline.repairedOn.find((day) => day > date);
        return { title: "Repaired", text: by ? `Your workout on ${shortDay(by)} won your streak back.` : "A later workout won your streak back." };
      }
      case "paused": return { title: "Paused", text: `${session?.missedReason ? `${missedReasonLabel(session.missedReason.reason)}. ` : ""}Your streak waited for you.` };
      case "missed": return { title: "Missed", text: `No big deal. A workout within ${REPAIR_WINDOW_DAYS} days wins it back, and every workout starts a new trail.` };
      case "today": return { title: "Today", text: name ? `${name} keeps the trail going.` : "Today's workout keeps the trail going." };
      case "planned": return { title: date === milestone?.date ? "Planned · milestone" : "Planned workout", text: date === milestone?.date ? `Do every planned workout and you reach ${milestone.target} in a row here.` : "A training day on your plan." };
      case "upcoming": return { title: "Free day", text: "No workout planned." };
      default: return { title: "Before you started", text: "Your trail begins on your first training day." };
    }
  };
  const tip = selected ? explain(selected) : null;
  const tipStatus = selected ? statusOf(selected) : null;
  const flagInView = milestone?.date && monthDates.includes(milestone.date) ? milestone.date : null;
  const lost = timeline.repair?.lostStreak;

  return (
    <section className="streak-page">
      <header className="streak-top">
        <div>
          <div className={`streak-number ${lost ? "is-held" : ""}`}><strong>{lost ?? timeline.current}</strong><Flame aria-hidden="true" /></div>
          <p>{lost ? "streak on hold" : `workout${timeline.current === 1 ? "" : "s"} in a row`}</p>
        </div>
        <div className="streak-pills">
          <span className="streak-pill-best"><Crown aria-hidden="true" />Best {timeline.best}</span>
          <span className="streak-pill-best"><Bandage aria-hidden="true" />{timeline.repairsLeft} of {REPAIRS_PER_STREAK} repairs left</span>
        </div>
      </header>

      {timeline.repair && <article className="repair-card panel">
        <span className="repair-tag">Repair your streak</span>
        <h2>Do a workout by {shortDay(timeline.repair.deadline)} and get your {timeline.repair.lostStreak}-workout streak back!</h2>
        <p>This uses 1 repair. When all {REPAIRS_PER_STREAK} are used, the next break starts a new streak from day one.</p>
        <Link className="button button-primary live-next" href="/today"><span>Start a workout</span><i aria-hidden="true"><ArrowRight /></i></Link>
      </article>}

      <article className="streak-calendar panel">
        <div className="streak-month">
          <h2>{monthName(view.year, view.month)} trail</h2>
          <div><button type="button" className="icon-button" onClick={() => move(-1)} disabled={atStart} aria-label="Previous month"><ChevronLeft /></button>
            <button type="button" className="icon-button" onClick={() => move(1)} disabled={atEnd} aria-label="Next month"><ChevronRight /></button></div>
        </div>
        <StreakTrail weeks={weeks} statusOf={statusOf} today={currentDate} flag={flagInView} flagLabel={String(milestone?.target ?? "")} selected={selected} onSelect={setPicked}
          describe={(date) => `${shortDay(date)}: ${explain(date).title}`} />
        {tip && tipStatus && selected && <div className={`trail-tip is-${tipStatus}`} aria-live="polite">
          <i aria-hidden="true">{TIP_ICON[tipStatus] ?? <Flag />}</i>
          <div><b>{shortDay(selected)} · {tip.title}</b><small>{tip.text}</small>
            {canLogLate(recordedSessions.find((item) => item.date === selected), currentDate) && <Link className="chat-link" href={todayHref(selected, currentDate)}>Did it? Log it <ArrowRight aria-hidden="true" /></Link>}</div>
        </div>}
        <div className="trail-chips">{COUNTED.map((item) => <span key={item.status} className="trail-chip"><i className={`is-${item.status}`}>{item.icon}</i><b>{counts(item.status)}</b> {item.label}</span>)}</div>
      </article>

      {!timeline.repair && <article className="trail-milestone">
        <span aria-hidden="true"><Flag /></span>
        <div>
          <small>Next milestone</small>
          {milestone
            ? <><b>{milestone.matchesBest ? "Match your best" : `Reach ${milestone.target} in a row`}{milestone.date ? ` on ${shortDay(milestone.date)}` : ""}</b>
              <p>{milestone.left} more {milestone.left === 1 ? "workout" : "planned workouts"}</p>
              <div className="trail-steps" aria-hidden="true">{Array.from({ length: Math.min(milestone.left, 10) }, (_, index) => <i key={index} />)}</div></>
            : <><b>Start your trail</b><p>Your next workout puts the first stone down.</p></>}
        </div>
      </article>}

      <details className="why-plan">
        <summary>How streaks work</summary>
        <p>Each finished workout adds one. Rest days never break it. Missing a training day breaks it — unless you do any workout within {REPAIR_WINDOW_DAYS} days, which repairs it (you get {REPAIRS_PER_STREAK} repairs per streak). Missing because you were unwell, sore or travelling only pauses it.</p>
      </details>
    </section>
  );
}
