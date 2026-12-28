"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, Check, ChevronRight, Flame, Moon, Sparkles, Sun, Sunrise } from "lucide-react";
import { NudgeBanner } from "@/components/app/nudge-banner";
import { weeklyReview } from "@/lib/coach-review";
import { WaterCard } from "@/components/app/water-card";
import { MobilitySuggestion } from "@/components/app/mobility-suggestion";
import { YogaSuggestionCard, YogaTodayCard } from "@/components/app/yoga-suggestion";
import { WeighInCard } from "@/components/app/weigh-in-card";
import { LivingRozi } from "@/components/app/rozi";
import { Avatar } from "@/components/app/avatar";
import { hasSupabaseConfig } from "@/lib/supabase-browser";
import { calculateStreak, roziMoment, roziPicture, winsForWorkout } from "@/lib/rozi";
import { doneDates } from "@/lib/training-days";
import { useOpenPage } from "@/components/app/use-open-page";
import { sessionForDate, useFitTrack } from "@/components/app/fit-track-provider";
import { DEFAULT_CHECK_IN, useWorkoutDay } from "@/components/app/use-workout-day";
import { dateLabel, hourIn, nextTrainingDate, todayHref, weekDates, weekdayOf } from "@/lib/dates";
import { muscleRecovery, readyCount, recoveryLine } from "@/lib/recovery";
import { TrainerHomeCard } from "@/components/app/trainer-home-card";
import { BuddyHomeCard } from "@/components/app/buddy-home-card";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { BarbellIcon } from "@/components/ui/dock-icons";
import { LotusIcon } from "@/components/ui/lotus-icon";
import { weekDay } from "@/lib/week-day";

function greetingFor(hour: number): string {
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/**
 * Today (docs/UI_REDESIGN_PLAN.md, Phase 3): one clear next step. The workout card with Rozi and the one big button
 * comes first; cards that only matter sometimes (live session, weigh-in, buddy, trainer, nudges) show when they do;
 * the week is shown once; recovery is one row.
 */
export function OverviewScreen() {
  const router = useRouter();
  const [openToday, opening] = useOpenPage("/today");
  const { state, currentDate, recordedSessions, isDemo, yogaDays } = useFitTrack();
  const { session: todaySession, generatedPlan } = useWorkoutDay(currentDate, DEFAULT_CHECK_IN);
  const plan = todaySession?.plan ?? generatedPlan;
  const status = todaySession?.status;
  const goal = state.profile.sessionsPerWeek;
  const week = weekDates(currentDate);
  const completed = recordedSessions.filter((session) => session.status === "completed");
  const doneOn = doneDates(state.profile, recordedSessions, yogaDays);
  const doneThisWeek = week.filter((date) => doneOn.has(date)).length;
  const nextDate = nextTrainingDate(state.profile, currentDate);
  const totalSets = plan?.exercises.reduce((sum, exercise) => sum + exercise.sets, 0) ?? 0;
  // A finished workout shows what was really done, not what was planned.
  const movesDone = todaySession?.exerciseLogs.filter((log) => log.status === "completed" || log.status === "partial").length ?? 0;
  const setsDone = todaySession?.exerciseLogs.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).length, 0) ?? 0;
  const openDay = (date: string) => router.push(todayHref(date, currentDate));
  const hour = hourIn(state.profile.timeZone);
  const streak = calculateStreak(state.profile, recordedSessions, currentDate, yogaDays);
  const moment = roziMoment({
    streak, todaySession, hour, name: state.profile.displayName, why: state.profile.why, streakShown: true,
    wins: status === "completed" ? winsForWorkout(recordedSessions, currentDate, state.profile.sessionsPerWeek) : undefined,
  });
  // The header already says "Good evening, Asha": skip Rozi's title when it's the same greeting.
  const sayTitle = moment.title.startsWith("Good ") ? null : moment.title;
  const recovery = muscleRecovery(recordedSessions, currentDate);
  const coach = weeklyReview({ profile: state.profile, sessions: recordedSessions, today: currentDate });
  const ready = readyCount(recovery);
  const firstName = state.profile.displayName.trim().split(/\s+/)[0] || state.profile.displayName;
  const TimeIcon = hour < 12 ? Sunrise : hour < 17 ? Sun : Moon;
  const tag = status === "skipped" ? "Skipped today" : status === "completed" ? "Done today" : status === "in_progress" ? "In progress" : plan?.sessionType === "recovery" ? "Recovery today" : "Today's workout";
  // "Pull B · Back, biceps, forearms": the short name is the title, the muscles go on their own line, so a long
  // title never runs into Rozi.
  const [titleMain, ...titleRest] = (plan?.title ?? "").split(" · ");
  const titleSub = titleRest.join(" · ");
  const streakLink = streak.started && <Link className="today-streak" href="/streak">
    <span className="today-streak-flame"><Flame aria-hidden="true" /></span>
    <span className="today-streak-text">{streak.repair ? <strong>Win back your streak of {streak.repair.lostStreak}</strong> : <><strong>{streak.current} in a row</strong>{streak.best > streak.current && <small>Best {streak.best}</small>}</>}</span>
    <ChevronRight aria-hidden="true" />
  </Link>;
  const yogaOnly = state.profile.trainingStyle === "yoga";
  const yogaToday = state.profile.trainingStyle === "both" && (state.profile.yogaDays ?? []).includes(weekdayOf(currentDate));
  // The coral hero (phase 3): a workout waiting or running today. It turns mint once it's done (D1, 2026-12-02). Rest days keep the glass card.
  const done = status === "completed";
  const cta = status === "skipped" ? "See today" : status === "completed" ? "View session" : status === "in_progress" ? "Continue workout" : "Start workout";

  return (
    <section className="home today-home">
      {/* Header (2026-11-25): date and your picture share the top row; the greeting sits below in two tiers, with the
          first name large, so a long name never wraps under the picture. */}
      <header className="today-head">
        <div className="today-head-row">
          <p className="today-date"><TimeIcon aria-hidden="true" />{dateLabel(currentDate, { weekday: "long", month: "short", day: "numeric" })}</p>
          <div className="today-head-actions">
            {isDemo && hasSupabaseConfig() && <Link className="glass-pill" href="/sign-in">Sign in</Link>}
            <Link className="round-avatar has-picture" href="/profile" aria-label="Open your profile"><Avatar value={state.profile.avatar} name={state.profile.displayName} size={44} /></Link>
          </div>
        </div>
        <h2 className="today-hello"><span>{greetingFor(hour)},</span> {firstName}</h2>
      </header>

      {/* Yoga Phase 2: yoga-only people get today's flow as the main card (with the streak); "Both" get it on yoga days. */}
      {yogaOnly && <YogaTodayCard footer={streakLink} />}
      {/* The streak is the card's footer: a full-width row under a hairline, below the buttons, never touching them. */}
      {!yogaOnly && <Card padding="lg" className={`today-hero ${plan && status !== "skipped" ? "is-featured" : ""} ${done ? "is-done" : ""} ${status === "skipped" ? "is-skipped" : ""}`} aria-labelledby="today-title">
        <LivingRozi picture={roziPicture(status === "skipped" ? "rest" : moment.mood)} size={120} className="today-rozi" />
        {plan ? <>
          <div className="today-hero-copy">
            <p className="today-tag">{status === "completed" && <Check aria-hidden="true" />}{tag}</p>
            <h3 id="today-title" className="today-title">{titleMain}</h3>
            {titleSub && <p className="today-sub">{titleSub}</p>}
            {status === "skipped" ? <p className="today-meta">Moves to your next training day</p> : !done && <p className="today-meta">{plan.durationMinutes} min · {plan.exercises.length} moves · {totalSets} sets</p>}
          </div>
          {done && <div className={`today-chips ${plan.actualMinutes ? "" : "two"}`}>{plan.actualMinutes && <Chip>{plan.actualMinutes} min</Chip>}<Chip>{movesDone} {movesDone === 1 ? "move" : "moves"}</Chip><Chip>{setsDone} {setsDone === 1 ? "set" : "sets"}</Chip></div>}
          {done && <p className="today-say">{sayTitle && <strong>{sayTitle} </strong>}{moment.message}</p>}
          <Button variant={status === "skipped" ? "glass" : "primary"} size="lg" block icon={<i className="cta-arrow"><ArrowRight aria-hidden="true" /></i>} aria-busy={opening} onClick={() => openToday()}>{opening ? "Opening…" : cta}</Button>
        </> : <>
          <div className="today-hero-copy">
            <p className="today-tag">Rest day</p>
            <h3 id="today-title" className="today-title">Rest is part of the plan</h3>
            <p className="today-meta">{nextDate ? `Next session ${dateLabel(nextDate)}` : "No training days set yet"}</p>
          </div>
          <p className="today-say">{sayTitle && <strong>{sayTitle} </strong>}{moment.message}</p>
          {nextDate
            ? <div className="today-actions">
              <button type="button" className="button button-primary live-next" aria-busy={opening} onClick={() => openToday("?extra=1")}><span>{opening ? "Opening…" : "Train today anyway"}</span><i aria-hidden="true"><ArrowRight /></i></button>
              <Button variant="glass" block onClick={() => openDay(nextDate)}>See next session</Button>
            </div>
            : <Link href="/settings?section=plan" className="button button-primary live-next"><span>Choose your training days</span><i aria-hidden="true"><ArrowRight /></i></Link>}
        </>}
        {streakLink}
      </Card>}
      {!yogaOnly && yogaToday && <YogaTodayCard />}

      <WeighInCard />
      <BuddyHomeCard />
      <TrainerHomeCard />
      <NudgeBanner />
      <WaterCard />

      <Card className="today-week" aria-labelledby="today-week-title">
        <div className="today-row-head">
          <h3 id="today-week-title">This week</h3>
          <Link href="/progress" className="today-row-link">{doneThisWeek >= goal ? "Goal reached" : `${doneThisWeek} of ${goal} ${!yogaOnly ? "done" : goal === 1 ? "yoga day" : "yoga days"}`}<ChevronRight aria-hidden="true" /></Link>
        </div>
        <div className="week-strip">
          {week.map((date) => {
            const day = weekDay(state.profile, sessionForDate(state, date)?.status, yogaDays.includes(date), date, currentDate);
            return (
              <button key={date} type="button" className={`day-pill ${day.mark} ${date === currentDate ? "today" : ""}`} onClick={() => openDay(date)} aria-label={`${dateLabel(date)}, ${day.description}`} aria-current={date === currentDate ? "date" : undefined}>
                <small>{dateLabel(date, { weekday: "short" })}</small>
                <strong>{Number(date.slice(-2))}</strong>
                <span className="day-mark">
                  {day.activity === "workout" && <BarbellIcon aria-hidden="true" />}
                  {day.activity === "yoga" && <LotusIcon aria-hidden="true" />}
                  {day.count > 1 && <b>{day.count}</b>}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {coach.suggestions.length > 0 && !state.profile.buddyAnchor && !yogaOnly && <Link href="/progress?view=overview#coach" className="today-recovery today-coach ui-card ui-card--pad-md">
        <span className="today-recovery-icon"><Sparkles aria-hidden="true" /></span>
        <span className="today-recovery-text"><strong>Coach review: {coach.suggestions.length === 1 ? coach.suggestions[0].title : `${coach.suggestions.length} ideas for your plan`}</strong><small>From how your last few weeks went. You approve each one.</small></span>
        <ChevronRight aria-hidden="true" />
      </Link>}

      <Link href="/recovery" className="today-recovery ui-card ui-card--pad-md">
        <span className="today-recovery-icon"><Activity aria-hidden="true" /></span>
        <span className="today-recovery-text"><strong>{completed.length ? `${ready} of ${recovery.length} muscle groups ready` : "Fresh start"}</strong><small>{completed.length ? recoveryLine(recovery) : "Every muscle is ready to train."}</small></span>
        <ChevronRight aria-hidden="true" />
      </Link>

      <MobilitySuggestion />
      {!yogaOnly && !yogaToday && <YogaSuggestionCard label="Yoga · Rozi suggests" unlessMobility />}
    </section>
  );
}
