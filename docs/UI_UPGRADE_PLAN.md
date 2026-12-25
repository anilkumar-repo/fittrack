# UI upgrade plan (review of 2026-12-25; phases 1 to 3 built the same day, phases 4 and 5 not approved yet)

Asked for by the owner after user feedback on the UI. The users' own comments have not been seen yet; they may change the order.
Each phase needs its own yes. Visual phases (3, 4 and 5) start with design samples the owner picks from.

**How it was reviewed:** as a guest at 402 x 874 with sample data (home user, gym user, brand-new user), dark theme on every main page,
light theme on Home, Workouts, Progress, Yoga and the finished workout; plus the code.
**Not seen:** signed-in Friends, Chats, Buddies and trainer pages with data, the setup questions, a real Android phone, and how smooth the motion is.

**Keep:** dark and coral look, glass cards, coral hero on Home, streak trail, folding dock (option C), Settings, tab lights, haptics, the setup
questions, trainer tools, the workout library layout. Main text colours pass the contrast check (4.6:1 or better on the pairs measured).

## Phase 1: Trust and clarity (small fixes)

Built 2026-12-25 ("Start Phase 1"). For item 7 the owner picked "A + C": Figtree for text, Caveat Brush for the notebook.

1. **True numbers.** The finished popup, the "Done today" card on Home and "Minutes" on Your week show the planned minutes, moves and sets, not
   what was done (`workout-celebration.tsx:98`, `overview-screen.tsx:108`, `recovery.ts:214`). Show real ones; hide minutes when unknown.
2. **Streak words.** The popup says "27 day streak" and "27 in a row"; the streak counts workouts. One wording everywhere: "27 workouts in a row"
   (also friends, person and clients pages). Fix "1 moves", "1 sets".
3. **Brand-new user.** Coach review says "0 of 0 workouts... your plan fits how you're training". Give it a proper first-week message.
4. **Orange dot on Today** goes away once the workout is done.
5. **After-workout answers** start empty instead of preselected 5 / same / 3, because the coach uses them.
6. **Exercise guide:** our own clip is the video. YouTube becomes a small link, and the main button only when we have no clip.
7. **One font on every phone** (bundled, not downloaded from another site). Today Android shows its own font, and the notebook popup's handwriting
   fonts are normally not on Android. Needs the owner's pick from samples.
8. Sign-in text said once; Terms and Privacy links in the app's colours; no white text on orange ("Use" in Swap).

## Phase 2: The workout (before, during, after)

Built 2026-12-25 ("Yes, build B"). For item 3 the owner picked B, "One set at a time", over a bigger table (A).

1. **Fewer steps to the first set.** Today: Home, Train, check-in, workout. Check-in becomes a small sheet over Train. Pain stays easy to report.
2. **Main button follows the set.** It says "Next: Incline push-up" while set 2 is still open. It becomes "Finish set 2", then "Next move".
3. **Bigger controls** for sweaty hands: weight and reps boxes are 40 px high, set type 36 px, "last time" 30 px. Aim for 48 px, with - / + steps.
4. **Rest** becomes a clear moment: big ring, next set shown, one tap to skip. Can still be made small.
5. **After the workout:** effort as one slider with Rozi's face, like the energy check-in. One title and one back arrow, not two.

## Phase 3: One visual system

Built 2026-12-25 ("Yes, build it"), with the owner's picks 1A (Start on Train stays white/black), 2B (main button is coral in the light theme too)
and 3B (chosen filters are a grey glass lens). **Item 7 is not built:** it waits for a test on a real Android phone.

1. **Buttons:** one main, one quiet, one text style. Today coral, white, dark and gradient versions mix. (White Start on Train was the owner's choice: ask.)
2. **Icons:** one line thickness and three sizes; the same meaning always has the same icon.
3. **Colours by meaning:** coral = act, mint = done, blue = water and rest, amber = warning. "Needs dumbbells" is information, so not amber.
4. **Text:** fewer sizes on one page, 12 px minimum outside chart and dock labels; the date above every title is removed outside Home.
5. **Tap areas** of at least 44 px (yoga filters 36, "See all" 15, library play 38, yoga tip close 32).
6. **Motion:** three speeds from the existing tokens instead of many one-off timings; pictures grow from the list into the guide.
7. **Android:** lighter blur and fewer looping movements when the phone is slow. Measure on a real phone first.

## Phase 4: Exercise pictures, Progress and Yoga

Built 2026-12-25, with the owner's picks 1B, 2B, 3B, 4B and 5B (5B with the one-row bar from the owner's screenshot after scrolling).

1. **Real exercise pictures in lists.** Workouts, "See all moves" and Swap show nearly the same body picture on every row. We already have stills
   for about 130 exercises; use them, and keep the muscle picture where there is none.
2. **Soft picture tiles** in the dark theme instead of bright white boxes.
3. **Progress Overview is about 4.5 screens long.** One hero (this week), then short cards that open. One clipboard Rozi, not two.
4. **Strength:** a chart that answers "am I stronger?" first; plain words; exercise picker with pictures.
5. **Badges** as small medals with their own shape, locked ones greyed, instead of the same circle.
6. **Running workout bar** joins the dock so both together stop covering the page.
7. **Yoga:** today's flow first, breathing below, stronger pictures.

## Phase 5: Rozi and delight

1. **One Rozi.** The 50 app pictures mix about four looks (no hair, short hair, long hair, a different yoga face), and some have pale edges on
   dark. The reels use the final look with long hair and the R headband (`point.webp`). Needs new pictures from the owner; prompts by Claude; no stand-ins.
   Start with the ten most seen.
2. **Rozi moves a little:** blink, breathe, small reactions on the key screens only.
3. **Three big moments:** first workout, new record, level up. Each with its own animation and haptic; ordinary days stay calm.
4. **Shareable workout card** (picture for Instagram). No private data unless the person adds it.
5. **Rozi chat first screen** with a bigger Rozi and tappable cards instead of an empty page.

**Owner's choices (2026-12-25): 1B, 2B, 3B** (`phase5-choice-*.jpg`). Moments: full screen before the notebook. Share picture: notebook page on orange. Chat:
Rozi talks, four rows. **Built 2026-12-25** with the owner's ten new pictures. Left for later: blinking, and the other 48 pictures in the old look.

## Every phase

Type check, tests, lint, build, dark and light, 320 to 430 px, reduced motion, and a check on a real mid-range Android phone (launch is Google Play
first). No database change is expected; real workout minutes (phase 1) must be checked first.
