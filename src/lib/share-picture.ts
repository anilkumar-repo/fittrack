import { kgToDisplay, type WeightUnit } from "./logging.ts";
import type { WorkoutRecap } from "./insights.ts";
import type { WorkoutSession } from "./types";

/** What the share picture says (the owner's pick 2B, 2026-12-25). Weights and the name are only there when switched on. */
export interface ShareText { title: string; badge: [string, string]; lines: string[]; name: string | null }

const plural = (value: number, word: string) => `${value} ${word}${value === 1 ? "" : "s"}`;

/** The heaviest finished set of the day, for "Show weights" on a day without a record. */
export function heaviestSet(session: WorkoutSession): { name: string; kg: number } | null {
  let top: { name: string; kg: number } | null = null;
  for (const log of session.exerciseLogs) {
    const name = log.substitutionName || session.plan.exercises.find((exercise) => exercise.id === log.exerciseId)?.name;
    for (const set of log.sets) if (name && set.completed && set.loadKg && set.loadKg > (top?.kg ?? 0)) top = { name, kg: set.loadKg };
  }
  return top;
}

export function shareText({ session, bests, streak, name, showWeights, unit }: {
  session: WorkoutSession; bests: WorkoutRecap["bests"]; streak: number;
  /** Null keeps the name off the picture. */
  name: string | null; showWeights: boolean; unit: WeightUnit;
}): ShareText {
  const [main, about] = session.plan.title.split(" · ");
  const moves = session.exerciseLogs.filter((log) => log.status === "completed" || log.status === "partial").length;
  const sets = session.exerciseLogs.reduce((sum, log) => sum + log.sets.filter((set) => set.completed).length, 0);
  const weight = (kg: number) => (showWeights ? `, ${kgToDisplay(kg, unit)} ${unit}` : "");
  const top = heaviestSet(session);
  return {
    // "Foundation A · Full body" reads "Full body"; a long muscle list ("Push A · Chest, shoulders, triceps") reads "Push".
    title: `${about && !about.includes(",") ? about : main.replace(/ [A-C]$/, "")}, done!`,
    badge: streak > 1 ? [String(streak), "in a row!"] : streak === 1 ? ["Streak", "started!"] : ["Nice", "work!"],
    lines: [plural(moves, "move"), plural(sets, "set"),
      ...(bests[0] ? [`New best: ${bests[0].name}${weight(bests[0].nowKg)}`] : showWeights && top ? [`Heaviest: ${top.name}${weight(top.kg)}`] : [])],
    name,
  };
}

const picture = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = () => reject(new Error(`Could not load ${src}`));
  image.src = src;
});

/**
 * Draws the picture: a notebook page on orange, 1080×1920 (a phone story). Drawn on the phone; nothing is uploaded.
 * All numbers are on the approved sample's 360×640 grid. The top 84 and bottom 112 stay free for the story app's own buttons.
 */
export async function drawSharePicture(canvas: HTMLCanvasElement, text: ShareText): Promise<void> {
  const root = getComputedStyle(document.documentElement);
  const hand = `${root.getPropertyValue("--font-hand")}, cursive`;
  const app = root.getPropertyValue("--font-app");
  const [rozi, logo] = await Promise.all([picture("/rozi/point.webp"), picture("/icons/logo-r.webp"),
    document.fonts.load(`37px ${hand}`), document.fonts.load(`900 15px ${app}`)]);
  canvas.width = 1080; canvas.height = 1920;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("No canvas");
  c.scale(3, 3);
  c.imageSmoothingQuality = "high";

  const orange = c.createLinearGradient(125, 0, 235, 640);
  orange.addColorStop(0, "#ff9f74"); orange.addColorStop(1, "#dc5a2c");
  c.fillStyle = orange; c.fillRect(0, 0, 360, 640);

  // The page: 312×444, tilted a little.
  c.translate(180, 306); c.rotate(-1.6 * Math.PI / 180); c.translate(-156, -222);
  c.save();
  c.shadowColor = "rgba(90, 30, 8, .35)"; c.shadowBlur = 120; c.shadowOffsetY = 54;
  c.fillStyle = "#fffbf2"; c.beginPath(); c.roundRect(0, 0, 312, 444, 18); c.fill();
  c.restore();
  c.fillStyle = "rgba(120, 150, 200, .22)";
  for (let y = 31; y < 444; y += 32) c.fillRect(0, y, 312, 1);
  c.strokeStyle = "#3a3a3a"; c.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const x = 30 + i * (242 / 7);
    c.beginPath(); c.moveTo(x + 1.5, 14); c.lineTo(x + 1.5, -7); c.arc(x + 5, -8, 3.5, Math.PI, 0); c.lineTo(x + 8.5, 14); c.stroke();
  }

  /** Writes in the notebook hand, smaller when it has to fit, and cut with "…" when even that is too long. */
  const write = (words: string, x: number, y: number, size: number, width: number, least: number) => {
    let shown = words;
    const measure = (at: number) => { c.font = `${at}px ${hand}`; return c.measureText(shown).width; };
    let at = size;
    while (measure(at) > width && at > least) at -= 0.5;
    while (measure(at) > width && shown.length > 1) shown = `${shown.slice(0, -2).trimEnd()}…`;
    c.fillText(shown, x, y);
  };
  c.textBaseline = "middle";
  c.fillStyle = "#b4532f"; write(text.title, 18, 57, 37, 276, 24);
  c.drawImage(rozi, 4, 76, 150, 150);

  // The streak, circled in pen.
  c.save();
  c.font = `29px ${hand}`;
  const wide = Math.max(...text.badge.map((line) => c.measureText(line).width)) + 32;
  c.translate(292 - wide / 2, 151); c.rotate(-4 * Math.PI / 180);
  c.strokeStyle = "#e8643e"; c.lineWidth = 3; c.lineCap = "round";
  c.beginPath(); c.ellipse(0, 0, (wide + 12) * .47, 91 * .455, 0, 0, Math.PI * 2 * .92); c.stroke();
  c.fillStyle = "#3a2a22"; c.textAlign = "center";
  c.fillText(text.badge[0], 0, -14); c.fillText(text.badge[1], 0, 15.5);
  c.restore();

  text.lines.forEach((line, index) => {
    const y = 244.5 + index * 32;
    c.fillStyle = "#4e9a4a"; c.beginPath(); c.roundRect(18, y - 11.5, 23, 23, 6); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); c.moveTo(24, y + .5); c.lineTo(27.7, y + 4.2); c.lineTo(35.3, y - 4); c.stroke();
    c.fillStyle = "#3a2a22"; write(line, 50, y, 20, 246, 15);
  });

  c.save(); c.beginPath(); c.roundRect(18, 401, 27, 27, 8); c.clip(); c.drawImage(logo, 18, 401, 27, 27); c.restore();
  c.fillStyle = "#3a2a22"; c.font = `900 15px ${app}`; c.fillText("RozFit", 52, 415);
  if (text.name) { c.textAlign = "right"; write(text.name, 294, 415, 22, 150, 15); }
}
