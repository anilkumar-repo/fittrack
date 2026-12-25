"use client";

/* eslint-disable @next/next/no-img-element -- small static Rozi picture */
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { hourIn, shiftDate, weekdayOf } from "@/lib/dates";
import { BREATH_PATTERNS, YOGA_FLOWS, flowMinutes, isLegDay, yogaFlow, yogaSuggestion, type YogaSuggestion as Pick } from "@/lib/yoga";
import { sessionForDate, useFitTrack } from "./fit-track-provider";
import { useMobilityPick } from "./mobility-suggestion";

/** Another flow each day when nothing special is suggested, so the week has variety. */
function flowOfTheDay(date: string) {
  return YOGA_FLOWS[Math.floor(Date.parse(`${date}T12:00:00Z`) / 86_400_000) % YOGA_FLOWS.length];
}

/**
 * Today's yoga, picked once for Home and the Yoga tab so the two never disagree (Phase 4, 2026-12-25). Reads the latest
 * check-in (energy, soreness, pain), yesterday's workout, the person's reasons, their typical day and the time.
 * `ready` is false on the first paint: the hour comes from the phone's clock, so the server page and the phone agree.
 */
export function useTodaysYoga() {
  const { state, currentDate, yogaDays } = useFitTrack();
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => { const timer = window.setTimeout(() => setHour(hourIn(state.profile.timeZone)), 0); return () => window.clearTimeout(timer); }, [state.profile.timeZone]);
  const done = yogaDays.includes(currentDate);
  const weekday = weekdayOf(currentDate);
  const yogaDay = (state.profile.yogaDays ?? []).includes(weekday);
  const recent = [0, 1, 2].map((back) => sessionForDate(state, shiftDate(currentDate, -back)));
  const checkIn = recent.slice(0, 2).find((session) => session?.checkIn)?.checkIn;
  const yesterday = recent[1];
  const pick = hour === null ? null : yogaSuggestion({
    hour,
    restDay: !yogaDay && state.profile.trainingDays.length > 0 && !state.profile.trainingDays.includes(weekday),
    pain: recent.some((session) => session?.checkIn?.pain || session?.review?.discomfort),
    soreness: checkIn?.soreness,
    energy: checkIn?.energy,
    legDayYesterday: yesterday?.status === "completed" && isLegDay(yesterday.plan.focus),
    stressed: /manage stress/i.test(state.profile.why ?? ""),
    seatedDay: state.profile.dailyActivity === "seated",
    doneToday: done,
  });
  const breath = pick?.kind === "breath" ? BREATH_PATTERNS.find((item) => item.id === pick.patternId) : undefined;
  const flow = (pick?.kind === "flow" && yogaFlow(pick.flowId)) || flowOfTheDay(currentDate);
  return { ready: hour !== null, done, yogaDay, pick, flow, breath };
}

/**
 * "Rozi suggests" yoga card (Phase 2, 2026-11-26) for Home; see useTodaysYoga(). The link opens the flow or breathing straight away on the Yoga tab.
 */
export function YogaSuggestionCard({ label = "Rozi suggests", unlessMobility = false }: { label?: string; unlessMobility?: boolean }) {
  const { pick } = useTodaysYoga();
  const mobility = useMobilityPick();
  // On Home, one suggestion at a time: the mobility card wins until people choose Strength, Yoga or Both (Phase 2).
  if (unlessMobility && mobility) return null;
  if (!pick) return null;
  const { href, title, art } = describe(pick);
  return (
    <Link href={href} className="suggest-card yoga-suggest">
      <span className="suggest-art"><img src={art} alt="" width={140} height={140} /></span>
      <span className="suggest-copy"><small>{label}</small><strong>{title}</strong><em>{pick.reason}</em></span>
      <ArrowRight aria-hidden="true" />
    </Link>
  );
}

function describe(pick: Pick): { href: string; title: string; art: string } {
  if (pick.kind === "breath") {
    const pattern = BREATH_PATTERNS.find((item) => item.id === pick.patternId);
    return { href: `/yoga?breath=${pick.patternId}`, title: pattern?.title ?? "Breathing", art: "/rozi/yoga-breathe-in.webp" };
  }
  const flow = yogaFlow(pick.flowId);
  const art = pick.flowId === "calm-before-bed" ? "/rozi/yoga-bedtime.webp" : "/rozi/yoga-tree.webp";
  return { href: `/yoga?flow=${pick.flowId}`, title: flow ? `${flow.title} · ${flowMinutes(flow)} min` : "Yoga", art };
}

/**
 * "Today's yoga" (Phase 2): the main card on Home for yoga-only people, and an extra card on yoga days for "Both".
 * Shows today's flow (Rozi's suggestion, or a different flow each day), or "Done" after one.
 */
export function YogaTodayCard({ footer }: { footer?: React.ReactNode }) {
  const { done, yogaDay, pick, flow, breath } = useTodaysYoga();
  const href = breath ? `/yoga?breath=${breath.id}` : `/yoga?flow=${flow.id}`;
  return (
    <section className="ui-card ui-card--pad-lg yoga-today" aria-labelledby="yoga-today-title">
      <img className="yoga-today-rozi" src={done ? "/rozi/yoga-done.webp" : flow.id === "calm-before-bed" ? "/rozi/yoga-bedtime.webp" : "/rozi/yoga-tree.webp"} alt="" width={120} height={120} />
      <div className="yoga-today-copy">
        <p className="yoga-today-tag">{done ? "Yoga done today" : yogaDay ? "Today's yoga" : "Yoga any time"}</p>
        <h3 id="yoga-today-title">{done ? "Lovely work" : breath ? breath.title : flow.title}</h3>
        <p className="yoga-today-meta">{done ? "Your streak is safe. Rest, or try another flow." : pick?.reason ?? `${flowMinutes(flow)} min · ${flow.blurb}`}</p>
      </div>
      {/* The main button only for yoga-only people (they get the footer); under a workout it stays quiet, so Home has one main button. */}
      <Link className={`button yoga-today-cta ${footer && !done ? "button-primary live-next" : "button-subtle"}`} href={done ? "/yoga" : href}><span>{done ? "Open Yoga" : breath ? "Start breathing" : `Start · ${flowMinutes(flow)} min`}</span><i aria-hidden="true"><ArrowRight /></i></Link>
      {footer}
    </section>
  );
}
