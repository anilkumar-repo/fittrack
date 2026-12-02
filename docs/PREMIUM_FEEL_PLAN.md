# Premium feel plan (approved 2026-12-02; phases 1 to 5 built, waiting for the owner's phone test)

Reference: the owner's 5:54 screen recording of the app Tekio (onboarding, plan building, paywall, Today, Training, live
workout). Checked at 1 frame a second, and 16 short clips of transitions at 12 frames a second. A second
recording (2:26: Settings, scrolling Home, Nutrition, Body and recovery, coach chat, quick actions) was checked the same way,
with 11 transition clips. Haptics can't be seen in a video (the first one's sound track is silent). We take the level of finish, not its look:
no copied artwork, body model, AI ball, wording or colours. RozFit keeps Rozi, coral, its glass cards and its own videos.

## What makes it feel good (sizes are estimates, scaled from a 334 px wide video to a 402 pt phone)

| Thing | Seen in the recording | RozFit today |
|---|---|---|
| Question title | about 20 pt, centred, writes in over about 0.7–0.9 s | 30 px, left, appears at once |
| Help text | about 13 pt, grey | 13–15 px |
| Big number | about 46 pt with a small unit | ruler picker exists |
| Main button | about 55 pt high, full width, about 17 pt side gap | 54–58 px, 16–20 px |
| Cards | about 22 pt corners, about 10 pt apart | 22 px corners |
| Answers | rise one after another, about 0.08 s apart | appear together |
| Next question | old one fades out, new one fades in, about 0.2–0.3 s | instant |
| Menu | grows out of its button as glass, about 0.3 s | no such menu |
| Sheet | slides up, about 0.4 s, page dims | similar already |
| Tab change | glass pill slides, each tab has its own light | pill slides; one light |
| App opening | logo, name writes in, light comes up, about 3 s | 1.6 s barbell name |
| Dock on scroll | folds to the current icon, "Ask" bar drops in beside it, about 0.3–0.4 s | shrinks to 84% |
| Settings | slides up as a sheet; pages slide in from the right, about 0.3 s | same list and coloured icons, opens as a page |
| Quick actions | "+" turns into an x, a 3 x 3 grid fades in, page dims | none |
| Recovery | body tinted by freshness, a sheet with one bar per muscle | body map and details from logs, no bars |
| Coach chat | zooms up from its bar; past chats sit behind the page | chat, history sheet and memory exist |

## Design system (owner's choice, with agreed adjustments, 2026-12-02; not built yet)

| Part | Style | Where and how |
|---|---|---|
| Primary button | A, satin coral, dark arrow | One per screen. Inside the coral hero it flips to dark |
| Secondary button | C, glass | No arrow circle, so it stays quieter |
| Featured workout | 9, coral hero | Home only |
| Regular workouts | 8, pure type | My routines only, if wanted. The workout library keeps its current design (owner, 2026-12-02) |
| Workout progress | 6, timeline | Train page and live workout. Minutes are estimates ("About 40 min") |
| Exercise previews | 1, picture row | Train page only. No video still: use the muscle picture, never an empty box |
| Muscle focus | 2, body in focus | Today's targets and Recovery, with the person's chosen figure |
| Rozi messages | 3, Rozi says | Only true statements from real logs |

Rules: at most one coral card and one coral main button per screen. About 70–80% of each screen stays neutral (dark, or light
in the light theme). Coral is for the main action and highlights. Cards 4, 5 and 7 are dropped.

Video check (2026-12-02): 132 of 197 exercises have a video. In 32 sample days each, with no skips or swaps: gym beginner and
gym pro 100% of moves, home with dumbbells and a bench 95%, no equipment 42% (missing: wall push-up, wall slide, prone lat pull).

## Owner's additions (2026-12-02; not built yet)

**Workout library:** keep it. Only three tweaks, each waiting for approval: flat coral play buttons, flat coral selected
filter, and readable small text on the dark Stretch and mobility card (grey on a light gradient today).

**Recovery explanations:** each muscle says why (last sets and exercises), about how many days it needs, which day it is, when
it is ready, and what to do today. Plus "How is this worked out?". Same `muscleRecovery` data and rules, new wording only.
Words carry the meaning, not only colour. Soreness and pain keep their own wording.

**Rozi chat, personality and transparency**
- Already in the app: approve or reject before any change, server-checked status (needs your OK, saving, done, didn't work,
  not applied, expired), an actions list, a thinking picture.
- New look: gentle thinking motion, one expression per state (ready, thinking, suggesting, done, caring, problem), dashed
  "Suggestion, nothing changed yet" against solid green "Done, saved and checked", before and after values, one Activity button.
- New, needs work: the answer comes back in one piece today, so live lines such as "Checking your workout history" need the
  chat route to stream. Step 1: show "Checked: ..." under the answer from the server's real `toolsUsed`. Step 2: stream the
  same names live (both built 2026-12-02). Never show a check that didn't happen. Opus does this, with line-by-line review (AGENTS.md).
- Saving a routine or starting a plan from a card the person taps themselves needs its own confirmation check in this phase.
- The preview's chat is a sample. Rozi must not mention anything RozFit doesn't log, such as sleep.

## Accessibility and layout check (2026-12-02, automated, in a desktop browser, demo profile)

Real app, 10 pages at 320, 360, 402, 430 and 768 px: no sideways overflow, no unnamed buttons, no picture missing its alt.
To fix when each screen is built:
- Avatar letter, white on coral: contrast 2.7 (needs 3). Use dark text.
- Progress, "Healthy range" label: contrast 1.8 dark, 2.0 light (needs 4.5).
- Yoga "See all" links are 15 px high. Give them a 44 px touch area.
- 10 px text on Progress dates and the profile ring. Use at least 11 px.
- Stretch and mobility small text in the library (above).
- Text sizes are fixed in pixels, so the iPhone's Larger Text setting probably doesn't change them. Test it, and consider a
  "Bigger text" setting.
Automated checks can't judge text on gradients or glass, screen reader quality, motion or sunlight. Not tested: a real phone
(no iPhone simulator is installed here), VoiceOver, signed-in pages, sheets and the workout log.

**Open decision:** main buttons are dark in the light theme today. Satin coral there would change the light theme's look.

## Final phases (each is approved, built, tested and committed on its own)

1. **Haptics and a "Feel" page in Settings** (haptics, page motion, tab lights on/off). One light tick when choosing an
   option, Continue, changing tab, ticking a set and opening a menu; a strong one on finishing a workout. Reuses
   `src/lib/haptics.ts`. Browsers only allow vibration after a tap, so none when the app opens. iPhone support is a
   workaround Apple can change: test on the owner's phone first. Reliable haptics need a native wrapper (for example
   Capacitor).
2. **Live workout.** Exercise video on top, round pictures instead of numbers, workout time, one glass "..." menu for How to,
   Swap, Plates, Notes and Skip. Must still fit one phone screen with 3 sets. No video: keep the muscle picture.
   Every exercise keeps a ▶ that opens its full video, and shows its still picture if the clip can't play.
3. **Dock (owner's change, 2026-12-02).** Home's cards stay exactly as they are today (workout, water, this week and the
   rest), with the profile in the top-right corner. New: the folding dock with "Ask Rozi", a light per tab and the "workout
   running" bar. The "+" quick actions and the exercise pictures on Home are dropped. Update the same day: only the Today's workout card will be
   redesigned, as the coral hero (card 9).
4. **Setup motion.** Titles write in, answers rise in order, questions cross-fade; Rozi fills with colour while the plan is
   built, from real answers. Screen readers get the whole title at once.
   Added by the owner on 2026-12-02: a new main button (style A) and a full date of birth on three wheels. The
   app asks only for the year today, though the profile already has a birth date field; phase 4 must check how it is saved
   and keep the minimum age. New Rozi pictures: `docs/ROZI_PLAN_PROMPTS.md`.
5. **Recovery, Rozi chat, Settings, Profile.** Recovery bars built on the existing `muscleRecovery` (days since training
   against days needed, never a made-up health score); chat welcome card and past chats behind the page; Settings as a
   sheet with sliding pages; profile level ring from `levelProgress`.
   Settings also gets, at the bottom (owner's request): Contact and feedback, About RozFit, Privacy policy, Terms of use,
   Health and safety note, Licences and credits, and the app version (0.1.0 in `package.json` today). RozFit has no Privacy
   or Terms pages yet. Claude can draft them from what the app really does, but the owner must give the legal name, country
   and contact address, and have them checked by a lawyer before a public launch. They must also open without signing in.
6. **Later, needs its own design:** supersets (new logging and planner rules).

**Train page before starting** (preview 4b): built after phase 3, on 2026-12-02.

**Owner, 2026-12-02:** the Rozi plan pictures are ready (`~/Downloads/Rozi & Fluffy Mascot`). There is no legal name or company
yet, so Privacy and Terms can only be drafts with the owner's details left blank; they must not be published like that.

Everything respects "reduce motion" and the light theme. No database changes are expected in phases 1–5.

## Not taking

Paywall and rating pop-up during setup, "how did you hear about us", body-shape questions (can feel judging), promised
muscle-gain charts, and nutrition or calorie tracking (RozFit has no such feature).

Preview: `rozfit-final-preview.html` (sample data, twelve screens), kept outside the repo.
