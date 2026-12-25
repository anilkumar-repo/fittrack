# RozFit design system

The single source of truth for how RozFit looks and behaves. Every screen uses these tokens and components; a new value
needs a reason written here first. The plan and history live in `docs/UI_REDESIGN_PLAN.md`. The approved look is the
mockup at https://claude.ai/artifact/7cTxGV7mMkhBzr4u7rhRi2.

## 1. Principles

1. **One clear next step.** Each screen answers one question. It has one primary button and one hero number.
2. **Rozi guides.** Rozi's scenes mark moments: today's session, water, rest, records, celebrations. Rozi is never decoration on every card.
3. **Dark, warm, premium.** Deep ink with soft orange and teal light, frosted glass cards, and glowing orange actions.
4. **Kind.** No guilt, no blocking pop-ups when the app opens, and plain words.
5. **Fast.** Glass is used where it is seen, never stacked. Motion is short. Everything works with reduced motion.

## 2. Themes

- **Dark is the default** for people who haven't chosen a theme. Light stays in Settings → Appearance, built from the same token names.
- Tokens live in `app/globals.css`:
  - `:root` holds the scale tokens and the light colours;
  - `:root[data-theme="dark"]` holds the dark colours.

## 3. Colour (dark theme)

| Token | Value | Use |
|---|---|---|
| `--page` / `--page-bg` | `#0B0F12` with orange (top right) and teal (left) glows | App background |
| `--glass-fill` | gradient `rgba(255,255,255,.10)` → `.035` | Cards |
| `--glass-edge` | `1px solid rgba(255,255,255,.10)` | Card edge |
| `--ink` | `#F4F1EC` | Text |
| `--muted` | `#A3ABA9` | Secondary text (AA on the page) |
| `--faint` | `#939B9A` | Least important text (AA: 6.8:1 on the page, 5:1 on cards; light theme `#646F6E`, 4.6:1) |
| `--accent` | `#FF8A5C` | "Tap here": buttons, links, picked form answers and switches that are on |
| `--button-primary-bg` | flat `--accent`, text `--on-accent` `#1A0C06`, in both themes | The one main button (the only exception is Start on Train, `.start-cta`: white in dark, black in light; owner's choice) |
| `--lens-bg`, `--lens-ink`, `--lens-shadow`, `--lens-count` | grey glass in dark, white in light | The chosen tab or filter. Never coral |
| `--success` / mint | `#6FD3BE` | Done, recovery, "ready" — nothing else |
| `--water` | `#7CC7FF` | Water and rest (rest ring, light week) |
| `--warn` / `--danger` | amber / coral red | Real warnings (pain, safety, age), errors. Plain information, like "Needs dumbbells", is grey |

Never put white text on orange; use the dark `--on-accent`. Colours that must be told apart also differ in lightness.

## 4. Type

**Figtree** on every phone (`--font-app`), with **Caveat Brush** as handwriting on the workout-done notebook only (`--font-hand`, via `--nb-hand`).
Both are free (SIL Open Font License) and served from `app/fonts/`, never from Google. Other scripts (Hindi, Telugu) use the phone's own font.
Never name a font directly in CSS: use `var(--font-app)`. Weights: 400 body, 600–700 labels, 800 titles and numbers. Numbers use
`font-variant-numeric: tabular-nums`.

| Token | px | Use |
|---|---|---|
| `--text-2xs` | 10 | Badge counts only |
| `--text-xs` | 11 | Dock, chart, calendar-trail labels only |
| `--text-sm` | 12 | Captions, eyebrows, chips. The smallest text anywhere else |
| `--text-md` | 13 | Secondary lines |
| `--text-base` | 15 | Body |
| `--text-lg` | 17 | Emphasised body, list titles |
| `--text-xl` | 20 | Card titles |
| `--text-2xl` | 22 | Section titles |
| `--text-3xl` | 26 | Page titles |
| `--text-4xl` | 30 | Hero titles, big numbers |
| `--text-5xl` | 40 | Celebrations |

Display words (the giant "Day 1", 54–72 px) are the only sizes outside the scale.

*Phase 1 maps every existing size to the nearest token (±2 px). Later phases narrow the set as screens are rebuilt.*

## 5. Space, radius, elevation

- **Spacing:** `--space-1` 4 · `--space-2` 8 · `--space-3` 12 · `--space-4` 16 · `--space-5` 24 · `--space-6` 32 · `--space-7` 48.
  - Page gutter 16. Card padding 16 (hero cards 20). Gap between cards 12.
- **Radius:** `--radius-xs` 6 · `--radius-sm` 12 (fields, thumbs) · `--radius-md` 16 (inner cards, set rows) · `--radius-lg` 22 (cards) · `--radius-xl` 28 (sheets, hero) · `--radius-pill` 999 (buttons, chips, dock).
- **Elevation:** `--shadow-1` (flat), `--shadow-2` (cards), `--shadow-3` (floating: dock, sheets, menus).
- **Glass:** `--glass-blur` on cards and floating layers. Never blur inside a blurred parent. On phones (≤700 px) cards
  that scroll with the page don't blur (`--glass-blur: none`): the blur barely shows over the soft page gradient but
  costs smooth scrolling. Floating layers (dock, top bar, workout bar, sheets) keep their own blur.

## 6. Motion

- `--dur-fast` 150 ms: press and hover.
- `--dur-med` 250 ms: tabs, sheets, the dock resizing.
- `--dur-slow` 400 ms: sheets rising, bigger moves.
- One-off transitions use only these three. Loops, timers, celebrations and the setup animations keep their own time. An exit tied to a
  timer in the code must not last longer than that timer (280 ms for sheets).
- **Growing picture** (`grow-picture.ts`): tapping a move in Workouts or Train grows its picture into the guide (View Transitions; plain opening
  without support, with reduced motion, or with Page motion off).
- Easing: `--ease` `cubic-bezier(.2,.8,.2,1)`.
- Lists stagger by 40 ms.
- Press feedback: `scale(.97)`.
- **Page changes** (`app-shell.tsx`): the new page fades in while sliding 28 px from the side it comes from, over
  250 ms. Tabs follow their order in the dock (left or right). A page one level down comes in from the right, and going
  back comes in from the left. The top bar stays put and its title cross-fades. Back swipes and the browser's back
  button get a 180 ms fade only, because iPhone already slides those.
- **Big moments** (`big-moment.tsx`): only first workout, new record (at most weekly) and level up take the whole screen, one at a time, each with its own
  vibration. Always dark. Everything else stays in the notebook. With reduced motion the finished picture shows at once.
- **Rozi** breathes and hops on a tap (`LivingRozi`) only on Home, a finished workout and the chat's first screen.
- `prefers-reduced-motion: reduce` turns transitions and animations off.

## 7. Layout and navigation

- **Dock:** Today · Workouts · (Rozi, raised) · Progress · Together.
  - It is the same on every page and hides in Rozi chat and workout mode.
  - It shrinks to an icon-only pill while scrolling down and returns on scroll up or at the top.
- **Tab bars** (`.segmented`, `.library-chips`) work like the dock: tap a tab, or press and slide the grey glass lens.
  Keep them to one row that fits the screen.
- **Top bar:** large page title, plus your picture at the top right, which opens Profile. Profile's ☰ holds the plan, settings and the rest.
- **Progress:** three tabs, Overview · Strength · Body; link to one with `?view=`.
  Overview is one week card, then tiles; each tile opens a sheet, also from a link with `&open=`.
- **Running workout:** the Workouts tab becomes the live one (picture, ring, time). Folded, the menu is one row with the workout and a coral play button.
  A past unfinished day shows "Finish logging" above the menu instead.
- **Yoga:** today's yoga first, flows as swipe cards. Home and Yoga both use `useTodaysYoga`.
- **Together:** two tabs, Friends · Chats. Buddies opens from "Train together" on Friends. There is no public feed.
- **Long content:** show the few things people need first, the rest behind "See all" or "Add more".
- **Targets:** at least 44 × 44 px: use `var(--tap)`, not 44px. Phones 350–369 px wide (most Android phones) shrink the whole app (`zoom`), and `--tap` and
  `--text-sm` make up for it. Under 350 px they come out at about 41 px and 11 px, a known exception. A small-looking control grows an invisible `::after` area (see "Easier tapping" at the end of `globals.css`). In a live workout at least 48, with − and + beside every number.
- **Live workout:** one set open at a time, finished sets fold to one line, and one main button at the bottom says what's next.
  Rest is its own page (ring, what's next, Skip rest) and can be made small.
- **Questions before and after a workout:** a slider with Rozi's face. A required answer starts empty ("Slide to answer").
- **Content:** max 560 px wide on phones and tablets.

## 8. Components (`src/components/ui/`)

| Component | Notes |
|---|---|
| `Button` | `variant`: primary (flat coral, one per screen; full-width ones have a left label and a dark round arrow, `.live-next`) · glass · text. `size`: md (44) / lg (54). |
| `Card` | Glass card. `tone`: default · water · success · warning. Never nest cards. |
| `PageHeader` | Eyebrow, title, optional trailing action. |
| `ListRow` | Icon/thumb, title, detail, trailing value or chevron. At least 56 px tall. |
| `Segmented` | 2–5 options. The selected one is a lighter pill. |
| `Stat` | One hero number, label, optional delta. |
| `EmptyState` | A Rozi scene, one sentence, one action. |
| `Chip` | Static tag (muscles, filters). |
| `Sheet` | Titled bottom sheet with a grab handle and ×. Use it for "tap a tile to see more". |
| `ExerciseThumb` (`app/`) | 64 px picture of a move: real still plus a round muscle corner, or the muscle picture alone. Use it in every exercise list. |
| `Medal` (`app/`) | Badge: bronze, silver, gold with a ribbon; locked is a grey dashed circle. |

Exercise pictures sit on `--tile`, never on white, and are dimmed in the dark theme with `--still-dim`.

Their CSS lives in `globals.css` under "UI kit" and uses tokens only.

### Icons

Lucide, one visible line of about 1.7 px at three sizes: `--icon-sm` 16 (in text), `--icon-md` 20 (buttons), `--icon-lg` 24 (menus). Set the matching
`--icon-line` (`--icon-line-sm/md/lg`) with the size. Same meaning, same icon (Back is always `ArrowLeft`). The setup screens, brand mark and
illustrations are outside this rule.

## 9. Accessibility (Phase 9)

- Every text colour passes WCAG AA (4.5:1) on its background in both themes.
- A visible focus ring (`--accent`, 2 px) on everything you can tap, for keyboard and switch users.
- `prefers-reduced-motion`: animations and transitions are off app-wide.
- `prefers-reduced-transparency`: solid cards instead of glass.
- Tap targets: 44 px or more. Known exceptions, all above WCAG's 24 px minimum: the 7-day rows and the streak trail on phones under about 400 px wide,
  dock tabs' width at 360 px, the A–Z rail, and links inside a sentence.
- Glass budget: about 8 blurred layers on a screen, never a blur inside a blur.

## 10. Guard

`src/lib/design-guard.test.ts` (it ignores comments) fails the test run when `globals.css` gains a raw font size or single-value radius
outside the tokens, or more raw colours than the recorded ceiling. Lower the ceiling as screens move to tokens; never raise it.
