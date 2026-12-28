"use client";

import type { KeyboardEvent } from "react";
import type { StreakDay } from "@/lib/streak";

/** What the trail draws for one day: the streak status, or a planned/free day still to come. */
export type TrailDay = StreakDay | "planned";

const COL = 55.3;
const ROW = 100;
const TOP = 72;

function point(row: number, col: number) {
  const c = row % 2 === 0 ? col : 6 - col;
  return { x: 34 + c * COL, y: TOP + row * ROW + 7 * Math.sin(col * 1.1 + row) };
}

/** A smooth stretch between two neighbouring days; a row change makes a U-turn at the side. */
function segment(a: { x: number; y: number }, b: { x: number; y: number }, turn: boolean): string {
  if (!turn) {
    const dx = (b.x - a.x) / 2;
    return `M${a.x} ${a.y} C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
  }
  const side = a.x > 200 ? 58 : -58;
  return `M${a.x} ${a.y} C${a.x + side} ${a.y} ${b.x + side} ${b.y} ${b.x} ${b.y}`;
}

function segmentClass(from: TrailDay, to: TrailDay, toDate: string, today: string, flag: string | null): string {
  if (toDate > today) return flag && toDate > flag ? "trail-seg is-later" : "trail-seg is-ahead";
  if (from === "missed" || to === "missed") return "trail-seg is-gap";
  if (from === "paused" || to === "paused") return "trail-seg is-paused";
  if (from === "before" || to === "before") return "trail-seg is-later";
  return "trail-seg is-done";
}

function Stone({ status, isToday }: { status: TrailDay; isToday: boolean }) {
  if (isToday && status !== "done") return <><circle r="22" className="stone-halo" /><circle r="17" className="stone-today" /></>;
  switch (status) {
    case "done": return <><ellipse cy="15" rx="14" ry="4" className="stone-shadow" /><circle r="17" fill="url(#trail-done)" /><ellipse cx="-5" cy="-8" rx="7" ry="4" className="stone-shine" /><path d="M-5.5 .5l3.8 3.8 7.4-7.8" className="stone-icon dark" /></>;
    case "repaired": return <><ellipse cy="15" rx="14" ry="4" className="stone-shadow" /><circle r="17" fill="url(#trail-repaired)" /><g transform="rotate(-40)"><rect x="-10" y="-4.5" width="20" height="9" rx="4.5" className="stone-plaster" /><circle cx="-2.5" r="1" className="stone-plaster-dot" /><circle cx="2.5" r="1" className="stone-plaster-dot" /></g></>;
    case "rest": return <><circle r="11" className="stone-rest" /><path d="M4.6 2.2A5.4 5.4 0 1 1-1.8-4.6a4 4 0 0 0 6.4 6.8z" className="stone-moon" /></>;
    case "paused": return <><circle r="13" className="stone-paused" /><path d="M-2.8-4.5v9M2.8-4.5v9" className="stone-icon light" /></>;
    case "missed": return <><circle r="9" className="stone-missed" /><circle r="1.8" className="stone-missed-dot" /></>;
    case "planned": return <circle r="12" className="stone-planned" />;
    default: return <circle r="3" className="stone-free" />;
  }
}

/**
 * The streak trail (2026-12-04): the month as one winding path, a week per row, back and forth like a board game.
 * Done stretches glow; a missed day only fades the path; Rozi stands on today; a flag marks the next milestone.
 */
export function StreakTrail({ weeks, statusOf, today, flag, flagLabel, selected, onSelect, describe }: {
  weeks: Array<Array<string | null>>;
  statusOf: (date: string) => TrailDay;
  today: string;
  flag: string | null;
  flagLabel: string;
  selected: string | null;
  onSelect: (date: string) => void;
  describe: (date: string) => string;
}) {
  const cells = weeks.flatMap((week, row) => week.map((date, col) => (date ? { date, ...point(row, col), row } : null))).filter((cell) => cell !== null);
  const height = TOP + (weeks.length - 1) * ROW + 52;
  const key = (event: KeyboardEvent, date: string) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(date); }
  };
  const todayCell = cells.find((cell) => cell.date === today);
  const flagCell = flag ? cells.find((cell) => cell.date === flag) : undefined;

  return (
    <svg className="streak-trail" viewBox={`0 0 400 ${height}`} role="group" aria-label="Streak trail">
      <defs>
        <radialGradient id="trail-done" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffc29a" /><stop offset=".55" stopColor="#ff8a4c" /><stop offset="1" stopColor="#e85a24" /></radialGradient>
        <radialGradient id="trail-repaired" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#ffe7a3" /><stop offset=".6" stopColor="#f2c14e" /><stop offset="1" stopColor="#cf9a1f" /></radialGradient>
        <filter id="trail-blur"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {cells.slice(1).map((cell, index) => {
        const from = cells[index];
        const d = segment(from, cell, from.row !== cell.row);
        const cls = segmentClass(statusOf(from.date), statusOf(cell.date), cell.date, today, flag);
        return <g key={cell.date}>{cls.endsWith("is-done") && <path d={d} className="trail-seg is-glow" />}<path d={d} className={cls} /></g>;
      })}
      {flagCell && <g transform={`translate(${flagCell.x} ${flagCell.y})`} className="trail-flag" aria-hidden="true">
        <g transform="translate(0 3) scale(1.25)"><path d="M0-12V-50" className="trail-flag-pole" /><path d="M1-50h24l-6 8 6 8H1z" fill="url(#trail-done)" /><text x="13" y="-38.5">{flagLabel}</text></g>
      </g>}
      {cells.map((cell) => {
        const status = statusOf(cell.date);
        const isToday = cell.date === today;
        const big = status === "done" || status === "repaired" || isToday;
        return (
          <g key={cell.date} transform={`translate(${cell.x} ${cell.y})`} className={`trail-stone ${selected === cell.date ? "is-selected" : ""}`}
            role="button" tabIndex={0} aria-label={describe(cell.date)} aria-pressed={selected === cell.date} onClick={() => onSelect(cell.date)} onKeyDown={(event) => key(event, cell.date)}>
            <circle r="26" className="stone-hit" />
            {selected === cell.date && <circle r="23" className="stone-selected" />}
            <Stone status={status} isToday={isToday} />
            {isToday && status !== "done"
              ? <text y="4.5" className="stone-today-num">{Number(cell.date.slice(8))}</text>
              : <text y={!big ? 24 : selected === cell.date ? 36 : 30} className={`stone-date ${big ? "is-strong" : ""}`}>{Number(cell.date.slice(8))}</text>}
          </g>
        );
      })}
      {todayCell && <image href="/rozi/cheer.webp" x={todayCell.x > 300 ? todayCell.x - 62 : todayCell.x + 8} y={todayCell.y - 66} width="54" height="54" className="trail-rozi" aria-hidden="true" />}
    </svg>
  );
}
