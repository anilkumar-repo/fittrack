/**
 * Builds the yoga pictures (Phase 1, 2026-11-26; docs/YOGA_PLAN.md).
 *
 * Poses: design/yoga-incoming/{pose id}-{f|m}.png (black background) → public/yoga/v1/{pose id}-{f|m}.webp
 *   The black background is cut out by a flood fill from the picture's edges (so dark hair, leggings and shadows inside
 *   the figure stay solid, like scripts/build-figures.mjs), trimmed to the figure and mat, and fitted onto one square
 *   canvas so every pose sits the same way in its card.
 * Rozi: design/rozi-incoming/yoga-*.png (already transparent) → public/rozi/yoga-*.webp, trimmed and squared.
 *
 * Moving loops (Phase 4, 2026-12-01): design/yoga-incoming/frames/{pose id}-{f|m}-strip.png, one picture with 3 equal
 *   square panels → public/yoga/frames/v1/{pose id}-{f|m}-{n}.webp and the list src/lib/yoga-frames.ts. Each panel gets
 *   the same cut-out as the poses; the three frames of one pose and person share one crop box (the union of the
 *   figures) so the body and the mat never jump. A pose gets a loop only when both people's frames exist.
 *
 * Usage: node scripts/build-yoga.mjs                  every pose picture and the Rozi pictures
 *        node scripts/build-yoga.mjs crow-pose …      only these poses (so other pictures aren't rewritten)
 *        node scripts/build-yoga.mjs --frames         the moving loops
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const POSES_IN = "design/yoga-incoming";
const POSES_OUT = "public/yoga/v1";
const ROZI_IN = "design/rozi-incoming";
const ROZI_OUT = "public/rozi";
const SIZE = 720; // square canvas, px
const PAD = 0.04; // empty space around the figure, as a share of the canvas
const BACKGROUND_MAX = 6; // the background is pure black (0–3); anything brighter is the figure (dark hair is often 8–25)
const EDGE_BAND = 3;
const GLOW_BAND = 14; // the teal glow's halo fades out within this many pixels of the background
const ENCLOSED_MAX = 6; // an enclosed patch this dark…
const ENCLOSED_MIN = 12000; // …and at least this many pixels is background
const GAP_MIN = 300; // a smaller enclosed patch is background when its surroundings are bright (see cutOut)
const GAP_RING = 20; // average brightness just outside the patch: gaps 20–33, dark hair 10–15

async function cutOut(file, enclosedMin = ENCLOSED_MIN, gapMin = GAP_MIN) {
  // `file` is a path or a PNG buffer (a panel cut from a strip). Strip panels are drawn smaller, so the gaps the body
  // encloses are smaller too: they pass a lower `enclosedMin`.
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const bright = (i) => Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  const background = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1);
  while (stack.length) {
    const i = stack.pop();
    if (background[i] || bright(i) > BACKGROUND_MAX) continue;
    background[i] = 1;
    const x = i % w, y = (i - x) / w;
    if (x > 0) stack.push(i - 1); if (x < w - 1) stack.push(i + 1); if (y > 0) stack.push(i - w); if (y < h - 1) stack.push(i + w);
  }
  // Background enclosed by the body and the mat (under downward dog, between the legs in warrior II) can't be reached
  // from the edges. Large patches of near-pure black are background too; hair and leggings are dark but not this black
  // and never form patches this big.
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (background[start] || seen[start] || bright(start) > ENCLOSED_MAX) continue;
    const patch = [];
    const queue = [start];
    seen[start] = 1;
    while (queue.length) {
      const i = queue.pop();
      patch.push(i);
      const x = i % w, y = (i - x) / w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1]) {
        if (j >= 0 && !seen[j] && !background[j] && bright(j) <= ENCLOSED_MAX) { seen[j] = 1; queue.push(j); }
      }
    }
    // Smaller enclosed patches (2026-12-01): a gap between the arms and the head, or inside a triangle, is background
    // too when what surrounds it is bright (skin, top, mat: the ring averages 20+). Dark hair also has near-black
    // patches, but they sit inside more dark hair (ring 10–15), so they stay.
    let ring = 0, ringCount = 0;
    if (patch.length < enclosedMin && patch.length >= gapMin) {
      const inPatch = new Set(patch);
      for (const i of patch) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < w * h && !inPatch.has(j)) { ring += bright(j); ringCount++; }
    }
    const brightRing = ringCount > 0 && ring / ringCount >= GAP_RING;
    if (patch.length >= enclosedMin || brightRing) for (const i of patch) background[i] = 1;
  }
  // Distance band from the background: 1 = within EDGE_BAND (soft outline for everything), 2 = within GLOW_BAND
  // (only the teal glow fades out this far, so its halo doesn't leave a dark rim; hair and leggings stay solid).
  const nearEdge = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (!background[i]) continue;
    const x = i % w, y = (i - x) / w;
    for (let dy = -GLOW_BAND; dy <= GLOW_BAND; dy++) for (let dx = -GLOW_BAND; dx <= GLOW_BAND; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const j = yy * w + xx;
      const band = Math.abs(dx) <= EDGE_BAND && Math.abs(dy) <= EDGE_BAND ? 1 : 2;
      if (!nearEdge[j] || band < nearEdge[j]) nearEdge[j] = band;
    }
  }
  const teal = (i) => data[i * 3 + 1] > data[i * 3] + 10 && data[i * 3 + 2] > data[i * 3] + 10;
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const soft = Math.max(0, Math.min(255, Math.round((Math.max(r, g, b) - 14) * 255 / 40)));
    const glow = Math.max(0, Math.min(255, Math.round((Math.max(r, g, b) - 6) * 255 / 110)));
    const a = background[i] || nearEdge[i] === 1 ? soft : nearEdge[i] === 2 && teal(i) ? glow : 255;
    const k = a > 0 && a < 255 ? 255 / a : 1;
    rgba[i * 4] = Math.min(255, Math.round(r * k)); rgba[i * 4 + 1] = Math.min(255, Math.round(g * k)); rgba[i * 4 + 2] = Math.min(255, Math.round(b * k)); rgba[i * 4 + 3] = a;
  }
  return sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

/** Trims empty edges, then fits the picture inside a square canvas with even padding. */
async function square(buffer, size) {
  const trimmed = await sharp(buffer).trim({ threshold: 8 }).png().toBuffer();
  const inner = Math.round(size * (1 - PAD * 2));
  const fitted = await sharp(trimmed).resize(inner, inner, { fit: "inside" }).png().toBuffer();
  const meta = await sharp(fitted).metadata();
  const left = Math.round((size - meta.width) / 2), top = Math.round((size - meta.height) / 2);
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: fitted, left, top }]);
}

const FRAMES_IN = "design/yoga-incoming/frames";
const FRAMES_OUT = "public/yoga/frames/v1";
const FRAMES_LIST = "src/lib/yoga-frames.ts";
const PANELS = 3;
const PANEL_EDGE = 6;
// Strips drawn facing the other way from the pose's still picture are mirrored, so the loop matches the library.
const MIRROR = new Set(["bridge-pose"]);
const FRAME_GAP_MIN = 120;
const FRAME_ENCLOSED_MIN = 1200; // panels are ~724 px, so enclosed gaps are far smaller than in the 1024+ px poses // px painted black around each panel, so no divider line survives

async function buildFrames() {
  fs.mkdirSync(FRAMES_OUT, { recursive: true });
  const built = new Map(); // pose id → Set of people with all frames
  for (const file of fs.readdirSync(FRAMES_IN).filter((name) => /-(f|m)-strip\.png$/.test(name)).sort()) {
    const [, id, who] = /^(.+)-(f|m)-strip\.png$/.exec(file);
    const meta = await sharp(path.join(FRAMES_IN, file)).metadata();
    const step = Math.floor(meta.width / PANELS);
    const cuts = [];
    for (let p = 0; p < PANELS; p++) {
      const panel = await sharp(path.join(FRAMES_IN, file)).extract({ left: p * step, top: 0, width: step, height: meta.height })
        .removeAlpha().png().toBuffer();
      // Paint a thin black frame over the panel's edges (dividers), then cut out like a pose picture.
      const inner = await sharp(panel).extract({ left: PANEL_EDGE, top: PANEL_EDGE, width: step - PANEL_EDGE * 2, height: meta.height - PANEL_EDGE * 2 }).png().toBuffer();
      const clean = await sharp({ create: { width: step, height: meta.height, channels: 3, background: { r: 0, g: 0, b: 0 } } })
        .composite([{ input: inner, left: PANEL_EDGE, top: PANEL_EDGE }]).png().toBuffer();
      const cut = await cutOut(clean, FRAME_ENCLOSED_MIN, FRAME_GAP_MIN);
      cuts.push(MIRROR.has(id) ? await sharp(cut).flop().png().toBuffer() : cut);
    }
    // One shared box: the union of the three figures (with the mat).
    let box = null;
    for (const cut of cuts) {
      const { info } = await sharp(cut).trim({ threshold: 8 }).toBuffer({ resolveWithObject: true });
      const left = -info.trimOffsetLeft, top = -info.trimOffsetTop;
      const b = { left, top, right: left + info.width, bottom: top + info.height };
      console.log(`  ${id}-${who}: frame box ${b.left},${b.top} → ${b.right},${b.bottom}`);
      box = box ? { left: Math.min(box.left, b.left), top: Math.min(box.top, b.top), right: Math.max(box.right, b.right), bottom: Math.max(box.bottom, b.bottom) } : b;
    }
    for (const [index, cut] of cuts.entries()) {
      const region = await sharp(cut).extract({ left: box.left, top: box.top, width: box.right - box.left, height: box.bottom - box.top }).png().toBuffer();
      const inner = Math.round(SIZE * (1 - PAD * 2));
      const fitted = await sharp(region).resize(inner, inner, { fit: "inside" }).png().toBuffer();
      const fm = await sharp(fitted).metadata();
      await sharp({ create: { width: SIZE, height: SIZE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite([{ input: fitted, left: Math.round((SIZE - fm.width) / 2), top: Math.round((SIZE - fm.height) / 2) }])
        .webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(path.join(FRAMES_OUT, `${id}-${who}-${index + 1}.webp`));
    }
    if (!built.has(id)) built.set(id, new Set());
    built.get(id).add(who);
  }
  const complete = [...built].filter(([, people]) => people.has("f") && people.has("m")).map(([id]) => id).sort();
  const lines = complete.map((id) => `  "${id}": ${PANELS},`).join("\n");
  fs.writeFileSync(FRAMES_LIST, `// Made by scripts/build-yoga.mjs --frames. Don't edit by hand: add strips and run the script.\n/** Poses with a moving loop: pose id → frames per person in public/yoga/frames/v1/{id}-{f|m}-{n}.webp. */\nexport const YOGA_FRAMES: Record<string, number> = {\n${lines}\n};\n`);
  console.log(`Wrote loops for ${complete.length} poses (${complete.join(", ")}) to ${FRAMES_OUT} and ${FRAMES_LIST}.`);
}

(async () => {
  const args = process.argv.slice(2);
  if (args[0] === "--frames") return buildFrames();
  fs.mkdirSync(POSES_OUT, { recursive: true });
  let poses = 0;
  for (const file of fs.readdirSync(POSES_IN).filter((name) => /-(f|m)\.png$/.test(name)).sort()) {
    if (args.length && !args.includes(file.replace(/-(f|m)\.png$/, ""))) continue;
    const cut = await cutOut(path.join(POSES_IN, file));
    await (await square(cut, SIZE)).webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(path.join(POSES_OUT, file.replace(/\.png$/, ".webp")));
    poses++;
  }
  let rozi = 0;
  if (!args.length) for (const file of fs.readdirSync(ROZI_IN).filter((name) => /^yoga-.*\.png$/.test(name)).sort()) {
    const raw = await sharp(path.join(ROZI_IN, file)).ensureAlpha().png().toBuffer();
    await (await square(raw, 480)).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(path.join(ROZI_OUT, file.replace(/\.png$/, ".webp")));
    rozi++;
  }
  console.log(`Wrote ${poses} pose pictures to ${POSES_OUT} and ${rozi} Rozi pictures to ${ROZI_OUT}.`);
})();
