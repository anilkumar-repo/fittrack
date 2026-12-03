"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, ChevronRight, Flame, MessageCircle, Minus, Pencil, Send } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { PageTop } from "@/components/ui/page-top";
import { dateLabel } from "@/lib/dates";
import { sidePicture, startingSide } from "@/lib/muscle-images";
import { GROUP_LABELS, GROUP_REGIONS, recoveryWords } from "@/lib/recovery";
import type { RoziMoment } from "@/lib/rozi";
import type { WorkoutSession } from "@/lib/types";
import { useFitTrack } from "./fit-track-provider";
import { coolDownLink } from "./mobility-suggestion";
import { useRecovery } from "./recovery-carousel";
import { Rozi } from "./rozi";

/** How many moves show before "Show all": the page then fits one phone screen. */
const FIRST_MOVES = 3;

/**
 * A finished workout (approved sample, 2026-12-03): Home's mint card with the main action, the moves, when the muscles
 * are ready again, then the streak and the cool-down as two small cards. Everything comes from what was logged.
 */
export function WorkoutDone({ session, moment, streak, setsDone, post, onEdit, onPost, onShare }: {
  session: WorkoutSession; moment: RoziMoment; streak: number; setsDone: number;
  /** open = can be posted · posted = already in the feed · null = not available (sample mode, or over a week ago). */
  post: "open" | "posted" | null;
  onEdit: () => void; onPost: () => void;
  /** Absent in sample mode. */
  onShare?: () => void;
}) {
  const { currentDate, figure } = useFitTrack();
  const { recovery } = useRecovery();
  const [all, setAll] = useState(false);
  const [title, ...rest] = session.plan.title.split(" · ");
  const moves = session.plan.exercises.map((exercise) => {
    const log = session.exerciseLogs.find((item) => item.exerciseId === exercise.id);
    const sets = log?.sets.filter((set) => set.completed).length ?? 0;
    return { id: exercise.id, name: log?.substitutionName || exercise.name, sets, done: log?.status === "completed" || log?.status === "partial" };
  });
  const movesDone = moves.filter((move) => move.done).length;
  // The muscle group this workout trained most, while it is still recovering from it.
  const worked = recovery.filter((item) => item.lastTrained === session.date && item.readyOn).sort((a, b) => b.lastSets - a.lastSets)[0];
  const regions = worked ? GROUP_REGIONS[worked.group] : [];
  const pictures = (["front", "back"] as const).map((side) => sidePicture(figure, side, regions.find((region) => startingSide(region) === side) ?? regions[0]));
  const cool = coolDownLink(`${session.plan.focus} ${session.plan.title}`);
  const day = session.date === currentDate;

  return (
    <div className="done-page">
      <PageTop back="/" title={day ? "Today’s workout" : "Workout"} sub={dateLabel(session.date, { weekday: "long", month: "short", day: "numeric" })}
        action={<button type="button" className="icon-button" aria-label="Edit entries" onClick={onEdit}><Pencil aria-hidden="true" /></button>} />

      <Card padding="lg" className="today-hero is-featured is-done" aria-labelledby="done-title">
        <Rozi mood={moment.mood} size={120} priority className="today-rozi" />
        <div className="today-hero-copy">
          <p className="today-tag"><Check aria-hidden="true" />{moment.title}</p>
          <h2 id="done-title" className="today-title">{title}</h2>
          {rest.length > 0 && <p className="today-sub">{rest.join(" · ")}</p>}
        </div>
        <div className={`today-chips ${session.review ? "" : "two"}`}><Chip>{movesDone} {movesDone === 1 ? "move" : "moves"}</Chip><Chip>{setsDone} {setsDone === 1 ? "set" : "sets"}</Chip>{session.review && <Chip>Effort {session.review.effort}/10</Chip>}</div>
        {(post || onShare) && <div className="done-share">
          {post === "open" && <Button variant="primary" size="lg" block icon={<i className="cta-arrow"><Send aria-hidden="true" /></i>} onClick={onPost}>Post to feed</Button>}
          {post === "posted" && <ButtonLink href="/feed" variant="primary" size="lg" block icon={<i className="cta-arrow"><Check aria-hidden="true" /></i>}>Posted · See feed</ButtonLink>}
          {onShare && <button type="button" className={`done-chat ${post ? "" : "wide"}`} aria-label="Share to chat" onClick={onShare}><MessageCircle aria-hidden="true" />{!post && "Share to chat"}</button>}
        </div>}
      </Card>

      <section className="panel done-moves" aria-labelledby="done-moves-title">
        <h3 id="done-moves-title">{movesDone} of {moves.length} moves done</h3>
        <ol id="done-moves">
          {(all ? moves : moves.slice(0, FIRST_MOVES)).map((move) => <li key={move.id} className={move.done ? "" : "skipped"}>
            <i aria-hidden="true">{move.done ? <Check /> : <Minus />}</i><span>{move.name}</span><small>{move.sets ? `${move.sets} ${move.sets === 1 ? "set" : "sets"}` : "Not done"}</small>
          </li>)}
        </ol>
        {moves.length > FIRST_MOVES && <button type="button" className="text-button" aria-expanded={all} aria-controls="done-moves" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${moves.length}`}</button>}
      </section>

      {worked?.readyOn && <Link href="/recovery" className="panel done-recovery">
        {pictures[0] && pictures[1] && <span className="done-figures" aria-hidden="true">{pictures.map((picture) => picture && <Image key={picture.src} src={picture.src} width={picture.width} height={picture.height} alt="" sizes="60px" loading="eager" />)}</span>}
        <span>
          <small>{worked.status === "sore" ? "Sore" : `${GROUP_LABELS[worked.group]} ready again`}</small>
          <strong>{worked.status === "sore" ? `Go easy on ${GROUP_LABELS[worked.group].toLowerCase()}` : dateLabel(worked.readyOn, { weekday: "long", month: "short", day: "numeric" })}</strong>
          <em>{recoveryWords(worked, recovery, currentDate).todo}</em>
        </span>
        <ChevronRight aria-hidden="true" />
      </Link>}

      <div className="done-small">
        <Link href="/streak" className="panel"><i aria-hidden="true"><Flame /></i><span><strong>{streak > 0 ? `${streak} in a row` : "My streak"}</strong><small>{streak > 0 ? "My streak" : "See calendar"}</small></span></Link>
        <Link href={cool.href} className="panel"><Image src={cool.picture} alt="" width={420} height={210} sizes="60px" loading="eager" /><span><strong>Cool down</strong><small>{cool.minutes} min</small></span></Link>
      </div>
    </div>
  );
}
