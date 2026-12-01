"use client";

/* eslint-disable @next/next/no-img-element -- small static Rozi picture */
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { hourIn, shiftDate, weekdayOf } from "@/lib/dates";
import { BREATH_PATTERNS, YOGA_FLOWS, flowMinutes, isLegDay, yogaFlow, yogaSuggestion, type YogaSuggestion as Pick } from "@/lib/yoga";
import { sessionForDate, useFitTrack } from "./fit-track-provider";
import { useMobilityPick } from "./mobility-suggestion";

/**
 * "Rozi suggests" yoga card (Phase 2, 2026-11-26) for Home and the Yoga tab. Reads the latest check-in (energy,
 * soreness, pain), yesterday's workout, the person's reasons, their typical day and the time; see yogaSuggestion().
 * The link opens the flow or breathing straight away on the Yoga tab.
 */
export function YogaSuggestionCard({ label = "Rozi suggests", unlessMobility = false }: { label?: string; unlessMobility?: boolean }) {
  const { state, currentDate, yogaDays } = useFitTrack();
  const mobility = useMobilityPick();
  const [hour, setHour] = useState<number | null>(null);
  // The hour comes from the phone's clock after the first paint, so the server page and the phone agree.
  useEffect(() => { const timer = window.setTimeout(() => setHour(hourIn(state.profile.timeZone)), 0); return () => window.clearTimeout(timer); }, [state.profile.timeZone]);
  // On Home, one suggestion at a time: the mobility card wins until people choose Strength, Yoga or Both (Phase 2).
  if (hour === null || (unlessMobility && mobility)) return null;

  const recent = [0, 1, 2].map((back) => sessionForDate(state, shiftDate(currentDate, -back))).filter(Boolean);
  const checkIn = recent.slice(0, 2).find((session) => session?.checkIn)?.checkIn;
  const pain = recent.some((session) => session?.checkIn?.pain || session?.review?.discomfort);
  const yesterday = sessionForDate(state, shiftDate(currentDate, -1));
  const pick = yogaSuggestion({
    hour,
    restDay: !state.profile.trainingDays.includes(weekdayOf(currentDate)),
    pain,
    soreness: checkIn?.soreness,
    energy: checkIn?.energy,
    legDayYesterday: yesterday?.status === "completed" && isLegDay(yesterday.plan.focus),
    stressed: /manage stress/i.test(state.profile.why ?? ""),
    seatedDay: state.profile.dailyActivity === "seated",
    doneToday: yogaDays.includes(currentDate),
  });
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
  const { state, currentDate, yogaDays } = useFitTrack();
  const [hour, setHour] = useState<number | null>(null);
  useEffect(() => { const timer = window.setTimeout(() => setHour(hourIn(state.profile.timeZone)), 0); return () => window.clearTimeout(timer); }, [state.profile.timeZone]);
  const done = yogaDays.includes(currentDate);
  const yogaDay = (state.profile.yogaDays ?? []).includes(weekdayOf(currentDate));
  const recent = [0, 1].map((back) => sessionForDate(state, shiftDate(currentDate, -back)));
  const checkIn = recent.find((session) => session?.checkIn)?.checkIn;
  const pick = hour === null ? null : yogaSuggestion({ hour, restDay: !yogaDay, pain: recent.some((session) => session?.checkIn?.pain), soreness: checkIn?.soreness, energy: checkIn?.energy, stressed: /manage stress/i.test(state.profile.why ?? ""), seatedDay: state.profile.dailyActivity === "seated" });
  // No specific reason today: a different flow each day, so the week has variety.
  const dayNumber = Math.floor(Date.parse(`${currentDate}T12:00:00Z`) / 86_400_000);
  const rotation = YOGA_FLOWS[dayNumber % YOGA_FLOWS.length];
  const flowId = pick?.kind === "flow" ? pick.flowId : rotation.id;
  const flow = yogaFlow(flowId) ?? rotation;
  const breathing = pick?.kind === "breath";
  const href = breathing ? `/yoga?breath=${pick.patternId}` : `/yoga?flow=${flow.id}`;
  return (
    <section className="ui-card ui-card--pad-lg yoga-today" aria-labelledby="yoga-today-title">
      <img className="yoga-today-rozi" src={done ? "/rozi/yoga-done.webp" : flow.id === "calm-before-bed" ? "/rozi/yoga-bedtime.webp" : "/rozi/yoga-tree.webp"} alt="" width={120} height={120} />
      <div className="yoga-today-copy">
        <p className="yoga-today-tag">{done ? "Yoga done today" : yogaDay ? "Today's yoga" : "Yoga any time"}</p>
        <h3 id="yoga-today-title">{done ? "Lovely work" : breathing ? BREATH_PATTERNS.find((item) => item.id === pick.patternId)?.title : flow.title}</h3>
        <p className="yoga-today-meta">{done ? "Your streak is safe. Rest, or try another flow." : pick?.reason ?? `${flowMinutes(flow)} min · ${flow.blurb}`}</p>
      </div>
      <Link className="button button-primary yoga-today-cta" href={done ? "/yoga" : href}>{done ? "Open Yoga" : breathing ? "Start breathing" : `Start · ${flowMinutes(flow)} min`} <ArrowRight aria-hidden="true" /></Link>
      {footer}
    </section>
  );
}
