// Rozi pictures for "Rozi is building your plan" (2026-12-02): transparent 1254 px PNGs → 560 px WebP, with the faint
// haze around them removed. Usage: node scripts/build-plan-rozi.mjs "<folder with the PNGs>"
import { join } from "node:path";
import sharp from "sharp";

const SOURCE = process.argv[2];
const FILES = {
  "1-listen": "Rozi’s Curious Listening Pose.png",
  "2-sort": "Rozi’s Playful Juggling Icons.png",
  "3-build": "Cheerful Mascot Building Glowing Steps.png",
  "4-polish": "Fluffy Mascot Polishing a Glowing Star.png",
  "5-ready": "Joyful Fluffy Mascot Holding a Star.png",
};
const HAZE = 28; // alpha below this is haze, not fur
for (const [name, file] of Object.entries(FILES)) {
  const { data, info } = await sharp(join(SOURCE, file)).resize(560, 560).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 3; i < data.length; i += 4) data[i] = Math.max(0, Math.round(((data[i] - HAZE) * 255) / (255 - HAZE)));
  const out = await sharp(data, { raw: info }).webp({ quality: 86 }).toFile(`public/rozi/plan/v1/${name}.webp`);
  console.log(name, `${Math.round(out.size / 1024)} KB`);
}
