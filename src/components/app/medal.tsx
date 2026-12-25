import { useId } from "react";
import { Award, CalendarCheck, Dumbbell, Flame, Flower2, Leaf, Medal as MedalIcon, Mountain, Sparkles, Sun, Trophy, Zap, type LucideIcon } from "lucide-react";
import type { AchievementId } from "@/lib/achievements";

type Metal = "bronze" | "silver" | "gold";

/** Each badge's icon and metal: first steps are bronze, steady work silver, the long hauls gold (Phase 4, 2026-12-25). */
const MEDALS: Record<AchievementId, [LucideIcon, Metal]> = {
  "first-workout": [Sparkles, "bronze"], "full-week": [CalendarCheck, "bronze"], "first-load": [Dumbbell, "bronze"], "first-flow": [Leaf, "bronze"],
  "five-workouts": [MedalIcon, "silver"], "two-weeks": [Flame, "silver"], "ten-workouts": [Award, "silver"], "yoga-week": [Sun, "silver"],
  "four-weeks": [Zap, "gold"], "twenty-five-workouts": [Trophy, "gold"], "yoga-100": [Flower2, "gold"], "yoga-challenge": [Mountain, "gold"],
};

/** A badge as a medal on a green ribbon; a grey dashed circle until it is earned. Decorative: the name sits beside it. */
export function Medal({ id, earned }: { id: AchievementId; earned: boolean }) {
  const fill = useId();
  const [Icon, metal] = MEDALS[id];
  return (
    <span className={`medal ${earned ? "" : "locked"}`} aria-hidden="true">
      <svg viewBox="0 0 78 82">
        {earned ? <>
          <defs><linearGradient id={fill} x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: `var(--${metal}-a)` }} /><stop offset="1" style={{ stopColor: `var(--${metal}-b)` }} /></linearGradient></defs>
          <path d="M22 44 14 80l12-6 8 7 5-30Z" fill="var(--ribbon-a)" />
          <path d="M56 44l8 36-12-6-8 7-5-30Z" fill="var(--ribbon-b)" />
          <circle cx="39" cy="36" r="32" fill={`url(#${fill})`} />
          <circle cx="39" cy="36" r="25" fill="none" stroke={`var(--${metal}-line)`} strokeOpacity=".45" strokeWidth="1.5" />
        </> : <circle cx="39" cy="36" r="31" fill="var(--surface-3)" stroke="var(--line-strong)" strokeWidth="1.5" strokeDasharray="4 4" />}
      </svg>
      <Icon />
    </span>
  );
}
