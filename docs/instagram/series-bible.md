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

**Ep 1 built 2026-12-09 (waiting for owner's go):** `rozi-studio/src/Ep1.tsx`, sound `scripts/ep1-music.py`, out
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
4. **Weekly rhythm (changed 2026-12-09):** **Sat = episode that ends on suspense** · **Sun = no episode** (other
   content, see "Sundays") · **Mon = suspense revealed, story continues**. Tue–Fri stay short standalone posts (move of
   the week, tips) with a character cameo.
5. **Not movie clichés:** no revenge, no "now I'm rich, look at me", the ex is not a villain, love is shown through
   respect, not chasing.
6. **Colour = confidence.** In the past Rozi is **grey and looks bad** (see "Grey Rozi" below). Today he is orange. Each
   win brings a little more orange back.
7. **The past comes slowly.** For weeks we only show **memory flashes** (½–1 second, grey, glitchy) that hit Rozi in the
   middle of normal moments. The full flashback arc comes only after viewers are hooked and guessing.
8. **Every character has a secret story** that gets its own episode, and every character stands for a real problem the
   app solves.
9. Discuss each episode with the owner before building it; never post (owner posts).

## Cast

| Character | Who they are on the outside | Their secret story (own episode) | App benefit they carry |
|---|---|---|---|
| **Rozi** | small, kind, soft-hearted, starting over at the gym | the 6 years, the rejection, the people who looked down on him (revealed slowly) | the whole app |
| **Tank** | huge, quiet, scary-looking gym regular | was 128 kg and out of breath on stairs; his dad had a heart attack at 45 and Tank promised him he'd change. He keeps his dad's old gym card in his bag. That's why he never laughs at beginners | workout buddy, nudges, progress over months |
| **Flexy** | mirror selfies, ego lifting, bad form, loud "bro" talk | at home his dad only praises his cousin; the gym mirror is the only place someone "sees" him. Gets hurt from bad form, Rozi helps him | exercise videos and form tips, real progress charts instead of showing off |
| **Mira** | calm, focused, trains alone with headphones | a dancer who stopped after a knee injury, rebuilding slowly, scared to start again | buddy streaks, gentle plans that fit your level |
| **Tara** (the ex) | only in flashbacks: face never clearly shown (hair, back turned, phone light) | she simply didn't feel the same; not a villain. Her name is shown for the first time on Rozi's phone when she texts back | (the pain that started everything) |
| **Flicker** | a tiny streak flame that lives in Rozi's phone | Flicker was "born" the day Rozi finished his first workout; if he skips, Flicker shrinks | streaks, calendar, streak repairs |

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
