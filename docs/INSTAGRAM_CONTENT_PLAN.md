# RozFit × Rozi — Instagram content plan

Started 2026-12-01. One Instagram account for RozFit, with Rozi (the mascot) as its face. This file is the plan and the
working rules; update it when the plan changes.

## The working rule (every post)

1. **Discuss first.** For each post or reel: idea, hook (first second), script or beats, length, music mood, and the
   assets needed. Nothing is made until the owner says go.
2. **Assets.** If new Rozi images are needed, Claude writes the exact prompts; the owner makes them in ChatGPT (or
   another tool) and drops them in the project folder.
3. **Build.** Claude makes it (see "How videos are made"), renders a preview, and shows it.
4. **Approve.** Changes until approved. Then the final export (1080×1920), cover image, caption and hashtags.
5. **The owner posts.** Claude never posts, uploads or schedules without an explicit yes for that post.

## Weekly rhythm

| Day | Format | Series (see below) |
|---|---|---|
| Mon | Reel, 20–35 s | Move of the Week — one exercise, done right |
| Tue | Reel, 7–12 s | Rozi Mood — a relatable fitness feeling |
| Wed | Carousel, 5–7 slides | Learn in 30 s — one useful idea, simply |
| Thu | Reel, 25–40 s | Rozi's Quick Workout — a short routine to follow |
| Fri | Reel or image, 7–12 s | Rozi vs Excuses — funny, light |
| Sat | Reel, 15–25 s | No Perfection, Just Progress — motivation, or Inside RozFit (app) |
| Sun | Stories only | Weekly check-in: poll, quiz, "what did you train?", next week's teaser |

5 reels + 1 carousel a week, Sunday stories only. If a week is busy, drop Wednesday first.

## Series (recurring concepts)

1. **Move of the Week** (Mon). One exercise from the app: the animated demo video, 3 cues on screen, the most common
   mistake, Rozi pops in with a "you've got this". End card: "Find it in RozFit".
2. **Rozi Mood** (Tue). Short and emotional: "Monday Rozi" (sleepy), "after leg day" (wobbly), "first workout done"
   (party). One pose → a punchy animation, one line of text, a sound effect. Built to be shared.
3. **Learn in 30 s** (Wed, carousel). Myth vs fact, "5 moves with just a band", "how many rest seconds?". Rozi
   illustrates each slide. Save-worthy.
4. **Rozi's Quick Workout** (Thu). 3–4 exercises × 30 s with the app's exercise videos, a big timer, sets/reps chips,
   Rozi counting down. Home and gym versions alternate.
5. **Rozi vs Excuses** (Fri). "Too tired" → Rozi: "5 minutes. Just start." Skit style, quick cuts, comic timing.
6. **No Perfection, Just Progress** (Sat). The brand line. Kinetic text synced to music, small wins ("drank water",
   "walked 10 min"), Rozi celebrating.
7. **Inside RozFit** (some Saturdays). How the app helps: plan by your level, Rozi coach, streaks, yoga. Screen
   recordings with Rozi pointing things out. Keep it to one feature per reel.

Content mix: ~40% workouts and form, ~30% Rozi motivation and mood, ~15% education, ~15% app.

## Brand

- **Rozi:** small round fluffy coral-orange plush creature; white terry headband with an orange R; matching white
  wristbands; glossy dark-brown eyes; friendly, warm, a little cheeky. Same face and proportions in every post.
- **Colours:** warm cream background, coral/orange accents, dark brown text. Match the app's palette.
- **Voice:** kind, short, never shaming. "Small steps count." No body-shaming, no extreme claims, no medical advice.
- **Text:** big, two lines at most, inside the safe zone (below).

## Reel specs

- 1080×1920, 30 fps, H.264, under ~60 s (most 7–35 s).
- **Hook in the first second** (movement + text). The first frame is the hook, not a logo.
- **Safe zone:** keep text and faces out of the top ~220 px and the bottom ~420 px (Instagram's buttons and caption),
  and ~60 px from the sides.
- Burned-in captions for any speech; most people watch muted.
- **Music:** exports use royalty-free music. For trending audio, add it in the Instagram app when posting (it can't
  be baked into an exported file legally). Exports can also be made "music-free" for that.
- Cover image for each reel (1080×1920, title inside the centre 1080×1350 so it looks right on the grid).

## How videos are made (Claude's toolkit)

- **Motion graphics engine:** Remotion (React → video), rendered locally. Installed in `~/Downloads/Shorts/rozi-studio`
  (Remotion 4.0.544, pinned; see its README). This gives real animation, not slides:
  squash-and-stretch bounces, blinks, follow-through, camera push-ins, particles, kinetic typography timed to the beat,
  transitions with matching sound effects. Everything is code, so a series keeps one consistent style and a new
  episode is mostly new text and assets.
- **ffmpeg** (`~/Downloads/Shorts/tools/bin`) for cutting, scaling, audio mix and final encode.
- **Whisper** (`~/Downloads/Shorts/tools/src/mlx_whisper`) for captions from any voice-over.
- **Sound effects:** `~/Downloads/Shorts/tools/sfx` (whooshes, impacts, clicks, risers). Add cute pops/boings.
- **Edits app** (connected): for final touches or when the owner wants to edit by hand.
- **Exercise videos:** the licensed pack (also in the app). Check the licence allows social media use before
  Move of the Week / Quick Workout go out.

Limits to be honest about: Claude can animate Rozi images (move, bounce, squash, blink with layered parts, swap poses)
but can't generate new frame-by-frame character footage (Rozi walking, limbs moving). For that, use an AI image-to-video
tool (Kling, Runway, Sora, Veo) with prompts Claude writes, then Claude edits the clips in.

## Assets checklist

- [ ] Rozi poses with transparent background (PNG, at least 1500 px). Have 17 in `~/Downloads/Claude` and the app's
      `public/rozi/`; the 17 PNGs have a white background (not transparent); the app's
      pictures are transparent but only 480 px — fine small on screen, too small for a close-up.
- [ ] Rozi in layers for "rigged" animation: body, eyes open, eyes closed, 3–4 mouths (smile, open, O, laugh), left and
      right arm, headband. Lets Rozi blink and "talk".
- [ ] Rozi voice (optional): a cute character voice made with a TTS tool the owner chooses, or no voice + captions.
- [ ] Royalty-free music tracks (upbeat, cheerful, chill) — a small library in `~/Downloads/Shorts/Music`.
- [ ] Brand fonts (same as the app).
- [ ] App screen recordings for Inside RozFit (phone, 1080×1920 or higher).
- [ ] Exercise video licence confirmed for social posting.

## Post log

| Date | Day | Series | Title | Status |
|---|---|---|---|---|
| | | | | |
