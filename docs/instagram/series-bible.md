# Rozi: the story series (series bible)

Agreed with the owner on 2026-12-09. This is the single place for the story: characters, rules, the secret past and the
episode list. Add ideas at the bottom ("Idea box") any time; each week we turn them into episodes.

## Rules for every episode

**Episode checklist (owner, 2026-12-09). Every episode must have all 5:**
1. A hook in the first 2 seconds.
2. A relatable problem.
3. A funny or emotional moment.
4. A small connection to RozFit.
5. A cliffhanger or reason to watch the next episode.

Ep 1 check: hook = Tuesday's gym door + GULP; problem = scared to restart at the gym; moment = funny GULP, then proud →
grey mirror; RozFit = his own plan, set ticked, streak (Flicker); cliffhanger = "Who is that…?" → Monday.

**Ep 1 fixed 2026-12-10 after an outside review (playbook below):** title, GULP! and caption one at a time; PUSH!
with a gym door that swings open; phone says "Rozi" with the full body lit; punch-in on the logged set; the ✓ lights a
tiny flame that becomes Flicker ("That tick lit a spark…", "Grows every day he shows up"); "Wait…" a second earlier (the reflection blinks
in sync with Rozi: an off-sync blink looked like a mistake); teaser back to "Who is that…?"; end card "NEXT EPISODE · S1·E2". Music re-made with
"Wait…" at 750. Final: `~/Downloads/I-Y-Posts/Reels/2026-12-12 Story Ep 1 - Walking back in.mp4`.

**Ep 2 "Just a blink" built 2026-12-10 (draft, waiting for the owner):** `rozi-studio/src/Ep2.tsx`, sound
`scripts/ep2-music.py`, out `rozi-studio/out/ep2/ep2.mp4` (36 s) + cover. Changes agreed with the owner after an outside
review: timer line "RozFit counts down your rest." (no text on Go!: glow + ding + Rozi's hop carry it); flash 2 reads
"2:51 AM · Call · 4 hrs 12 min" (a 4-hour call, not a missed call) held by the **torn grey hoodie sleeve**, the detail
that ties every grey clue together; Tank's shadow lasts half a second, then warm rim light, crouched, open hand; card
"Big. Quiet. Kinder than he looks."; Flicker peeks out of the top of the phone on the Go! ding (never over the timer);
Tank leans in, worried, with no words (30–33 s); 3 s end card "NEXT EPISODE · S1·E3 / TUESDAY". The rest timer is the
owner's real screen recording, top bar cropped. Ring = low two-tone buzz, unlike the ding. The show badge now takes
the episode number (`<Stage ep="E2">`). Full season plan: `~/Downloads/I-Y-Posts/Story Series/Rozi Story - Complete Story.md`.

**Ep 2 v2 (2026-12-10, second outside review):** timer caption moved below the bar so the screen is never covered;
after Go! the camera pulls back only to 1.3× (screen stays readable); a green pulse runs from the timer to Rozi, who
slides in and hops on it; Flicker bounces and glows above the phone. The ring is 2 s (flinch at 690) and its ripple
washes the panel grey into the flash (the way into a memory). Full-white flashes replaced by a 2-frame grey glitch; the
glitch line never crosses the clue (clean for about 0.45 s). Sweat drops kept off the headband R. Ending: Tank is
worried (owner's face-edit pictures, pasted as face swaps: `blink/tank-worried.png`, `tank-grateful.png`), pauses,
leans and reaches; Rozi nods; Tank's worry melts into a relieved smile. White breath puff on PHEW!. Pinned comment:
"What do you think happened at 2:51?"

**Ep 1 built 2026-12-09:** `rozi-studio/src/Ep1.tsx`, sound `scripts/ep1-music.py`, out
`rozi-studio/out/ep1/ep1.mp4` (36 s) + cover. Owner's feedback applied: opens on Rozi at the door with the title stamped
over the scene; caption "Last Tuesday, he ran away." makes the problem clear; the real RozFit screens (today's plan,
a logged set) in a phone; Flicker gets a "NEW CHARACTER" intro card; ending teaser "He's seen this face before." +
"NEXT EPISODE · MONDAY". (The suggested "Who's joining the team?" was not used: the grey figure is Rozi's own past,
not a new teammate.)

**Effects library (2026-12-09, owner's list):** `rozi-studio/src/Fx.tsx`, reusable in every episode.
Character life: `Alive` (bob + head tilt), `Squash` (stretch/squash on landing), `Trail` (orange motion trail),
`Shadow`, `Burst` (stars = happy, sweat = nervous, sparks = excited), `FreezeAt` + `Kapow` (impact freeze), `Shake`,
`Silhouette` + `Darkness` (character reveal). Transitions via `<Exit kind>`: smash (surprises), speed (rushing),
eye (fear/curiosity), bubble (dialogue/intros), portal (Flicker), page (time jumps). The panel background drifts
slowly (parallax). Not possible with flat pictures: eye blinks (would need a closed-eye pose of each character).
Ep 1 uses all of them; sounds for each transition are in `scripts/ep1-music.py`.

**Series look (proposed 2026-12-09, owner deciding):** "mini streaming show with comic storytelling": a show frame
(ROZI · S1·E1 badge, title card, slow camera push, "Next episode · Monday") around comic panels, caption boxes and sound
words. Preview: `rozi-studio/out/eplooks/preview-hybrid.mp4`.

1. **Hook in the first 2 seconds**, one genre per episode (comedy, suspense, love, action, heart).
2. **One app benefit hidden in the story.** People watch for the story and remember the feature. Never a feature list.
3. **End on a cliffhanger** ("Next: …").
4. **Weekly rhythm (changed 2026-12-10, owner):** **Mon–Sat = a story episode every day**, each ending on a small
   hook to the next day · **Sat = the week's big cliffhanger** · **Sun = no episode: short standalone posts** (see
   "Sundays"). Ep 1 Sat 12 Dec, Ep 2 Mon 14 Dec, Ep 3 Tue 15 Dec, then daily. Episode dates further down are from the
   old Sat + Mon plan and must be re-planned.
5. **Not movie clichés:** no revenge, no "now I'm rich, look at me", the ex is not a villain, love is shown through
   respect, not chasing.
6. **Colour = confidence.** In the past Rozi is **grey and looks bad** (see "Grey Rozi" below). Today he is orange. Each
   win brings a little more orange back.
7. **The past comes slowly.** For weeks we only show **memory flashes** (½–1 second, grey, glitchy) that hit Rozi in the
   middle of normal moments. The full flashback arc comes only after viewers are hooked and guessing.
8. **Every character has a secret story** that gets its own episode, and every character stands for a real problem the
   app solves.
9. Discuss each episode with the owner before building it; never post (owner posts).

## Playbook: checks before every episode is shared (from the Ep 1 review, 2026-12-10)

Claude steps through every draft one frame per half second and checks all ten before sending it to the owner.

1. **One text per beat.** A new caption, title or sound word only lands once the last one could be read (about
   0.8 s apart). The title leads alone, then the sound word, then the story caption.
2. **Sound words match an action we can see.** PUSH! needs a door that moves; no word without its motion.
3. **Phone screens show story data.** Rozi's name (never the test account), muscles that match the label
   ("Full body" lights the whole body). Patch or re-capture the screenshot before building.
4. **Every app feature shown gets a punch-in** (a short zoom onto the name / number / ✓) so it can be read, then back out.
5. **Cause and effect between the app and the characters.** The person acts in the app, a character reacts on screen
   (the ✓ lights Flicker; a missed day dims him).
6. **Streaks are framed kindly.** Say what grows ("Grows every day he shows up"). Losing streak only appears in an
   episode where the app's streak repair saves the day.
7. **No still hold over about 1.5 s without a reaction** (a blink, a look, a reflection that moves on its own).
8. **Mystery lines never claim what viewers haven't seen.** Ask ("Who is that…?"), don't state ("He's seen this face before").
9. **The end card names only the next episode** ("NEXT EPISODE · S1·E2", day), never this episode's label.
10. **Frame-by-frame pass before sharing:** contact sheets at 2 frames a second + loudness check; fix, re-render, then send.

## Cast

| Character | Who they are on the outside | Their secret story (own episode) | App benefit they carry |
|---|---|---|---|
| **Rozi** | small, kind, soft-hearted, starting over at the gym | the 6 years, the rejection, the people who looked down on him (revealed slowly) | the whole app |
| **Tank** | huge, quiet, scary-looking gym regular | was 128 kg and out of breath on stairs; his dad had a heart attack at 45 and Tank promised him he'd change. He keeps his dad's old gym card in his bag. That's why he never laughs at beginners | workout buddy, nudges, progress over months |
| **Flexy** | mirror selfies, ego lifting, bad form, loud "bro" talk | at home his dad only praises his cousin; the gym mirror is the only place someone "sees" him. Gets hurt from bad form, Rozi helps him | exercise videos and form tips, real progress charts instead of showing off |
| **Mira** | calm, focused, trains alone with headphones | a dancer who stopped after a knee injury, rebuilding slowly, scared to start again | buddy streaks, gentle plans that fit your level |
| **Tara** (the ex) | only in flashbacks: face never clearly shown (hair, back turned, phone light) | she simply didn't feel the same; not a villain. Her name is shown for the first time on Rozi's phone when she texts back | (the pain that started everything) |
| **Flicker** | a tiny streak flame that lives in Rozi's phone | Flicker was "born" the day Rozi finished his first workout; if he skips, Flicker shrinks (shown only with a streak repair, playbook 6) | streaks, calendar, streak repairs |

**Her name is Tara** (owner, 2026-12-09). It is never said or written until her text in late January: "Tara: Can we talk?"

## Grey Rozi (flashback look)

Same character, but **clearly not looking good**: dull grey matted fur, slouched, thinner, dark circles, droopy eyes,
no headband or wristbands (just marks where they'd be), oversized faded hoodie, messy room light from a phone screen.
Flashbacks are desaturated with film grain; only a phone screen gives light.

## The secret past, revealed in pieces

Each flash is ½–1 second, triggered by something in the present. Viewers collect the pieces like a puzzle. Ask in the
caption: "What do you think happened to Rozi?"

| # | Trigger in the present | The flash (grey) |
|---|---|---|
| 1 | gym mirror | his grey, tired reflection (Ep 1 ending) |
| 2 | a phone rings in the gym | a call screen: "Call 4:12:36", 2:51 am |
| 3 | someone laughs near the water cooler | a girl's laugh, her hair, a café table for two |
| 4 | Flexy shows his phone | a long message from Rozi; under it just "Seen" |
| 5 | Rozi checks the time, 3:07 | grey Rozi in bed at 3:07 am, scrolling her profile |
| 6 | family group chat buzz | a dinner table: relatives praise the cousin; "And you? What do you even do?" |
| 7 | a song on the gym speaker | a rainy bench, a small gift box, she walks away |

Full flashback arc **"The 6 years"** starts only after flash 7 (around the New Year), told in 4–5 episodes, and ends
with grey Rozi standing at a gym door for the first time ever, which is why Tuesday's door reel scared him so much.

## Episode list

| Ep | Date | Title | What happens | Ends on | App benefit |
|---|---|---|---|---|---|
| 0 | Tue 8 Dec (posted) | Day 1 at the gym door | Rozi panics at the door and leaves | "Rozi walks back in on Saturday" | — |
| 1 | **Sat 12 Dec** | Walking back in | Same door: "Saturday. Attempt #2." GULP! This time his phone glows: a plan made for him, "3 moves · 20 min". He pushes in. First move, set ticked ✓, a tiny flame lights up on the phone and jumps out: Flicker. Proud, Rozi looks up into the gym mirror… | **SUSPENSE:** his reflection is grey, tired, broken. "Who is that?" | a plan that fits you; streaks |
| — | Sun 13 Dec | (no episode) | Sunday post, see "Sundays" | | |
| 2 | **Mon 14 Dec** | Just a blink | Rozi blinks, the reflection is normal again. A big shadow over him: Tank. "You okay, little guy?" Rozi nods. Tank shows him the rest timer. A phone rings nearby → flash 2 (½ s). | "Why does a phone ringing scare Rozi?" | rest timer; first friend |
| 3–4 | Sat 19 + Mon 21 Dec | (to plan) | Flexy owns the mirror (comedy); Rozi follows the move video and does it right; flash 3 | Sat: suspense | exercise videos, form |
| 5–6 | Sat 26 + Mon 28 Dec | (to plan) | Christmas week; Flicker weakens on a missed day; flashes 4–5 | Sat: suspense | streak repair |
| — | New Year | (to plan) | flash 7 → "The 6 years" arc begins | | |
| — | Jan 2027 | (to plan) | Tank's secret episode; Flexy's secret episode; Rozi meets **Mira** through the app (buddy streak) | | |
| — | late Jan | She texts back | Her name on his phone: "Tara: Can we talk?" He looks at Mira's message "Gym at 7?", puts the phone down, goes to the gym (Sat suspense). Mon: calm, kind goodbye: "Your no became my yes. I'm not angry. I'm just not that guy anymore." | | |
| — | Feb (launch) | How Rozi became RozFit | He builds the app so nobody has to start alone like he did. Launch day = finale. Behind-the-scenes post fits here. | | |

## Episode length

| Post | Length | Why |
|---|---|---|
| Regular episode (Sat / Mon) | **35–45 s** | room for ~10 beats at 2.5–3 s each (the pace the owner approved); short enough to watch twice |
| Flashback episodes ("The 6 years") | 45–60 s | slower, emotional beats need air |
| Finale | 60–90 s | the payoff |
| Sunday reel | 10–20 s | light, not the story |

Every episode: 1 s "Previously" → 1.5 s title card → story beats → 2–4 s cliffhanger (music cuts, heartbeat) → 1.5 s
black card "Monday." / "Saturday.".

### Ep 1 "Walking back in" — beat sheet (~36 s)

| Time | Picture | Sound |
|---|---|---|
| 0–1 | Previously: Tuesday's door SLAM | slam |
| 1–2.5 | title card "EP 1 · Walking back in" | title whoosh |
| 2.5–6 | gym door, "Saturday. Attempt #2." Rozi at the door (Tuesday's pose) GULP! | gulp, low pulse |
| 6–9 | his phone glows: "Your plan · 3 moves · 20 min" | soft chime |
| 9–12 | Rozi pushes the door open | whoosh; **Rozi's theme starts** |
| 12–18 | first move (exercise clip from the library) | theme builds on the beat |
| 18–21 | Rozi taps the phone: set ✓ | **"set done" ding** |
| 21–26 | a tiny flame lights on the screen and jumps out: Flicker. "Day 1 ✓" | crackle + bell |
| 26–30 | proud Rozi looks up into the mirror | theme peaks |
| 30–34 | the reflection is grey Rozi. "Who is that?" | **music cuts**, heartbeat, reverse cymbal |
| 34–36 | black card "Monday." | one heartbeat |

### Ep 1 picture prompts, ready to paste

**Rozi's look (final, owner 2026-12-09):** the **original Rozi, unchanged** (rosy cheeks, long swept hair). Redesigns
were tried (no cheeks, shorter hair, new shapes, 10 directions) and none beat him. Only **outfits change with the scene**.
Grey flashback Rozi is approved as made. Attach `Orange Mascot.png` to every Rozi prompt.

**✅ Ep 1 pictures are ready** (owner's existing pictures, copied to `Rozi pics/ep1/`): `1-door-push.png`,
`2-tick-set.png`, `3-proud-mirror.png`, `4-flicker.png`, `5-grey-rozi.png`. Tuesday's door pose is reused for the opening.
The prompts below are kept only as a record.

1. **Rozi pushing the door open**
> Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, soft studio lighting, no shadow on the ground, no text. Soft 3D plush illustration style. "Rozi": a small, round, fluffy coral-orange plush creature with long soft fur, glossy dark-brown round eyes, a white terry-cloth headband with an orange letter R, and white wristbands. Same face and proportions as the reference picture. Rozi leans forward and pushes with one shoulder and one stretched-out hand as if opening a heavy door (no door in the picture). His other hand holds up a smartphone with a glowing screen. Nervous but determined face: eyebrows pulled together, mouth pressed tight, one small sweat drop.

2. **Rozi ticking a set**
> Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, soft studio lighting, no shadow on the ground, no text. Soft 3D plush illustration style. "Rozi": a small, round, fluffy coral-orange plush creature with long soft fur, glossy dark-brown round eyes, a white terry-cloth headband with an orange letter R, and white wristbands. Same face and proportions as the reference picture. Rozi holds a smartphone in front of him with both hands and taps the screen with one thumb, a little out of breath, a proud small smile, eyes on the phone.

3. **Flicker**
> Single character on a fully transparent background, PNG, at least 1500×1500, centred, soft studio lighting, no text. Soft 3D plush illustration style matching the reference picture. "Flicker": a tiny cute living flame, warm orange at the bottom fading to yellow at the top, teardrop shape with a curled tip, two glossy dark-brown round eyes, rosy cheeks, a small happy open smile, tiny flame arms raised in joy, a soft warm glow around it.

4. **Rozi looking proudly into the mirror**
> Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, soft studio lighting, no shadow on the ground, no text. Soft 3D plush illustration style. "Rozi": a small, round, fluffy coral-orange plush creature with long soft fur, glossy dark-brown round eyes, a white terry-cloth headband with an orange letter R, and white wristbands. Same face and proportions as the reference picture. Rozi stands tall facing the viewer, chest puffed out, chin slightly up, both fists on his hips, a proud happy smile, as if looking at himself in a mirror.

5. **Grey Rozi (the reflection)**
> Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, soft dim lighting, no shadow on the ground, no text. Soft 3D plush illustration style. The same character as the reference picture, but sad and run-down: dull grey matted fur with no orange at all, slouched shoulders, thinner body, dark circles under droopy, tired eyes, no headband and no wristbands, an oversized faded grey hoodie, arms hanging, standing facing the viewer in the same spot as a mirror reflection, empty hopeless expression. Not cute.

## Picture prompts (Ep 1, Ep 2, then Flexy for Ep 3) (paste into ChatGPT with `Orange Mascot.png` attached)

Pose style text (already used this week) goes at the start of every Rozi prompt:

> Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, soft studio lighting,
> no shadow on the ground, no text. Soft 3D plush illustration style. "Rozi": a small, round, fluffy coral-orange plush
> creature with long soft fur, glossy dark-brown round eyes, a white terry-cloth headband with an orange
> letter R, and white wristbands. Same face and proportions as the reference picture. Outfit: [the outfit for this scene].

**Ep 1 (Sat):**
1. **Rozi pushing the door** — "[pose style] Rozi pushes forward with one shoulder as if opening a heavy door (no door in
   the picture), one hand stretched forward, the other holding up a glowing smartphone, nervous but determined face,
   eyebrows pulled together, small sweat drop."
2. **Rozi ticks a set** — "[pose style] Rozi holds a smartphone out and taps the screen with one finger, proud small
   smile, eyes on the phone."
3. **Flicker** — "Single character on a fully transparent background, PNG, at least 1500×1500, centred, no text. Soft 3D
   plush illustration style matching the reference picture. 'Flicker': a tiny, cute living flame, warm orange-to-yellow,
   teardrop shape with a curled tip, two glossy dark-brown round eyes and rosy cheeks, small happy smile, soft glow
   around it." Then a second one: "Same Flicker, small and weak, dimmer colours, tired eyes, flickering."

**Ep 1 (Sat), also:**
5. **Grey Rozi (reflection)** — see 5 below.

**Ep 3 (Sat 19):**
4. **Flexy** — "Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, no text.
   Soft 3D plush illustration style matching the reference picture. 'Flexy': a round, soft, slightly chubby blue plush
   creature in a too-tight tank top and backwards cap, sunglasses pushed up, flexing one arm (tiny bicep) while taking a
   mirror selfie with the other hand, very proud face, cheeky grin."
5. **Grey Rozi (reflection)** — "Same character as the reference picture but sad and run-down: dull grey matted fur,
   slouched, thinner, dark circles under droopy tired eyes, no headband or wristbands, oversized faded grey hoodie,
   looking straight ahead, empty expression. Transparent background, full body, centred, no text. Not cute."

**Ep 2 (Mon):**
6. **Tank** — "Single character on a fully transparent background, PNG, at least 1500×1500, full body, centred, no text.
   Soft 3D plush illustration style matching the reference picture. 'Tank': a very big, broad, dark-green plush creature,
   about three times Rozi's size, short fur, black gym t-shirt, small towel on shoulder, looks scary at first, but kind
   gentle eyes and a small warm smile, one hand offered down as if helping someone up."
7. **Rozi startled** — "[pose style] Rozi flinches and looks to the side, eyes wide, one hand on his chest, as if he heard
   something that hurt."

## Sundays (no episode)

Sundays keep people thinking about the story without moving it. Rotate these:

1. **Clue Sunday** (carousel): 3–4 still frames from Saturday with one hidden detail circled on the last slide (a time on
   a clock, a name half-hidden on a phone). "Did you spot it? Tell us your theory." Builds the suspense.
2. **Character file** (carousel): an ID card for one character: name, favourite move, fear, a secret marked
   "CLASSIFIED". Tank first, then Flicker, Flexy, Mira. Never Tara (she stays a mystery).
3. **Rozi's Sunday reset** (short reel): Rozi plans his week in the app (Week plan, calendar, streak). A real app demo
   wearing the story's clothes.
4. **Soundtrack Sunday** (short reel): 10 s of a character's theme with the character on screen. Makes the music ours.
Plus Stories every Sunday: reshare the week's episode and a poll once we have ~300+ followers.

## Season shape and the ending

The story runs in **seasons**, like a TV show. 2 episodes a week (Sat + Mon) keeps it easy to follow and possible to
build well.

**Season 1 "Grey to Orange" · 12 Dec → launch day (~mid-Feb) · about 18–20 episodes**

| Arc | Weeks | Feeling | What it does |
|---|---|---|---|
| 1. Walking back in | Dec 12 – Dec 28 | comedy + mystery | gym world, Tank, Flexy, Flicker; flashes 1–5 |
| 2. The 6 years | New Year – mid Jan | heartbreak | the full grey past: Tara, the calls, the "Seen", the no, the relatives, the lowest night, the first gym door |
| 3. The climb | mid – late Jan | action + warmth | transformation montage; Tank's secret; Flexy's injury and secret; Rozi meets Mira through the app |
| 4. She texts back | late Jan – early Feb | suspense + love | "Tara: Can we talk?" → gym → kind goodbye; Mira and Rozi grow closer (still friends) |
| 5. Finale | launch week | big heart | the ending below |

**The Season 1 ending (suggestion): "The mirror, again."**
Rozi stands at the same gym mirror from Episode 1. This time grey Rozi, his old self, is in the reflection and doesn't
disappear. Orange Rozi doesn't run. He reaches into the mirror and hands his old self the phone: "You won't have to start
alone this time." Grey Rozi takes it, the screen lights up with RozFit, and colour floods back into him. Pull back: the
phone in our real world. **"RozFit. Now open. Start with us."** Launch day = finale. The behind-the-scenes post comes the
next day ("the real story behind Rozi").
Why this ending: it closes the mystery from Episode 1, pays off the colour idea, and turns the story into the launch
without a hard sell.

**After launch:** Season 2 "Squad" (Mira and Rozi's love story finally moves; Tank's comeback challenge; Flexy changes;
real users join as "the Squad", their streaks shown on screen). Seasons get a 1–2 week break between them with Sunday-
style posts only.

## How it looks (visual rules)

- **Present day:** warm, bright, soft 3D plush world, 9:16, a slow camera that always moves a little.
- **Memory flash:** 4–12 frames, grey, film grain, a horizontal glitch line, a quick white flash before and after.
- **Flashback episodes:** grey, 4:3 frame inside 9:16 (black bars), grain, slow, only phone light.
- **Every episode opens** with a 1 s "Previously" (one shot from last time) and a 1 s title card "EP 2 · Just a blink" in
  the same style every time, and ends on a black card "Monday." or "Saturday."
- Same font, same title card, same colours in every episode, so a viewer knows it's "the Rozi show" in 1 second.

## Music and sound (the heart of the series)

All music is ours, made for each episode and cut to its beats (as before). What's new is that the series gets a
**sound world** that repeats, so people recognise it with their eyes closed:

| Element | Sound | When |
|---|---|---|
| **Rozi's theme** | a 4-note hopeful melody (plucked synth + soft piano) | opens and closes every episode; gets bigger as he grows |
| **Grey theme** | the *same 4 notes*, slow, minor, lonely detuned piano with tape hiss | flashes and flashbacks; in the finale it turns back into Rozi's theme |
| **Tank** | deep cello and a slow bass drum | every time he enters |
| **Flexy** | funky slap bass, then a "record scratch" when he fails | comedy beats |
| **Mira** | soft guitar and a light chime | her scenes; later mixes with Rozi's theme (that's how we "say" love without words) |
| **Tara** | a music box, slightly out of tune | flashbacks only; returns once when she texts |
| **Flicker** | a tiny crackle and a bright bell | when he appears, grows or shrinks |

**Signature sounds (same in every episode):** the app's "set done" ding; the memory flash (heartbeat thump + reverse
cymbal + tape rewind); the cliffhanger sting (riser, cut to silence, one heartbeat); the title-card whoosh.
Silence is a sound too: the best moments drop the music for a second.

Tools: we keep making the music ourselves (scripts, every scene on a beat). If the owner wants richer, more "film"
music, an AI music tool on the owner's account can make the themes once (check its licence allows commercial use), and
we reuse and remix them every episode.

## Idea box (owner and Claude add here)

- 

## Blink pictures (asked 2026-12-09, for Ep 1 final)
Edit each original (upload it as the reference), save as `~/Downloads/Rozi pics/ep1/blink/<name>-blink.png`.
Shared prompt: "Edit this exact image. Change ONLY the eyes: fully closed, relaxed eyelids in the same fur colour, eyelashes
kept, a soft curved lid line. Keep everything else pixel-identical: same pose, size, position, framing, lighting, fur,
headband, cheeks, mouth, colours. Same square canvas, transparent background. No new objects, no shadow."
Extra per picture: door-rozi (nervous, tight squeezed blink, sweat drop kept) · 2-tick-set (happy, smiling curved lids)
· 3-proud-mirror (proud, smiling curved lids) · 4-flicker (cheerful flame, happy curved lids) · 5-grey-rozi (tired, heavy
droopy half-closed lids, sad; keep grey and worn hoodie).

**Ep 1 final (2026-12-09):** blinks added (scripts/blink-patch.py pastes only the closed eyes onto the originals; frames
in rozi-studio/public/ep1/blink). The mirror reflection blinks a moment late. No blink for the phone pose (2-tick-set):
no picture. Final reel, cover, caption: ~/Downloads/I-Y-Posts "2026-12-12 Story Ep 1 - Walking back in".

- Ep 2 music (Dec 10): 0–1.5 s our own grey cue on the grey face (E minor piano, tape wobble, dust; E-major music-box run on the blink = grey→colour), then Pixabay (owner-picked): 1.5–21 s "Cute Cats Pets Music" (andriih), slowed 135→120 BPM, cuts dead on the phone ring; 21–36 s "cinematic mysterious piano" (fidelfortune), 120 BPM, beat 1 on the ring. Our SFX (ticks, ding, ring, flash) stay on top. Rule: a different music style every episode.

- **Ep 2 FINAL (approved 2026-12-10):** `I-Y-Posts/Reels/2026-12-14 Story Ep 2 - Just a blink.mp4` (+ cover; caption in `I-Y-Posts/`). Post Mon 14 Dec; pin "What do you think happened at 2:51? 👀". Rebuild music: `scripts/ep2-cues.py public/ep2` then `scripts/ep2-mix.py`.

- **Ep 2 v3 (2026-12-10, owner screenplay, all six changes):** Rozi hesitates, then takes Tank's hand (new pose `rozi-reach.png`; Tank lifts his palm to meet it; warm glow; push-in on the hands; Tank's card while they hold hands). After the flash the gym comes back grey and the colour returns while Tank stays. Music: opening = the **Grey theme locked as Ep 1's G-C-D-E♭** (C minor, detuned) + Ep 1 heartbeat, one bright E on the blink; cat track **stops dead on Tank's shadow**; **Tank's theme = deep cello in E** (E-B-C♯-B-E-A-B) with Rozi's four notes on bells at the handshake; piano starts on the memory flash (ringtone alone before it); end card opens in silence, then one low C. End card says **TOMORROW** (daily episodes). Series hashtag is now **#RoziChronicles** (Ep 1 caption updated too). Pinned comment: "Four hours and twelve minutes... What do you think happened that night? 👀".
- **Ep 2 v3.1 (owner notes):** cat music eases in over 1.5 s after the blink; the 2:51 AM call log holds 2 s; new ending: Rozi sits hugging his knees, Tank sits beside him holding out his orange water bottle, leans in, Rozi reaches for it, Tank smiles, colour returns (pictures `tank-sit(-smile).png`, `rozi-sit(-reach).png`).
- **Ep 2 v3.2 (owner notes, 5 changes):** Rozi hesitates, looks at Tank's hand, looks up, then accepts (handshake at 9.5 s); rest timer trimmed to 4.5 s, full app screen visible (owner: people should see the interface, no blur); Rozi's "LET'S GO!" reaction after Go!; ring build-up: smile drops, he freezes with eyes on the phone, slow push-in, one heartbeat, then the grey memory; ending: scared, notices the bottle (face softens), reaches. New pictures `rozi-look-hand.png`, `rozi-frozen.png`, `rozi-sit-notice.png`. Still 36 s, all cuts on beats.
- **Ep 2 v4 FINAL, with voices (approved 2026-12-12):** owner's voice sheet. Tank 8.1 s "You okay, little guy?", Rozi 20.6 s "Let's go!", Tank 30.5 s "Take your time, little guy." (Daniel / Rishi, `mac-voices.py public/ep2/voice ep2`). Bubbles appear with the voice, music dips under each line, nothing spoken over the memory, 3 s without dialogue before the last line; Tank's face turns warm before he speaks. Mouths swap open/closed every 4 frames: `tank-talk.png`, `tank-sit-smile-talk.png`, `rozi-proud-shut.png` (only the mouth comes from the owner's edited pictures, the rest is the approved art).

## Character voices (locked 2026-12-12, from Ep 2 on)
Real spoken words, made free with the Mac's built-in voices (`rozi-studio/scripts/mac-voices.py`: voice + pitch shift + speed). Speech bubbles/subtitles stay on screen (most people watch muted).
- **Rozi:** Rishi (English, India), +6 semitones, 175 wpm. Cute, youthful, warm, a little nervous.
- **Tank:** Daniel (English, UK), -4 semitones, 140 wpm. Deep, calm, few words.
- **Flexy:** Aman (English, India), +4 semitones, 175 wpm (owner: not too fast). Energetic, show-off.
- **Flicker:** Tara (English, India), +4 semitones, 160 wpm (owner: clarity first). Small, bright, short phrases.
Tried and rejected: synthesized creature babble (sounds odd, words not understood). Talking needs one mouth-open picture per character.

## Ep 3 "The Mirror King" (Tue 2026-12-15): story LOCKED 2026-12-12 (owner script + all ten writers'-room ideas)
Feature: exercise videos / learn the form. Characters: Rozi, Tank, Flexy (new). About 40 s, end card TOMORROW.
1. Cold open on the joke: Rozi at the mirror ~1.5 s, Flexy slides in mid-selfie (camera click). Flexy (voice): "Brooo! This is MY mirror!"
2. Gag: Rozi looks left/right, camera pulls back to a whole wall of empty mirrors. Optional sticky note "RESERVED – FLEXY". Flexy card: "Loud. Proud. Always on camera." (Scenes 1-3 merged, ~12 s.)
3. Barbell = safe comedy: Flexy loads plates, "Easy bro! Watch this!", strains, red cheeks, the bar does not move; one plate slides off and clangs; record scratch; he leans on the bar like he meant it. No near-accident.
4. Rozi decides to learn first: takes out his phone, hesitates half a second (quiet nod to Ep 2's phone fear), opens RozFit, squat exercise video (owner's screen recording; fallback the library Squat.mp4), slow controlled bodyweight squat. Text: "LEARN THE MOVE. THEN LIFT." Rozi's hopeful 4-note theme; Tank's small nod.
5. Planted mystery: Flexy's selfie flash goes off while Rozi squats; Flexy glances at his screen.
6. Flexy notices Rozi's good squat next to his own reflection (no crowd). "Yo! Little orange guy..."
7. Phone stays hidden: screen glow lights Rozi's face, eyes widen. "Who taught you that?" Then "WAIT... WHAT'S ON HIS PHONE?" Silence, one heartbeat, page turn.
Music: Flexy = Pixabay funk/slap bass at 120 BPM + own record scratch and camera click; Rozi = his 4-note theme. Voices: Flexy speaks (locked Aman voice); Rozi and Tank wordless in this episode.
**Ep 3 FINAL v3 (approved 2026-12-12), 42.5 s:** owner's polish notes applied (Rozi bigger at the mirror + head tilt; Flexy flex/wink/selfie while talking; record scratch on "MY mirror!"; panic -> strain close-up -> clang -> silence -> sheepish look at Rozi -> "...TOTALLY MEANT THAT."; the REAL RozFit squat screen recording, nothing over it; one controlled squat + ding + Tank's nod, Tank present from the phone scene; funk slows, Flexy curious/jealous walks over; Flexy holds HIS phone out to Rozi (screen never shown), Rozi's eyes, Tank looks, cut to black "WAIT... WHAT'S ON HIS PHONE?"). End card: TOMORROW + "The story continues...". Flexy lines: "Brooo! This is MY mirror!", "Heh heh heh", "Easy, bro! Watch this!", grunts, "Yo! Little orange guy...", "Who taught you that?". Owner rule: every line's facial expression must match the words (mouth-open twins per talking pose). Flexy's leitmotif = funk (slap bass) at 120 BPM. Ep 4 must answer: what's on Flexy's phone (the selfie flash during Rozi's squat is the planted clue).
**Ep 3 v4 (2026-12-12, replaces v3), 39.5 s:** after the insights check the owner asked to fix the opening. Rozi alone at the mirror (2.5 s) is cut; Flexy barges in on frame 0 and says "BROOO! This is MY mirror!" at 0.3 s. Everything after the opening is unchanged from v3. Opening rule for new episodes: a face and action in the first second, never text only or an empty scene.
**Ep 3 v5 (2026-12-12, final, owner: "other complete video is good"):** same as v4 with Flexy's full pointing finger restored (video and cover).
**Ep 3 v6 (2026-12-12, current final, owner approved):** same as v5 with cut-out holes filled (Rozi's eye and phone glow at ~33 s, two pin holes on Flexy) and a pale patch in Rozi's hair removed. Check for every new cut-out: look at it on a dark AND a bright magenta background before building.

## Ep 4 "A Familiar Laugh" (Wed 2026-12-16): story LOCKED 2026-12-12 (owner script + nine suggested changes)
Feature: "How to do it" page (written steps for a move). Characters: Rozi, Tank, Flexy, Flicker. Comedy first, mystery last. **40-43 s is fine (owner); nothing rushed, every character gets proper screen time.** Flash 3 (laugh, hair, café table). Times are estimates until the voices are recorded.
1. 0-6.5 s: Flexy on frame 0 holding out his phone: "Bro... look at this!" It is a PHOTO (Ep 3's selfie flash): his selfie with Rozi's perfect squat behind him.
2. 6.5-15 s: Rozi "RozFit showed me." Real app: squat "How to do it" page. Flexy "Wait... you learned that from an app?" ("How did you learn that?" cut: he already asked in Ep 3.)
3. 15-20.5 s: Flexy tries a squat, wobbles, recovers: "Okay... not bad, bro!" Rozi smiles, Tank nods.
4. 20.5-26.5 s: water cooler, Rozi holds the bottle Tank gave him in Ep 2. A girl laughs nearby; the funk goes muffled (not a hard stop like Ep 2); Rozi stops, smile gone, push-in, one heartbeat.
5. 26.5-29.5 s: memory, two shots: her hair from behind, then a café table with two drinks. Faint music box (her sound). Never her face, hands or name; no phone; no dialogue.
6. 29.5-37 s: Flexy walks on showing off, turns, Rozi isn't there. Smile fades, phone slowly lowers, a second of silence, "Bro...? You okay?" (quieter). Don't rush this. Tank says nothing: a hand on Rozi's shoulder.
7. 37-43 s: Flicker glows softly. Rozi: "I... remember that laugh." Black: "WHO WAS SHE?", the laugh once more, very faint. End card: NEXT EPISODE · S1·E5, TOMORROW.
Pictures: 19 (13 new + 6 mouth edits), prompts and references in `~/Downloads/Rozi pics/Ep4 - make these/`. Also needed: screen recording of the "How to do it" page, a natural girl's laugh (Pixabay).

**Ep 4 FINAL (approved 2026-12-15), 43.1 s, -18.1 LUFS:** filed as `Reels/2026-12-16 Story Ep 4 - A Familiar Laugh.mp4` + cover + caption. Voices (locked Mac voices): Flexy "Bro... look at this!", "Wait... you learned that from an app?", "Okay... not bad, bro!", "Bro...? You okay?" (quiet, 140 wpm); Rozi "RozFit showed me.", "I... remember that laugh." (140 wpm). App shot = owner's screen recording of the squat "How to do it" page (no text over it except "EVERY MOVE. STEP BY STEP."). "Not bad, bro!" uses the owner's thumbs-up Flexy (mouth twin). The "a girl laughs nearby" caption was cut: the sound tells it. Music muffles (low-pass) under the laugh; music box in the memory and faint at Flicker; hard silence before "You okay?"; faint laugh once after WHO WAS SHE?. Owner fixes on 2026-12-15: (1) Tank + Rozi is ONE owner picture (Tank crouching, hand truly on Rozi's shoulder); (2) "You okay?" must be said ON screen, facing the one he talks to: Rozi left by the cooler, Flexy right, worried phone-lowered pose NOT mirrored (his eyes already look left). Lesson: before placing two characters, check which way each one's eyes look and put the listener there; never flip a picture to "fix" a gaze without checking the pupils first.

## Ep 5 "SEEN" (Thu 2026-12-17): story LOCKED 2026-12-16 (owner script + four changes)
Christmas comedy -> awkward -> memory -> suspense. ~45 s. Characters: Rozi, Flexy, Tank (Santa hat, no lines), Flicker (sounds only).
1. 0-6 s: decorated gym (tinsel, small tree). Tank in a tiny Santa hat, dead serious, stares. Flexy bounces in laughing: "Brooo! Tank... Santa?"
2. 6-13 s: Flexy shows Rozi his chat (no name, no photo): "Bro, she left me on Seen! Can you believe it?" Rozi smiles, and on the word "Seen" the smile fades; music loses warmth, soft low hit.
3. 13-17 s: grey memory, 3-4 s (not 6: the past comes slowly, full story from New Year): grey Rozi's hand, old phone, a long message scrolls up in fragments, stops on **Seen**. No reply, music box, silence. Never Tara's face, name or the full message.
4. Present: Flexy still laughing, unaware. Rozi steps back and looks away; his phone shows today's workout **not started** (he came to train and never started; this is why the streak breaks). Tank (hat) notices. Flicker dims a little.
5. Rozi walks out (rear view). Home at night: sofa, still in gym clothes, phone beside him with RozFit and the unopened workout; hand moves to it, stops. Flicker weak. Not defeated or ashamed: a hard night.
6. Morning light, same room. The real app's streak screen shows yesterday missed, gently (no red, no punishment; in the app a missed day can still be repaired by a workout within 7 days, 5 repairs per streak). Rozi, quietly: "Day seven... gone?" (the number must match the real screen).
7. Extreme close-up of Flicker, one tiny pulse, light nearly gone, black: "IS FLICKER GOING OUT?" End card: NEXT EPISODE · S1·E6 · TOMORROW.
Rules: playbook 6 holds because **Ep 6 (Fri 18 Dec) is the streak repair that saves Flicker**; Ep 7 (Sat) needs a fresh big cliffhanger. This moves "Flicker weakens" up from Christmas week. Voices: Flexy (Aman +4 175) two lines + laugh, Rozi (Rishi +6 175) one line. Music: playful Christmas tune -> loses warmth on "Seen" -> music box -> sparse piano -> near silence + tiny flame crackle; no horror hits.
Pictures: 16 (owner's production rule: every open/closed pair keeps identical camera, framing, position and lighting), prompts in `~/Downloads/Rozi pics/Ep5 - make these/`. Every prompt names which side each character looks (Ep 4 lesson). Also needed: screen recording of the real streak screen with a missed day.

**Ep 5 FINAL (approved 2026-12-16), 45.6 s, -18.9 LUFS:** filed as `Reels/2026-12-17 Story Ep 5 - Seen.mp4` + cover + caption. Voices (locked Mac voices): Flexy laugh, "Brooo! Tank... Santa?", "Bro, she left me on Seen! Can you believe it?"; Rozi "Day seven... gone?" (quiet, 140 wpm). Rozi's smile fades exactly on the word "Seen". App screens = the real app with local demo data (Today: "Start workout", 7 in a row, caption NOT STARTED.; Streak: 7 · streak on hold, then a close-up of the tapped missed day "Tue, Dec 15 · Missed", the app's own text); the repair card is kept hidden for Ep 6. Owner fixes on 2026-12-16: (1) gaze: Rozi (R1 smile/lost) looks up-LEFT and can't be flipped (R headband), so Flexy stands LEFT, unflipped, looking right at her, phone toward her; in the gym step-back, Rozi left looks away from Flexy, Tank looks left at Rozi, Flexy laughs further back above Tank's shoulder; (2) exit made clear: Rozi walks into a green EXIT door while Tank watches, 2.5 s, no empty gym; (3) missed-day close-up from the real app, never an invented status: the streak is ON HOLD, not gone; (4) end card simplified to S1 · E6 / TOMORROW / ROZI (use this from now on); (5) Flicker must never smile when he is weak: owner's new pictures `flicker-weak.png` (sad, looks LEFT and down) and `flicker-out.png` (almost out, dark background) are now the weak-Flicker look. Music: tiny jingle on Tank's hat, Flexy's funk bass under his line and pulled down on "Seen", music box then silence, gym room sound with the tune distant while he leaves, soft piano at night, Flicker's crackle weaker each time, one tiny crackle on his last pulse. Lesson: check gaze on the exact placed file with a big eye crop, never from thumbnails or memory.

**Ep 6 FINAL (approved 2026-12-18), 52.6 s, -17 LUFS:** filed as `Reels/2026-12-18 Story Ep 6 - Streak Repair.mp4` + cover + caption. The repair = the real app's "Start a workout" button (the app has no separate repair button); the streak comes back only after the workout. App screens from the real app with local demo data (dates are real: missed Thu Dec 17, today Dec 18; the owner OK'd the mismatch with Ep 5): repair card "7 · streak on hold · 5 of 5 repairs left" → Today's workout Foundation B (15 min, 5 moves, 10 sets) → tap Start workout → the real squat screen → set ticks → popup "8 day streak! Streak repaired! 4 repairs left". **8 is correct** (the 7 restored + today's workout; the app then says "8 workouts in a row, Best 8, 4 of 5 repairs left"); caption "7 BACK + TODAY = 8" explains it. Never change app numbers to fit the story. Montage moves are all in the real workout: squat, wall slide, bridge heel dig. Flicker's three states (dim `ep5/flicker-weak.png`, `ep6/flicker-recover.png`, `ep6/flicker-bright.png`, same face) crossfade and grow continuously; the room warms frame by frame. Voices: Rozi "Okay... let's go.", "Not tonight." (140 wpm). Ending: 3:07 AM phone, 1.5 s grey 4:3 flash (Grey Rozi in bed, blurred profile, no name or face), hard cut, complete silence before "Not tonight.", phone face down, WHAT KEPT ROZI AWAKE EVERY NIGHT?, end card S1 · E7 / TOMORROW / ROZI. 3:07 is now a recurring clue. Owner review fixes 2026-12-18: longer repair card (about 3 s to read), clear workout-start step, continuous Flicker recovery, words-first payoff with time to breathe, flame always flickering, Rozi looks at Flicker first, then the phone. Next: Ep 7 (Sat) = Family Chat, big cliffhanger; it adds pressure but must not fully explain 3:07.

**Ep 7 FINAL (approved 2026-12-19), 49.6 s, -16.3 LUFS:** filed as `Reels/2026-12-19 Story Ep 7 - Family Chat.mp4` + cover + caption. Still the Christmas gym (no New Year jump); the gym's early "2027 GOALS" board, Tank writes "Same as last year: Show up." (ink under his hand: `ep7/tank-board-hand.png` is his arm + marker cut as a front layer; the line starts at the marker tip). Family group chat: Mom "Happy holidays", Aunty "Look at your cousin's new job! So proud of him!" (held about 3.5 s, pushed in to read). Grey 4:3 memory: family dinner praising the cousin, Grey Rozi alone at the edge, the aunt: "And you? What do you even do?" (text over muffled murmur, then a pause). Tank on the bench, the REAL streak screen (8 workouts in a row, Best 8, 4 of 5 repairs left; framed with no date line): "Eight days in a row. That's what you do." He keeps looking at Rozi, quietly; Tank supports but does not solve. The song = OUR melody on the 3:07 music-box notes, tinny speaker first, then fills the room; Rozi freezes; the last note rings under WHY DID THAT SONG STOP ROZI?, then silence; end card S1 · E8 / MONDAY / ROZI (Sunday is a standalone short). Lesson: the original Tank bench pictures already looked LEFT; flipping them made him look away. Check eyes on the placed file BEFORE flipping. Next: Ep 8 (Mon) = The Six Years: the deeper story behind the song and 3:07; Rozi confronts it himself.

## WEEKLY MIX (approved 2026-12-19, from the public-numbers check; replaces "episodes daily Mon–Sat")
Why: on Instagram the tips got 263–383 views while the story fell 345 → 223 → 205 → 103 → 116 → 140 (Ep 1–6); on YouTube the story Shorts got 4–22 views and the tips 242–364. Strangers can't follow a serial that needs every earlier episode.
- **Mon** story episode · **Tue** tip (exercise/form, from the exercise clip library) · **Wed** story episode · **Thu** relatable/funny reel · **Fri** tip or app-feature reel (real app only) · **Sat** story episode + big cliffhanger · **Sun** standalone short (unchanged).
- **Story episode rules:** 30–35 s maximum (from Ep 9). First 2 s: a hook a stranger understands. One-line "Previously:" on screen. Each episode CLOSES one question and OPENS one; no mystery stacking. Viewers must feel rewarded every episode.
- **Ep 8 exception:** it reveals the six years, explains 3:07 and resolves the song. It may run longer than 35 s; never cut the emotional payoff to hit the limit, but keep it tight.
- **App-feature reels:** show a real app screen only if its date, deadline and details match the story shown. Never an outdated deadline or misleading state; recapture with demo data when needed (e.g. Fri 25 Dec "Missed Christmas Day? Your streak isn't gone": the Ep 6 repair screen shows Dec 17/18 and "5 of 5 repairs", so recapture).
- **YouTube (owner decision 2026-12-22, replaces the weekend story video):** ONLY tips and muscle exercises, as Shorts and as long videos, with searchable titles. No story episodes and no relatable reels there, in any length. Why: Ep 8 got 1 YouTube view in 28 h, the sitting tip 360 in about 3 h. The story Shorts already posted stay up.
- **Instagram (owner decision 2026-12-22):** tips AND the story series; the weekly mix above is the Instagram plan. The story is growing there: Ep 4-8 = 107, 129, 155, 178, 203 views (2026-12-22).
- **Instagram:** pin Ep 1, the squat tip and the latest episode; highlight "Rozi Story" with the episodes in order; Trial reels for Tue/Fri tips.
- Week of Dec 21: Mon Ep 8 "The Six Years" · Tue tip "Sitting all day? 3 moves for tight hips" · Wed Ep 9 · Thu "Christmas dinner vs your workout plan" · Fri "Missed Christmas Day? Your streak isn't gone" · Sat Ep 10 · Sun short (Instagram). YouTube: the Tue tip; Friday's app-feature reel is not a tip, so it needs a tip or muscle video instead.

## TIP FORMAT "Rozi Explains" (approved 2026-12-19, Tue/Fri slots)
From three reference videos the owner shared (wrists 1.6M, plank 801k, push-ups 6.5M views): copy the FORMAT only, never their topic, words or drawings.
- Hook = a moment the viewer feels or a direct order ("Stand up. Right now."), on a Rozi picture with face and action on frame 0.
- "Don't just X / stop X (do this instead)" angle, one honest surprising point ("THE MYTH"), 3 numbered moves, a plan card, homework, a comment question that picks the next topic.
- Same look every time: dark chapter tag top-left with an orange bar, a 3-move checklist top-right (current orange, done ticked), "GO SLOW · STOP IF IT HURTS" badge bottom-left, captions, RozFit orange as the only accent, paper background.
- Footage: our anatomy clips (`~/Downloads/Exer/exercise (whitout watermark)`), one body per tip (men's set for Tip 01). Own music (`scripts/tip01-music.py` pattern).
- **Tip narrator voice (owner pick 2026-12-19): neural "Akash" (Indian English, premium), natural pitch, rate 0.5**, made with `scripts/neural-say.swift` via `mac-voices.py` character "narrator" (the `say` command can't reach neural voices; run the Swift file interpreted, a compiled binary can't see them). Story episodes keep the locked Rishi voice for Rozi unless the owner changes it.
- Facts: every claim checked and worded honestly (no "shortens muscles", "switches off glutes", "causes back pain"); "Not medical advice" in the caption.
- Two cuts per script: ~45–60 s vertical (IG + Shorts, searchable title) and a 3–5 min YouTube version (long format is now part of the YouTube plan, 2026-12-22).
- Tip 01 "Sitting all day? Don't just stretch your hamstrings" (Tue 22 Dec): script approved 2026-12-19; `src/Tip01.tsx`, 58.6 s; needs the owner's pictures H1–H3 (`Rozi pics/Tip 01 - Sitting all day`).

- **Rozi story voice (owner 2026-12-19): from Ep 8 Rozi speaks with neural "Akash" (natural, same as the tip narrator), so tips and stories sound like one Rozi.** Ep 1-7 stay as published (Rishi). Tank, Flexy and Flicker voices unchanged. In scripts/mac-voices.py, "rozi" lines in ep8 and later switch to Akash automatically.

- **Tip 01 FINAL (approved 2026-12-20, posts Tue 2026-12-22):** "Sitting all day? 3 moves for tight hips", 56.7 s, Akash narration, owner pictures H1-H3. Owner rules from its review: the explanation part shows Rozi (no exercise clip before the moves); NO burned-in subtitles in tips (YouTube/Instagram auto-captions instead); end on "Save this", no question line. Filed: I-Y-Posts/Reels/2026-12-22 Tip 01 - Sitting All Day.mp4 + cover; caption .txt in I-Y-Posts.

- **Ep 8 FINAL (approved 2026-12-21), 43.5 s, -19 LUFS:** "The Six Years", filed as `Reels/2026-12-21 Story Ep 8 - The Six Years.mp4` + cover + caption. Opens where Ep 7 ended (Rozi frozen under the speaker) with "Previously: one song stopped Rozi cold." Tank: "You know this song?" Rozi (R1a/R1b, standing, looks RIGHT at Tank): "We fell asleep to it. Every night. For six years." Grey 4:3 montage, one flash per year (YEAR 1-6): first call (M1), birthday cake at her door (M2), phone playing the song on the pillow (M3), call log "4 h 12 min" (no name, only ♥), the café table (Ep 4), his long message → Seen (Ep 5); the song plays as her music box and stops dead on "Read 3:07 AM" (Grey Rozi in bed, Ep 6). Close-up (R2a/R2b, looks down-RIGHT, one tear): "I still wake up at 3:07." Tank (T1) switches the speaker off: click, real silence. On the bench he sits beside Rozi, says nothing; Flicker warms a little. SO HOW DID HE END UP HERE? with Rozi's four notes; end card S1 · E9 / WEDNESDAY / ROZI. She is never shown. First episode with Rozi in Akash's voice. Owner fix: the voice read "3:07" as "three zero seven"; the line is now written "three oh seven" for the voice (bubble still shows 3:07). Lesson: write times and numbers as words for the voice. The "looks at the gym door" beat was dropped (no picture for it); the question card carries it. Music: `scripts/ep8-music.py` (THE SONG copied from Ep 7). Next: Ep 9 (Wed), 30–35 s, answers "how did he end up here?".

- **LIVING FLICKER (approved 2026-12-22, from Ep 9 on):** Flicker is no longer a wobbling picture. Code in `rozi-studio/src/MotionTest.tsx`: his flame tips sway, fire and sparks rise off him, he squashes and flares instead of crossfading, and his light falls on Rozi and the room. The owner's pictures stay as they are: nothing below Flicker's eyebrows is bent. Works best in dark or evening scenes; in a bright gym the glow is weak. Render with `--gl=angle`. Approved from the 5 s test `out/motion-test/MotionTest.mp4`.

- **Ep 9 "The Weight We Carry" (Wed 2026-12-23): script APPROVED 2026-12-22, about 34 s** (owner's Tank story + changes). Dark gym stairs, Rozi out of breath, living Flicker the only light: "Why are stairs harder than the gym?" Tank's hand helps him; Tank looks at the stairs a little too long. Bench, Rozi closes Ep 8's question: "One night, I didn't know my own face. So I came here." (grey shot: Grey Rozi at the closed gym door, 3:07 AM). "Tank... were you always this strong?" / "No, little guy." Warm BROWN memory (grey stays Rozi's past only): a younger, heavier Tank on the same stairs in the same pose as Rozi. "I had a reason to change." Card WHAT MADE TANK CHANGE?, end card S1 · E10 / SATURDAY / ROZI. Do not mention Tank's dad here. Ep 10 (Sat) idea, not approved: his dad's old gym card, "Mine started at a door too." This moves Tank's secret up from January, so the January episodes need re-planning. Prompts: `Rozi pics/Ep9 - make these/Ep9 picture prompts.md` (6 pictures: Tank's reaching hand reuses the Ep 2 picture).

## WORKOUT VIDEOS BY LEVEL (owner decisions 2026-12-22)
- One muscle and ONE level per video, Shorts and long videos alike. Every level (Beginner, Intermediate, Advanced, Pro) appears every week. A long video (about 5 min) = one muscle at one level, each main move with alternatives (machine busy / at home with a band).
- Never mention tomorrow or the next video: not on screen, not spoken, not in the description. End on "Save this for...".
- Series goes down to two episodes a week on Instagram. Exact day grid proposed (episodes Wed and Sat), not yet confirmed.
- The exercise clips are licensed (the owner bought the licence).
- Template: `rozi-studio/src/Workout.tsx` (a new video = a new entry in DAYS), music `scripts/workout-music.py`, voice `scripts/mac-voices.py tip-back1`, Rozi gripping a bar `scripts/rozi-grip.py`. Level colours: Beginner green; Intermediate blue planned.
- Per move: 10 s, two 5 s reps, an arrow that follows the handle (PULL / SLOW RETURN), two ✓ cues and one ✗, sets and reps always visible.
- **Back, Beginner FINAL (approved 2026-12-22, YouTube Wed 2026-12-23), 42 s:** wide pulldown, seated cable row, machine high row, 2 × 10-12, rest about 1 min. Filed: `Reels/2026-12-23 Back Workout - Beginner.mp4` + cover, YouTube text in I-Y-Posts.
- **Back, Intermediate FINAL (approved 2026-12-23, YouTube Thu 2026-12-24), 44 s:** barbell row 3 × 8-12, close-grip pulldown 3 × 8-12, straight-arm pulldown 3 × 10-15, rest 1½-2 min. Blue #2f6fd0. The plan scene grows to fit its voice line (`cta`/`end` in DAYS); reps can differ per move. Filed: `Reels/2026-12-24 Back Workout - Intermediate.mp4` + cover, YouTube text in I-Y-Posts. Kept for Advanced/Pro: pull-ups, T-bar row.
- **Back, Advanced FINAL (approved 2026-12-24, YouTube Fri 2026-12-25), 45 s:** pull-up 4 × 5-8, T-bar row 4 × 8-10, chest-supported dumbbell row 3 × 10-12, rest 2-3 min. Purple #7a3fc4. Sets can differ per move (`sets` in DAYS). Subtitles are a separate synced .srt to upload in YouTube Studio, not burned in. Filed: `Reels/2026-12-25 Back Workout - Advanced.mp4` + cover, YouTube text and .srt in I-Y-Posts.
- **Back, Pro FINAL (approved 2026-12-26; YouTube Sat 2026-12-26), 46 s:** wide-grip pull-up 4 × 5-8, one-arm cable row 4 × 8-10 each arm, commando pull-up 3 × 3-5 each side, rest 2-3 min. Gold #b37a00. Filed: `Reels/2026-12-26 Back Workout - Pro.mp4` + cover, YouTube text (with an easier version of each move) and .srt in I-Y-Posts. **All four back levels are done.**
- **LONG VIDEO 1, "Back Workout for Beginners" FINAL (approved 2026-12-27, YouTube Mon 2026-12-28), 4:06, 16:9:** wide pulldown (busy: reverse-grip pulldown machine; home: one-arm band pulldown), seated cable row (dumbbell row on an incline bench; seated band row), machine high row (V-bar pulldown; standing band row), back extension machine (back extension bench; band pull-through). All 2 x 10-12, rest about 1 min, 1-2 times a week. Filed: `Reels/2026-12-28 Back Workout for Beginners - Long.mp4` + thumbnail, YouTube text with chapters and .srt in I-Y-Posts.
- **Long video format:** hook, pick your weight, warm-up, then per move MAIN / MACHINE BUSY? / AT HOME?, workout card, tips card, "Save this". Reps are 6 s, text is large for phones, chapters at least 10 s each. A swap must not need the busy machine or repeat another swap. Band moves carry a short safety note (door anchor, check for damage), full list in the description. Code: `rozi-studio/src/WorkoutLong.tsx`, scene lengths `src/long-back1-scenes.json`, voice `mac-voices.py long-back1` then `long-voice.py` (adds pauses, times each sentence; `long-resplit.py` re-records lines the voice runs together), music `workout-music.py` with the scenes file, subtitles and chapter times `long-srt.py`.
- **Owner's refinements on Pro, use them in new workout videos:** the opening has two Rozi poses (pull once, then a flex on the beat; `flex` in DAYS); a black `focus` label per move with the main safety point; warnings at 5 s; never tell everyone to touch the chest to the bar ("comfortable range"); stress a slow, controlled way down; larger plan card text, with "each arm/side" under the numbers. `twoReps` is for clips that already hold two reps.
- **From chest week (owner 2026-12-29):** each workout video opens on an everyday problem, with the level as a small label (back week led with "muscle + level" and was swiped away most). **The RozFit man replaces Rozi in workout openings and thumbnails:** look B, the 3D cartoon man from the yoga mountain and crow poses (sage-green T-shirt, charcoal joggers, black trainers, no mat, no glow), always the same face. He talks, blinks and moves. The 3D muscle clips stay for the moves; the Instagram story stays with Rozi. A small Rozi sits beside the RozFit name at the end only (approved with Chest Beginner). Pictures and prompts: `Rozi pics/Chest week - make these/`. The Pro script is a draft, not approved yet.
- **Chest, Beginner FINAL (approved 2026-12-29, for YouTube Tue 2026-12-29), 34.5 s, -16.5 LUFS:** "Can't do one push-up? Start higher." Two moves only, no gym: incline push-up 3 x 8-10, lowering push-up 2 x 3-5 (3 seconds down), rest about 1 min. The machine chest press was cut because the video promises a first push-up. He fails on the floor, then does an easy push-up on a box while a difficulty meter drops from HARD to BEGINNER; at the end he says "Save this for your first push-up" and does one clean box push-up. Filed: `Reels/2026-12-29 Chest Workout - Beginner.mp4` + cover, YouTube text and .srt in I-Y-Posts.
- **Instagram dates for the workout videos (owner 2026-12-29):** Back Beginner posted Thu 2026-12-24, Back Intermediate Mon 2026-12-28; planned: Chest Beginner Tue 2026-12-29, Back Advanced Fri 2027-01-01, Back Pro Sun 2027-01-03. Files named by Instagram date with their captions are in `I-Y-Posts/Instagram/`; both channels are listed in `I-Y-Posts/POSTING DATES.txt`.
- **Chest, Intermediate FINAL (approved 2026-12-29, version 2, for YouTube Wed 2026-12-30), 38.5 s, -16.3 LUFS:** "Chest not growing from push-ups? Add weight." He looks down at his chest, fed up (picture I1), then flexes (F1). Dumbbell bench press 3 x 8-12, incline dumbbell press 3 x 8-12, pec deck 3 x 12-15, rest 1½-2 min. Owner's form cues used by swapping, not adding: "Wrists over elbows", "Don't over-arch your lower back", "Don't let it pull your arms back"; plan card: "Top reps with good control? Go slightly heavier. Pick a weight you can control. Stop if you feel pain." Still three cues per move, one at a time. `DAYS.chest2` in `Workout.tsx` (new: `step`, `size`, `map` to play a clip to the words), voice key `tip-chest2`. Filed: `Reels/2026-12-30 Chest Workout - Intermediate.mp4` + cover, YouTube text and .srt in I-Y-Posts. Instagram: Thu 2026-12-31, copy + caption in I-Y-Posts/Instagram.
- **Chest, Advanced FINAL (approved 2026-12-30, for YouTube Sun 2027-01-03), 32 s, -16.4 LUFS:** "Bench press stuck? Where does it stop?" He is stuck under the bar in a rack with safety bars (picture A1), then asks you. Pause bench press 4 x 4-6 (stuck near the chest; 1, 2 count), close-grip bench press 3 x 8-10 (stuck near the top; green wrist-to-elbow line), rest 2-3 min, start lighter than your normal bench, safety bars or a spotter. We say "try", never "fix": no study proves these moves end a plateau. The bar takes about 2 s to come down, to match "lower slowly"; check this in every new move. `DAYS.chest3` in `Workout.tsx` (new: `count`, `line`, question cues, pose `bench`), `bench` in `man.py`, voice key `tip-chest3`. Filed: `Reels/2027-01-03 Chest Workout - Advanced.mp4` + cover, YouTube text and .srt in I-Y-Posts. Instagram: no date yet.
- **Push-Up, 3 Checks FINAL (approved 2026-12-29, for YouTube Fri 2027-01-01, moved from Sunday), 25 s, -16.5 LUFS:** the first form tip. Man freezes mid push-up with 1-2-3 on him; STEP 1 HANDS (just wider than shoulders), STEP 2 BODY LINE (head to heels), STEP 3 DEPTH (only as low as you can control); COMMON MISTAKE hips sag, pause, THE FIX squeeze your glutes; one full rep; "Save this for your next push-up." The mistake is a red line on the faded 3D man (no sagging-hips clip exists). Component `rozi-studio/src/FormTip.tsx`, voice key `tip-form1`. Filed: `Reels/2027-01-01 Push-Up - 3 Checks.mp4` + cover, YouTube text and .srt in I-Y-Posts. No Instagram date yet (Sun 3 Jan already has Back Pro).
- **Form tip template (agreed 2026-12-29):** about 25-35 s; no "what you'll learn" line; "STEP 1/2/3" labels for tips, "1/2" for workouts; one common mistake, a short pause, then the fix; show the finished move before "Save this"; sounds only on the freeze and the fix; a next-video prompt only in the pinned comment.
- **New move screen (approved with it, use it in the next workout videos):** 1/2 and a big move name, sets/reps/rest, ONE cue at a time in one spot (`cues` in DAYS, timed to the words), 3D man 15% bigger, one arrow without words, no move list and no black label. Every move must serve the promise in the title. Code: `Workout.tsx` (`man`, `cues`), `scripts/man.py` (talking, blinking, shaking), `scripts/man-raise.py` (his box push-up from two pictures).

## EP 9 "THE WEIGHT WE CARRY" FINAL (approved 2026-12-23, Instagram only, Wed 2026-12-23), 35 s
- Dark stairs, Flicker the only light. Rozi: "Why are stairs harder than the gym?" Tank's hand, then Tank looks at the stairs too long. Bench, Rozi: "One night, I barely recognised myself." Grey door, "ROZI · 3:07 AM": "So I came here." Rozi: "Tank... were you always this strong?" Tank: "No, little guy." Brown memory "TANK · YEARS AGO": heavier Tank on the same stairs, same pose as Rozi, breathing only. Tank: "I had a reason to change." Card: WHAT MADE TANK CHANGE? End card S1 · E10 / SATURDAY.
- Canon: 3:07 AM and GREY memories belong to Rozi only. Tank's memories are BROWN. Tank's reason and his dad are not revealed yet.
- Clarity rules (an outside review mixed up Rozi and Tank): bubble tails point at the speaker (`Bubble tail="left"`), and memories name whose they are.
- Living Flicker is in the series from this episode (`Chars` in `src/MotionTest.tsx`, render with `--gl=angle`). Files: `src/Ep9.tsx`, `scripts/ep9-music.py`, `scripts/ep9-pics.py`, `scripts/cutout.py`.
- Promised on screen and in the caption: Episode 10 on Saturday 2026-12-26.

## EP 10 "THE PROMISE": script APPROVED 2026-12-23 (Instagram, Sat 2026-12-26), about 34 s
- Owner's script + changes. Bench, straight after Ep 9. Rozi: "Tank... what happened?" Tank looks at his dad's old gym card. BROWN "TANK · YEARS AGO", hospital corridor, younger Tank alone: "My dad had a heart attack. He was forty-five." Brown stairs, "128 KG", breathing only. Bench: "I made a promise that day." / "I wasn't going to wait for another warning." His hand closes around the card. Rozi: "And your dad?" No answer. Card: WHERE IS HIS DAD NOW? End card S1 · E11.
- Never "6 years ago" for Tank: six years is Rozi's number. The hospital stays gentle: no patient, machines or doctors in the picture.
- 5 new pictures (T2, T3a/b, C1/C2): prompts and shot list in `~/Downloads/Rozi pics/Ep10 - make these/Ep10 picture prompts.md`.
- Ep 11 must answer the dad question. Proposed, not yet scripted: he is alive and walks through the gym door with a new card. The end-card day waits for the owner to confirm the two episode days.

## EP 10 "THE PROMISE" FINAL (approved 2026-12-24, Instagram only, Sat 2026-12-26), 35 s
- Bench, "Previously: Tank revealed he wasn't always strong." Rozi: "Tank... what happened?" Tank takes out the old gym card. BROWN "TANK · YEARS AGO", hospital corridor: MY DAD HAD A HEART ATTACK. / HE WAS JUST 45. (voice: "He was forty-five."). Brown stairs, 128 KG, breathing only. Tank, card in his hands: "I made a promise that day." / "I wasn't going to wait for another warning." Card close-up (GYM CARD, "Dad" handwritten in blue pen); Rozi: "And your dad?"; the hand closes in three steps, no answer. Card: WHERE IS HIS DAD NOW? End card S1 · E11 / WEDNESDAY / ROZI.
- Tone (owner's review): restrained and personal, never a motivational advertisement. The change began with fear, love and a promise to his father.
- Canon: Tank's flashbacks stay BROWN (the review said "grey"; grey is Rozi's past only). The card is his dad's, cream with one green stripe and one bent corner.
- Promised on screen and in the caption: Episode 11 on Wednesday (2026-12-30). It must answer where his dad is.
- Files: `src/Ep10.tsx`, `scripts/ep10-music.py`, `scripts/ep10-pics.py`, `scripts/ep10-hand-mask.py`, voices `ep10` in `scripts/mac-voices.py`. Named pictures: `~/Downloads/Rozi pics/Ep10 - make these/`.

## RELATABLE REEL "CHRISTMAS DINNER VS YOUR WORKOUT PLAN" FINAL (approved 2026-12-25, Instagram only, Fri 2026-12-25), 22 s
- Not a story episode: no S1 / E label, no episode end card. Rozi treats Christmas dinner as a progressive-overload workout: THE PLAN (tiny plate), SET 1 (one bite), SET 2 (huge feast), SET 3 (dessert), WORKOUT COMPLETE. Tank, deadpan: "Good. One dinner won't undo your hard work." Card: MERRY CHRISTMAS / Send this to your gym partner / RozFit · Coming Soon.
- Rules that made it work: never calories, guilt, food restriction or burning off food; Tank stays calm and never laughs; the tiny plate to huge feast jump is the biggest surprise; bells grow with each set and the music stops for Tank.
- Small movements (bite, surprise, belly pat) are made from still pictures by moving soft-edged areas: `scripts/xmas-anim.py`. Rozi's design never changes.
- Files: `src/Xmas.tsx`, `scripts/xmas-pics.py`, `scripts/xmas-anim.py`, `scripts/xmas-music.py` ("Deck the Halls", traditional), voices `xmas`. Pictures: `~/Downloads/Rozi pics/Christmas dinner - make these/`.
- Suggested, not confirmed by the owner: "Missed Christmas Day? Your streak isn't gone" moves to Sun 2026-12-27 in place of the short funny reel.

## EP 11 "LITTLE GUY": script APPROVED 2026-12-28 (Instagram, Wed 2026-12-30), about 34 s
- Owner's version and Claude's combined, plus three owner fixes. **Tank's dad is alive and well, but careful** (heart attack years ago at 45; his doctor said yes to gentle exercise).
- Bench. Dad, voice only: "Little guy?" Rozi looks up FIRST (it is his name), Tank reacts right after. Dad at the gym door. Tank: "Dad." / Dad: "You kept it?" (his OLD card, in Tank's hand) / Tank: "Always." Two cards close up: old "GYM CARD / Dad", new "DAY 1" (only on the new one). Dad lifts the Santa hat off Tank, silent. One real RozFit screen: "Did your doctor say exercise is okay?", Yes, "You get the gentle plan." appears under it and stays readable; Tank: "We'll take it easy, Dad." Hand on the shoulder, Dad: "Together, little guy."; Rozi understands and smiles. Flexy's selfie smile fades. Card: WHY DID FLEXY STOP SMILING? End card S1 · E12 / SATURDAY / ROZI.
- Canon: "little guy" is what Tank's dad calls Tank; that is why Tank says it to Rozi. Never explained in words. The Santa hat is gone from here on.
- Rules: no joke about the hat or the heart attack, no motivational lines, no grey, no 3:07, no "The story continues" on the end card. The app has ONE screen here: never invent a second one or another button. Caption: "Not medical advice. Ask your doctor first."
- 8 new pictures (D1a/b, T4a/b, H1, S1a/b, K1): prompts and shot list in `~/Downloads/Rozi pics/Ep11 - make these/Ep11 picture prompts.md`. Dad's voice: LOCKED by the owner 2026-12-28 (sample A) = Mac voice Rishi, −3, 125 words a minute ("tankdad" in `mac-voices.py`). Lines recorded in `public/ep11/voice`, app screens in `public/ep11`.
- Ep 12 must answer why Flexy stopped smiling. His old secret (a dad who only praises the cousin) is too close to Rozi's family chat in Ep 7: find him a new story. The Wed/Sat episode days are still not confirmed by the owner.

## EP 11 "LITTLE GUY" FINAL (approved 2026-12-28, Instagram only, Wed 2026-12-30), 34 s
- As the approved script above, plus the owner's final polish: "Previously" caption large on two lines; Dad's old card says "Dad" (larger writing), "DAY 1" only on his new card; the two cards hold 3.2 s; Flexy's smile goes out of focus and comes back as the worried face over 1 s while the camera pushes in; the question holds 2.5 s; end card S1 · E12 / SATURDAY / ROZI.
- App screen = the live app (Settings, Safety rules), checked pixel for pixel. Nothing is drawn on it except the tap; the answer line is only made brighter. Owner rule: do not invent UI.
- Tank and his dad stay visible under the app screen, so Tank says "We'll take it easy, Dad." on camera (`ep11/both-tank.png`).
- Sound: own music (`scripts/ep11-music.py`, its SC must match S in `src/Ep11.tsx`), about -16.7 LUFS. The last step (+3.5 dB, limiter 0.8) is done in ffmpeg after the render, not in Remotion.
- Filed: `Reels/2026-12-30 Story Ep 11 - Little Guy.mp4` + cover, caption in I-Y-Posts (with "Not medical advice. Ask your doctor first.").
- OPEN for Ep 12 (Saturday 2027-01-02): why did Flexy stop smiling? No story yet. His old secret (a dad who only praises the cousin) is too close to Rozi's Ep 7 family chat, so it needs a new one.
