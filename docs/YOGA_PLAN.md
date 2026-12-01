# RozFit Yoga — plan and image prompts

Agreed with the owner on 2026-11-26. Yoga is its **own tab**, separate from Stretch & mobility, because some people
come only for yoga. It reuses what already works (the move player, Rozi AI, check-ins, streak, recovery map, Train
together) but has its own poses, pictures, flows and look.

---

## The shape of it

- **A Yoga tab** in the dock and the side menu, with a lotus icon. Phone dock: Today · Workouts · Rozi · **Yoga** ·
  Progress · Together. Six items fit at 375 px; we check that on a real phone before release.
- **Its own look:** calm sage green, where strength uses coral. Pose pictures are a new set (below), not the stretch
  pictures.
- **Yoga-only people are welcome.** Onboarding asks "What brings you here? Strength · Yoga · Both". Yoga-only people
  skip the gym and equipment questions, and their Today screen leads with today's flow.

---

## Phase 1 — Yoga tab, poses, flows, breathing

**Goal:** someone can open Yoga, pick a flow, follow it pose by pose, and it counts toward their streak.

1. **Yoga tab** (`/yoga`):
   - flows grouped by goal (Wake up, Unwind, Hips and back, Full body, Bedtime);
   - a time filter (5 · 10 · 20 min) and a level filter (Beginner · Intermediate);
   - the pose library underneath, searchable.
2. **Pose library (40 poses, list below):** each pose has its English and Sanskrit names, level, target areas (shown
   on the body map), an easier version, breath cues and **"avoid if…"** notes (knees, lower back, wrists, pregnancy,
   high blood pressure).
3. **Pose page:** big picture, how to get into it, what to feel, breath cue, the easier version and cautions.
4. **Five ready flows:**
   - **Morning wake-up** (10 min): mountain → forward fold → half lift → low lunge → downward dog → cobra → child's pose.
   - **Desk reset** (5 min, chair or standing): seated twist, neck release, standing side bend, chair pose, forward fold.
   - **Legs and hips recovery** (15 min, for after leg day or a run): low lunge, lizard, half pigeon, happy baby,
     supine twist, legs up the wall.
   - **Beginner full body** (20 min): sun salutation A (slow) ×2, warrior I/II, triangle, tree, bridge, corpse.
   - **Calm before bed** (10 min): cat–cow, child's pose, reclined butterfly, supine twist, legs up the wall, corpse.
5. **Flow player:** the existing move player's engine with a yoga skin: hold timer per pose, "next pose" preview,
   a soft chime between poses, pause, skip, and "easier version" one tap away. Screen stays awake.
6. **Breathing (no video needed):**
   - **Box breathing** 4-4-4-4 and **4-7-8 for sleep**;
   - Rozi's belly grows on the inhale and shrinks on the exhale, with "Breathe in… hold… breathe out" and a soft ring.
7. **It counts:** a finished flow logs as a yoga session (minutes, flow name). It counts toward the streak and the
   week, and the poses' target areas feed the recovery map as "eased".
8. **Safety from day one:**
   - same rule as strength: **pain means stop and switch to gentle**;
   - a "pregnant" setting hides poses that aren't safe in pregnancy;
   - a short first-time note: "Move within comfort. Never force a stretch."

**Database:** logging yoga sessions may need a migration (a session type, or a small `yoga_sessions` table). It goes
through the usual dry run → your "Yes, apply it" → apply → checks.

---

## Phase 2 — Rozi AI and the weekly plan

1. **Rozi suggests a flow** from what it knows:
   - check-in says sore legs → "Legs and hips recovery, 15 min?";
   - low energy → a gentle flow; stressed or poor sleep → breathing + Calm before bed;
   - the "Manage stress" reason from onboarding makes Rozi offer breathing more often.
2. **Rozi builds a flow on request:** "make me a 12-minute hip flow" → Rozi picks poses from the library and shows it
   as a suggestion. Saving it goes through Rozi's existing approval step, like every Rozi action.
3. **Yoga in the weekly plan:** "Yoga Sunday" or a 10-minute flow after strength days, chosen in Settings → Your plan
   or suggested by the coach review. Yoga-only people get a yoga week (e.g. 3–5 flows).
4. **Onboarding:** "Strength · Yoga · Both", plus "How flexible do you feel?" for the starting level.
5. **Today screen:** yoga-only people see today's flow first; "Both" people see yoga on rest days.

---

## Phase 3 — Together, challenges and progress

1. **30-day beginner yoga challenge:** a flow a day (5–15 min), unlocking one by one, with a Rozi badge at the end.
   Good for an Instagram campaign after the Dec 7 launch.
2. **Train together flows:** buddies get the same flow that day and see who finished.
3. **Feed posts:** "Finished Calm before bed 🧘 · 10 min", with cheers like workouts.
4. **Progress:** yoga minutes per week, flows finished, favourite flow, and a simple monthly
   "touch your toes?" flexibility check-in (Rozi asks, you answer, a small chart shows the trend).
5. **Badges:** first flow, 7-day yoga streak, 30-day challenge, 100 yoga minutes.

---

## Phase 4 — Later

- **Voice cues — built 2026-11-30.** A speaker button in the flow and breathing players (off by default, remembered on
  the phone). It reads the pose name and side, one line on how to do it (the easier version when chosen),
  "Switch sides" and "Last pose"; breathing says "Breathe in / Hold / Breathe out". It uses the phone's own voice, so
  it sounds different on each phone and is hidden where the browser has none. **Recorded lines** (one consistent
  voice) can replace it later: about 40 pose lines plus 6 short phrases.
- **Moving pose loops — built 2026-12-01** for downward dog, tree, bridge and chair (woman and man). In the player the
  three frames play once while getting into the pose, then the last frame stays for the hold; the pose sheet loops
  them. More poses can follow with the same 3-panel strips (`node scripts/build-yoga.mjs --frames`).
- **More poses — built 2026-12-01:** crow, side crow and wheel are in the pose library (intermediate, with cautions).
  They are never used in a ready-made flow, the challenge or Rozi's custom flows.
- **Prenatal yoga — waiting** for a qualified prenatal teacher to review the programme. Nothing is built before that;
  pregnancy mode keeps removing unsafe poses meanwhile.

### Phase 4 prompts: 3 new poses (6 pictures)

Use the **shared prompt** (Y-series, below) with one change: replace its second line with the **person line** for the
picture you're making, then add the pose line. The anatomy line that fixed the gate-pose third arm stays in.

- **Woman (`-f`):** `The person is a woman in a fitted sage-green top (#8FB8A0) and charcoal leggings, warm medium skin tone, dark hair in a simple low bun, soft simplified friendly face with relaxed expression, bare feet.`
- **Man (`-m`):** `The person is a man in a fitted sage-green T-shirt (#8FB8A0) and charcoal leggings, warm medium skin tone, short dark hair and a short neat beard, soft simplified friendly face with relaxed expression, bare feet.`

| id | Level · cautions | Pose line |
|---|---|---|
| crow-pose | Intermediate · wrists, shoulders, pregnancy | Crow pose (Bakasana) — crouching on the mat, hands flat shoulder-width apart, elbows bent, knees resting high on the backs of the upper arms, both feet lifted off the mat, weight forward, gaze slightly ahead. Side view. Glow: core, shoulders, wrists. |
| side-crow | Intermediate · wrists, shoulders, lower back, pregnancy | Side crow (Parsva Bakasana) — knees together and twisted to one side, the outer thigh resting on the back of the upper arm, both hands flat on the mat, both feet lifted together. Three-quarter view. Glow: obliques, core, shoulders. |
| wheel-pose | Intermediate · wrists, shoulders, lower back, neck, blood pressure, pregnancy | Wheel pose (Urdhva Dhanurasana) — a full backbend, pushed up from lying on the back: hands flat by the ears with fingers toward the feet, arms straight, feet flat hip-width apart, hips and chest lifted high, head hanging between the arms. Side view. Glow: chest, front of the hips, shoulders. |

**Save as** `design/yoga-incoming/{id}-f.png` and `{id}-m.png` (for example `crow-pose-f.png`). **Received 2026-12-01** (all six; in the app).

### Phase 4 prompts: moving loops, pilot of 4 poses (8 strips)

Yoga poses are held still, so a loop is only worth it where *getting into* the pose isn't obvious. Pilot these four.
Make each as **one picture with 3 panels side by side** (this worked for the stretches; separate edits redrew the
person). Paste the shared prompt with the person line, then this strip line, then the three panels:

```
Show it as a horizontal strip of 3 equal square panels side by side on a solid black background: the same person, the same sand-coloured mat, the same camera, zoom and position in every panel. Hands and feet that stay on the mat are in exactly the same place in each panel. Panel 1 → 2 → 3 shows moving into the pose. No text, no numbers, no arrows between panels.
```

| id | Panel 1 | Panel 2 | Panel 3 (the pose already in the app) |
|---|---|---|---|
| downward-dog | Tabletop: hands under shoulders, knees under hips, toes tucked under. Side view. | Knees just lifting off the mat, knees still bent, hips starting to rise. Side view. | Downward-facing dog: hips high, legs long, heels reaching down, head between the arms. Side view. |
| tree-pose | Standing tall, weight on the left foot, hands at the chest. Front view. | Right foot resting on the inner left ankle, toes lightly on the mat, hands at the chest. Front view. | Right foot pressed to the inner left thigh, knee out to the side, palms together overhead. Front view. |
| bridge-pose | Lying on the back, knees bent, feet flat hip-width apart, arms long by the sides. Side view. | Hips lifted halfway, feet and shoulders still in the same place. Side view. | Hips lifted high, a straight line from knees to shoulders. Side view. |
| chair-pose | Standing tall, feet together, arms by the sides. Side view. | Knees bending, hips sitting back a little, arms reaching forward at shoulder height. Side view. | Chair pose: knees bent as if sitting back into a chair, weight in the heels, arms reaching up beside the ears. Side view. |

**Save as** `design/yoga-incoming/frames/{id}-f-strip.png` and `{id}-m-strip.png` (8 strips). **Received 2026-12-01** (all
eight; in the app).

---

## About videos

- **Allowed:** embedding a public YouTube video with YouTube's own player (it shows their branding and can disappear
  if they remove it), or using videos you record yourself or have a licence for.
- **Not allowed:** downloading, re-uploading or cutting clips from other people's videos without permission.
- **Our approach:** our own pose pictures (below) and, in Phase 4, our own moving loops. That keeps the look
  consistent and avoids copyright problems.

---

## Image prompts — yoga poses (40)

### Style (decided for yoga)

- A **calm, softer figure** that clearly differs from the strength and stretch pictures: one gender-neutral figure in
  a fitted **sage-green top and charcoal leggings**, warm skin tone, hair in a simple low bun, soft friendly face.
- The **parts being stretched or worked glow soft teal** (#5FB3A1). One thin teal arrow shows the breath or the
  direction of the stretch only where it helps.
- A thin **sand-coloured yoga mat** (#E8DCC8) under the figure in every pose, so the set looks like one family.
- **Pure black background**, so our background-removal tool can cut it out (same as the stretch set).

### Shared prompt (paste first, then the pose line)

```
Soft 3D illustration, calm and friendly, of one gender-neutral adult doing a yoga pose on a thin sand-coloured yoga mat (#E8DCC8).
The person wears a fitted sage-green top (#8FB8A0) and charcoal leggings, warm medium skin tone, dark hair in a simple low bun, soft simplified friendly face with relaxed expression, bare feet.
The muscles being stretched or worked glow soft teal (#5FB3A1), semi-transparent, following the muscle shape. At most one thin teal arrow shows the direction of the stretch or reach.
Correct, safe yoga alignment and correct anatomy: exactly two arms, two hands, two legs and two feet, every limb clearly attached to the body; no extra or duplicated limbs. ONE person only. The whole body and the whole mat fit inside the frame with at least 8% empty space on every side; nothing touches the edge.
Soft even studio light. Pure black background (#000000), no floor line, no shadow, no text, no numbers, no logo, no watermark.
Square 1024 x 1024.
```

Then add the **Pose** line, for example:
`Pose: Tree pose (Vrikshasana) — standing on the left leg, right foot pressed to the inner left thigh, knee out to the side, palms together overhead. Front view. Glow: standing leg, core. Arrow: up from the hands.`

**Save to:** `design/yoga-incoming/` named `{id}.png`, for example `tree-pose.png`.
**Tip:** make the first 4 (tree-pose, downward-dog, warrior-2, childs-pose), send them to me, and I'll check the
cut-out and the look before you make the rest.

### Y1. Standing (14)

| id | Pose line |
|---|---|
| mountain-pose | Mountain pose (Tadasana) — standing tall, feet hip-width, arms by the sides, palms forward, crown lifted. Front view. Glow: legs, core. |
| tree-pose | Tree pose (Vrikshasana) — standing on the left leg, right foot on the inner left thigh, knee out to the side, palms together overhead. Front view. Glow: standing leg, core. Arrow: up from the hands. |
| chair-pose | Chair pose (Utkatasana) — knees bent as if sitting back into a chair, weight in the heels, arms reaching up beside the ears. Side view. Glow: thighs, glutes. |
| standing-forward-fold | Standing forward fold (Uttanasana) — hinged at the hips, knees softly bent, head and arms hanging toward the mat. Side view. Glow: hamstrings, lower back. Arrow: down from the head. |
| half-lift | Half lift (Ardha Uttanasana) — from a forward fold, flat back parallel to the mat, hands on the shins, neck long. Side view. Glow: back muscles, hamstrings. |
| low-lunge | Low lunge (Anjaneyasana) — right foot forward with knee over ankle, left knee down on the mat, arms reaching up. Side view. Glow: front of the left hip (hip flexor). Arrow: forward from the left hip. |
| high-lunge | High lunge — right foot forward with knee bent over ankle, back leg straight on the ball of the foot, arms reaching up. Side view. Glow: front thigh, back hip flexor. |
| warrior-1 | Warrior I (Virabhadrasana I) — right knee bent forward, back foot turned out 45°, hips facing forward, arms reaching up. Side view. Glow: front thigh, back calf and hip flexor. |
| warrior-2 | Warrior II (Virabhadrasana II) — wide stance, front knee bent over ankle, back leg straight, arms stretched out to the sides at shoulder height, gaze over the front hand. Front view. Glow: thighs, shoulders. |
| reverse-warrior | Reverse warrior — from Warrior II, front arm reaching up and back, back hand resting on the back leg, side body long. Front view. Glow: side waist, front thigh. Arrow: up and back from the raised hand. |
| triangle-pose | Triangle pose (Trikonasana) — wide stance, both legs straight, front hand on the shin, top arm reaching straight up, chest open to the side. Front view. Glow: side waist, hamstrings. |
| extended-side-angle | Extended side angle — front knee bent, front forearm resting on the front thigh, top arm reaching over the ear in one long line. Front view. Glow: side body, front thigh. |
| goddess-pose | Goddess pose — wide stance, toes turned out, knees bent over toes, arms bent up like goal posts. Front view. Glow: inner thighs, glutes, thighs. |
| wide-leg-forward-fold | Wide-legged forward fold (Prasarita) — feet wide and parallel, hinged forward from the hips, hands on the mat under the shoulders, head toward the mat. Front view. Glow: hamstrings, inner thighs. |

### Y2. Kneeling and on hands (10)

| id | Pose line |
|---|---|
| tabletop | Tabletop — on hands and knees, wrists under shoulders, knees under hips, flat back. Side view. Glow: core. |
| cat-pose | Cat pose (Marjaryasana) — on hands and knees, back rounded up toward the ceiling, chin tucked. Side view. Glow: upper and middle back. Arrow: up from the middle of the back. |
| cow-pose | Cow pose (Bitilasana) — on hands and knees, belly dropping softly, chest and gaze lifting. Side view. Glow: front of the body, chest. |
| childs-pose | Child's pose (Balasana) — kneeling, hips resting on the heels, chest folded over the thighs, forehead on the mat, arms reaching forward. Side view. Glow: lower back, hips. |
| thread-the-needle | Thread the needle — from hands and knees, right arm slid under the left arm, right shoulder and cheek resting on the mat. Three-quarter view. Glow: upper back, back of the shoulder. |
| downward-dog | Downward-facing dog (Adho Mukha Svanasana) — hands and feet on the mat, hips high in an upside-down V, heels reaching toward the mat, head between the arms. Side view. Glow: hamstrings, calves, shoulders. |
| puppy-pose | Puppy pose — knees under hips, arms walked forward, chest melting toward the mat, forehead down. Side view. Glow: shoulders, upper back. |
| plank-pose | Plank — straight line from head to heels, hands under shoulders, core engaged. Side view. Glow: core, shoulders. |
| kneeling-side-bend | Gate pose (Parighasana), front view, facing the viewer. Exactly two arms. Kneeling upright on one knee (on the viewer's right), the other leg stretched straight out to the viewer's left with the foot flat on the mat. The body bends sideways toward the straight leg. One arm: the hand rests on the straight leg's thigh. The other arm: reaches up and over the head toward the straight leg, making one long curve from hip to fingertips. No arm hangs down, no hand on the mat. Glow: the long side of the waist (the side under the raised arm). Arrow: one curved arrow over the head, pointing toward the straight leg. |
| half-splits | Half splits (Ardha Hanumanasana) — left knee down, right leg straight forward with the heel on the mat and toes up, hips back, hands beside the front leg. Side view. Glow: right hamstring. |

### Y3. Lying on the front (4)

| id | Pose line |
|---|---|
| sphinx-pose | Sphinx pose — lying on the front, forearms on the mat under the shoulders, chest gently lifted, legs long. Side view. Glow: lower back muscles, chest. |
| cobra-pose | Cobra pose (Bhujangasana) — lying on the front, hands under the shoulders, chest lifted with elbows slightly bent and hugging in, hips on the mat. Side view. Glow: back muscles, chest. Arrow: forward and up from the chest. |
| upward-dog | Upward-facing dog — arms straight, chest lifted and open, thighs lifted off the mat, tops of the feet down. Side view. Glow: chest, front of the hips, back muscles. |
| locust-pose | Locust pose (Salabhasana) — lying on the front, chest, arms and legs lifted a little off the mat, arms reaching back. Side view. Glow: back of the body. |

### Y4. Seated (6)

| id | Pose line |
|---|---|
| easy-seat | Easy seat (Sukhasana) — sitting cross-legged on the mat, spine tall, hands resting on the knees, eyes softly closed. Front view. Glow: none, calm. |
| butterfly-pose | Butterfly pose (Baddha Konasana) — sitting tall, soles of the feet together, knees dropped out to the sides, hands holding the feet. Front view. Glow: inner thighs. |
| seated-forward-fold | Seated forward fold (Paschimottanasana) — legs straight out in front, folding forward from the hips with a long spine, hands toward the shins or feet. Side view. Glow: hamstrings, back. |
| head-to-knee | Head-to-knee pose (Janu Sirsasana) — right leg straight, left foot against the inner right thigh, folding over the straight leg. Three-quarter view. Glow: right hamstring, left side waist. |
| seated-twist | Seated twist (Ardha Matsyendrasana, gentle) — right leg straight, left foot crossed over to the outside of the right knee, twisting to the left with the right elbow outside the left knee. Front view. Glow: side waist, middle back. Arrow: curving left around the waist. |
| boat-pose | Boat pose (Navasana, knees bent) — balancing on the sit bones, knees bent with shins parallel to the mat, arms reaching forward, chest lifted. Side view. Glow: core, hip flexors. |

### Y5. Lying on the back and resting (6)

| id | Pose line |
|---|---|
| bridge-pose | Bridge pose (Setu Bandha) — lying on the back, knees bent, feet flat, hips lifted, arms long on the mat. Side view. Glow: glutes, hamstrings, front of the hips. |
| happy-baby | Happy baby — lying on the back, knees drawn wide toward the armpits, hands holding the outer feet, soles toward the ceiling. Side view. Glow: inner thighs, lower back. |
| supine-twist | Supine twist — lying on the back, both knees dropped to the left, arms out in a T, head turned right. Top-down view. Glow: lower back, side of the hips. |
| reclined-butterfly | Reclined butterfly (Supta Baddha Konasana) — lying on the back, soles of the feet together, knees dropped out to the sides, hands on the belly. Top-down view. Glow: inner thighs. |
| legs-up-the-wall | Legs up the wall (Viparita Karani) — lying on the back with legs straight up resting against a simple light-grey wall, arms relaxed out to the sides. Side view. Glow: hamstrings, calves, soft. |
| corpse-pose | Corpse pose (Savasana) — lying flat on the back, legs relaxed apart, arms by the sides palms up, eyes closed, fully relaxed. Top-down view. Glow: none, calm. |

**Total: 40** (43 since Phase 4: crow, side crow and wheel, library only). Sun salutation A is made from these poses in the app; it doesn't need its own picture.

---

## Image prompts — new Rozi pictures (6)

Same character and style as the existing Rozi set (paste the base first). Save to `design/rozi-incoming/` with the
file names below.

**Base description (paste first):**
```
Cute round fluffy coral-orange mascot named Rozi (#EF7D5C), soft fluffy fur (not striped), big glossy black eyes, small pink blush cheeks, tiny arms and feet, 3D Pixar-style soft render, soft studio lighting, full body, centred, transparent background, no text, no logo. 1024 x 1024.
```

| file | Where it's used | Pose line |
|---|---|---|
| yoga-tree.png | Yoga tab header and the dock/side-menu card | Rozi balances on one foot in tree pose on a small sand-coloured yoga mat (#E8DCC8): the other foot resting against the standing leg, both tiny arms raised overhead with paws touching. Eyes gently closed, peaceful smile, two tiny sage-green leaves floating nearby. |
| yoga-breathe-in.png | Breathing screen (inhale) | Rozi sits cross-legged on a small sand-coloured mat, eyes closed, belly and cheeks gently puffed with a big breath in, tiny paws resting on the knees, three soft sage-green air swirls rising toward the nose. |
| yoga-breathe-out.png | Breathing screen (exhale) | Same as the breathe-in picture, same position and size, but relaxed and slightly smaller, cheeks soft, lips in a small "o" breathing out, three soft sage-green swirls flowing away from the mouth. (Make it right after breathe-in so they match.) |
| yoga-done.png | Flow finished screen | Rozi stands on a small sand-coloured mat, paws pressed together at the chest in a thank-you pose, eyes closed, happy content smile, a few soft sage-green and gold sparkles around. |
| yoga-bedtime.png | "Calm before bed" flow card and the bedtime breathing | Rozi lies on its back on a small sand-coloured mat in a relaxed resting pose, eyes closed, a small sleepy smile, a soft crescent moon and two tiny stars above, gentle night-blue glow around. |
| yoga-challenge.png | 30-day challenge card and badge (Phase 3) | Rozi sits cross-legged in a calm meditation pose on a small sand-coloured mat, holding a small golden medal with a leaf on it, eyes open, proud gentle smile, sage-green sparkles. |

**Tip:** make yoga-tree first and send it. It sets the mat colour and size for the other five.

---

## Order of work

1. You generate the first 4 poses and `yoga-tree.png`; I check them.
2. Then the remaining 36 poses and 5 Rozi pictures, while I build Phase 1 (tab, library, flows, player, breathing).
3. Phase 1 release → your phone review → Phase 2 (Rozi AI + weekly plan) → Phase 3 (challenge, Together, progress).
