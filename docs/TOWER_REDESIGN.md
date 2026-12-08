# Tower redesign — brief (2026-12-08)

The user's request, quoted exactly as written:

> Dont stop working on the game until you have a working version that fulfills all my wishes:
> - not looking vibe coded
> - level floor progression, game-like
> - connections and interleaved practice opportunities for all types of exercises for all types of sessions and motivations
> - everything connected seamlessly, no scrolling menus anymore or menus with 5 tailwind buttons
> - the practice menu redesigned or removes completely and instead its exercise types integrated seamlessly into the game
> - don't go by lecture week but instead by topics of the course for everything. Also for the progress bars. Remove the lecture week logic and instead go by content
> - implement the points you've just suggested
> - for learning game mechanics inspo look at project LRNJ or shujinkou for example
> - I like the running animations of your portal designs, you can implement a more live aspect for this aspect of the game as well!
> - finally, revamp the whole menu thing or remove and replace it, if you unify "map", "practice", "formulas", "campaign", "run" and"exam hall " we dont need a top bar button for that anymore. In general try to make the games layout a bit more minimalistic while retaining all features in the necessary parts

Earlier feedback on the mockups (in `docs/mockups/`):
- The favourite is the **tarot spread** (`campaign-tarot.html`). But some mockups had too much text, some had text that was too small, and there were not enough colours and symbols. → Use **bigger text, less small print, more colour, more symbols/icons**.
- Loves **dungeon A** (`dungeon-A-tower.html`, a pixel Exam Tower with floors) and **dungeon E** (`dungeon-E-crypt.html`, a 3D crypt corridor with sealed doors, torches, plaques and hearts).
- "I love me a leveling up tower with floor progressions and miscellaneous attack sorts and bosses etc, maybe we can combine the whole content we have."
- **NOT wanted:** the "vibecoded" look, meaning purple (or any) gradients, rounded pill buttons, Tailwind-like button rows and generic cards. The game should have its own style.

## Standing constraints
- Physics content is never changed or deleted. Only the UI and structure change. Never write into `materials/`.
- Don't delete content (quests, cards, sheets, exams). Features may move but must stay reachable.
- No "X minutes" time estimates in the UI. The exception is the boss timer (2 min per exam point), which is a game rule.
- Hints remain real graded hints. Explanations cite sources.
- Testing: quick targeted Playwright checks only (`game/test/*.mjs`, http server, `executablePath: '/opt/pw-browsers/chromium'`). Update existing tests that break because UI moved (e.g. `campaign-smoke`, `extras-smoke`, `exam-smoke`, `pile-smoke`). `rooms-smoke` and `theme-smoke` have pre-existing 404 failures; ignore those.
- Commit flow after each phase, from repo root:
  `git add -A && git commit` on branch `claude/affectionate-babbage-d862tl`, then
  `git fetch origin main && git merge --no-edit origin/main && git push origin HEAD:main && git push -u origin claude/affectionate-babbage-d862tl`.
  Commit messages end with the two lines
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and
  `Claude-Session: https://claude.ai/code/session_01S59i5U5QFFTq3fjUxsz8en`.
  Do not put model IDs anywhere else. Do not commit big binaries or release files.

## Where things are
- `game/src/main.js`: boot, top bar, `openOverlay(kind)` (campaign/exam/pile/map/missions/menu/stats), `STUDY_TABS`/`TABS`, `renderStudy(tab)`, `toast()`, `statsHtml()`, `ctx.go(k)`, `loadRoom` → `world.setRegion(courseId)`.
- `game/src/campaign.js`: `buildWeeks(cfg, catalog, sheetsByCourse)` returns weeks `{n,title,theory,practice,sheet,reading}`. **This is the lecture-week logic to replace with topics.**
- `game/src/campaignui.js`: `createCampaign(ctx)` → `html/wire/setTab`, the `PORTALS` list (21 practice portals, `portalBadge`, `openPortal(k)`, `extrasHtml()`), the current "exam dungeon" (`enterDungeon`, `dungeonHtml`, armour) — **this gets replaced by the tower**.
- `game/src/sidequest.js`: side quests ("Losing focus? Side quest") and bounties. `achievements.js`, `missions.js`.
- `game/src/battle.js`: `enemyOf(card)`, `spriteSvg(e,size)`, `KIN` per course, `ROLE` per card type. Reuse these for the monsters.
- `game/src/world.js` + `decor.js`: Three.js hall, `setRegion(id)`, `hubMode`, per-region decor (`buildDecor`), and `canvasTex` (which bypasses the light-mode canvas remap through the raw `__fill`/`__stroke` setters from `theme.js`).
- `game/src/store.js`: state, flags, `activeTotal/activeSplit`. Counters are merged by `merge.js` (summed), so don't add all-time counters that double-count.
- Content: `game/content/radar.json`, 61 topics `{course, topic, label, count, of, rooms[], note}`, where count/of = in how many old exams the topic appears. **This is the topic backbone.** `game/content/links.json` holds cross-topic links. Boss encounters are encounter type `'boss'` (25 QM, 10 SS, 16 astro) with points (time = 2 min × points). Look at the catalog loader in main.js/cards.js to see how cards are tagged with topics or rooms.
- Style: `game/style.css` (contains the purple `.cp-hero` gradient and pill buttons that must go), `theme.js` (light mode).
- Mockups: `docs/mockups/*.html` (open them via the http server). `gen*.py`/`data.py` generated them.

## Phases (each one commits + pushes, and each must leave the game working)

### Phase 1 — Topics replace lecture weeks everywhere
- Add a `topics` module: per course, an ordered list of topics (script order, which you can derive from the room or script chapter order; radar `label` is the name), each with exam frequency (`count/of`) and **every card/quest/sheet problem assigned to exactly one topic**. Fall back to a mapping by room → topic, and for leftovers by keyword. Ship a test that reports zero unassigned cards.
- Remove the lecture-week logic and UI: `buildWeeks`, week tiles, "behind by N weeks" setup, weekly plans, any "week" progress bars. Progress bars become **per-topic mastery** (cards done / seen / due) and per-course totals weighted by exam frequency.
- The "what should I do next" suggestion picks by topic: low mastery × high exam frequency, plus due reviews.
- Keep exercise sheets, now grouped under their topic.

### Phase 2 — The Tower (A + E combined)
- One tower per course. Floors = topics in script order. Every 3–4 floors there is a **boss floor** with old-exam problems of those topics. The **crown** is a full old exam (the existing exam hall / mock exam).
- Each floor holds that topic's cards as varied "attack sorts" with their own icon and colour: lesson/theory = *Fog* (read and reveal), quiz = *Swarm*, calc = *Duel*, derivation = *Ritual*, exercise sheet = *Warden*, lab/sim = *Contraption*, Fermi estimate = *Gamble*, units = *Trap*, formula recall = *Rune*.
- Rules:
  - **Hearts:** a wrong final answer costs a heart, and 0 hearts means retreat; the floor progress is kept.
  - **Relics:** permanent passives earned from bosses, e.g. +1 heart or a free hint.
  - **XP, level-ups and a floor key.** A floor is cleared at ≥ 70 % of its cards.
- Boss timer: 2 min per point.
- **Tower overview:** pixel-tower style like mockup A (`dungeon-A-tower.html`), with stacked floors and the current floor lit. Click a floor to enter it.
- **Floor scene:** 3D crypt like mockup E (`dungeon-E-crypt.html`), built with the existing Three.js world. It's a corridor with one sealed door per card, torches and plaques, and a HUD with hearts, timer and floor name. Approaching a door opens the existing card or battle UI for that card. If 3D gets too heavy, a 2D canvas corridor is acceptable, but keep it animated.
- **Interleaving and connections:**
  - side doors/portals to linked floors in other towers (`links.json`);
  - "echo" monsters, meaning failed or due cards that respawn on earlier floors (spaced repetition);
  - the side quest and bounty system;
  - a **mixed floor** that pulls random due cards from all cleared floors and all courses.
- **Session lengths and motivations:**
  - a quick "one door" run;
  - a normal floor;
  - a long boss attempt;
  - a "lazy day" option of reading or flashcards only.
- Research **LRNJ** and **Shujinkou** (web search) for mechanics and borrow 2–3 concrete ideas. Write them into this file under "Inspiration" with what was adopted.
- **Live portals:** use the spinning-ring portal animation the user liked (`.pt-ring` / `pt-spin` in `style.css`) for floor entrances and side doors, and add idle animation (flicker, drifting particles) to the tower.

### Phase 3 — One hub, no menus
- Remove the top-bar buttons and overlays for map, practice/extras, formulas, campaign, run and exam hall. Replace them with **one hub screen in the tarot-spread style**: a few big cards, namely the three course towers, *Today* (the suggestion), the *Codex* (formulas, glossary, notes) and *Stats*. Use big symbols, colour and little text, with no scrolling lists and no rows of buttons.
- Integrate the practice modes into the world as places or objects instead of a menu: forge = anvil, units duel = trap door, Feynman = shrine, drills = training dummy, mistakes = graveyard, calibration = oracle, codex = library, mock exam = tower crown, and so on. Map **all 21 `PORTALS`** somewhere reachable and update `extras-smoke`.
- Keep the HUD minimal: hearts/XP/level, a hub button, and settings behind one gear.

### Phase 4 — Tarot art direction everywhere
- Colours:
  - felt green table: `#1f3a2e`, `#16291f`;
  - cream cards: `#f3e9d2`;
  - gold: `#c9a227`;
  - crimson: `#9b2335`;
  - ink: `#1b1b1b`;
  - per-course accents: QM indigo-blue, SS copper/teal, astro deep-violet-night. Use flat colours, never gradients.
- Fonts: Cinzel (titles) and Libre Caslon Text (body), vendored under `game/fonts/` (OFL, from Google Fonts). Optionally a pixel font for the tower (Pixelify Sans).
- Shapes: square or slightly bevelled card frames, double gold rules and ornaments. No pill buttons, no gradients and no glassmorphism. Remove `.cp-hero` and the like.
- Base size ≥ 17 px with big headings and fewer captions, plus icons and symbols everywhere (course glyphs, suit-like icons per attack sort).
- Light mode: keep it working; a parchment variant is fine.

## Inspiration

- **Project LRNJ / Slime Forest Adventure** (lrnj.com): in this retro RPG, monsters attack by throwing a character at you. You answer by typing it, and the fight happens while you walk around.
  - Adopted **Ambushes**: walking the floor corridor can trigger short random encounters (quick quiz, unit or formula-recall items). They are weighted towards items you got wrong or that are due, which gives spaced repetition without opening a menu.
  - Adopted **Speed = damage**: a fast correct answer on a quick item is a critical hit that gives bonus XP. Slow answers still count; you just don't get the crit. Exam problems are never sped up beyond the boss timer.
- **Shujinkou** (Steam 1386630): a turn-based dungeon crawler. Grammar lessons sit on *Kanban signboards* scattered through the labyrinth, and a display toggle (English / Furigana / Japanese) scaffolds the difficulty. Enemies have elemental weaknesses.
  - Adopted **Signboards**: the topic's theory and lesson cards are plaques on the corridor walls (Fog doors). Reading one lights a torch, and a lit plaque gives a free hint in that floor's fights.
  - Adopted **Assist level**: a per-tower toggle with three levels.
    - *Training*: formula sheet open and hints cheap.
    - *Standard*.
    - *Exam*: no formula sheet, hints cost hearts, and XP is doubled.
  - Adopted **Weakness**: before a Duel or Boss, pick the governing principle or formula (a rune) from 3 options. Picking the right one is a "weakness hit" that gives bonus XP. This trains choosing the approach, a classic exam skill.

## Progress log
(each phase appends what was done, and what was moved where)

### Phase 1: topics replace lecture weeks (2026-12-08)
- **New `game/src/topics.js`** (pure, no DOM), built on `content/radar.json`. Each course is an ordered list of topics in script order:
  QM 24 (script ch. 1-11), solid state 14 (script ch. 1-6), astro 25 (Choudhuri ch. 1-14). Two extra topics are not in the radar:
  astro `relativity` (ch. 12-13, count 0) and astro `full-exams` (`crown: true`, the exam-hall multiple-choice sets).
  All 750 cards (lessons, quizzes, derivations, calcs, labs, bosses, readings, sheet and book exercises, sims) have exactly one topic.
  The rules, in order: `PIN` (id to topic, hand-checked), the Choudhuri chapter (astro book exercises), `KEYWORDS` (a room bonus for
  topics whose radar rooms hold the card), the room's only radar topic, then `ROOM_DEFAULT`. `node game/test/topics-check.mjs --list`
  prints every topic with its cards.
- **API:**
  - `buildTopics(radar, catalog, sheetsByCourse)` returns `{ courses: {cid: [topic]}, byKey: Map('cid/topic'), topicOf: Map(encId -> 'cid/topic'), via, unassigned }`.
  - A topic is `{ key, id, course, label, n (1-based floor in script order), count, of, freq = count/of, crown, rooms, ids (all cards), counted, reading, theory, practice, sheet, exam, extra, sheets: [{n, title, q: [{q, id}]}] }`.
  - `bucketOf(e)` / `isCounted(e)`: sims, the sandbox and book exercises outside the sheet plan go to `extra` and are not counted.
  - `topicStatus(t, {isPassed, isSeen, isDue})` returns `{n, done, seen, due, mastery, empty}`.
  - `courseMastery(list, st)` returns `{weighted, pct, n, done, seen, due}`, weighted by `weightOf(t) = 0.15 + freq`.
  - `topicPriority`, `rankTopics(courses, st, only)`, `nextInTopic(t, st)`, `suggestNext(courses, st, {only, skip})`: low mastery × high exam weight, plus due reviews.
  - The campaign exposes `campaign.topics()`, `topicOf(id)`, `topicStatus(t)`, `courseMastery(cid)`, `masteryAll()`, `next()` and `roomsOfTopicOf(id)`.
- **Removed:** `buildWeeks`, `weekStatus`, `position`, `lectureWeek`, `taughtWeeks`, `catchUpDate` (campaign.js); the "where are you" setup
  (`#cp-setup-ok`, `campaignKnown`/`campaignSetup`/`campaignSkim` flags are now ignored); week tiles, the ghost, the "mark weeks done",
  skim, scouting, triage, "weeks behind" (also gone from `stat()`; notify.py never needed it), `weeks()` in the campaign API.
- **Changed:** `buildRun({topics, ...})` picks topics by priority per course (reading → exercise, old exams once a topic's reading and
  theory are done). The Progress tab has one row per topic: a mastery bar (done, lighter = tried), exam count, due reviews; a topic
  unfolds into its cards with its sheet questions grouped by sheet; there is a "Next" suggestion. Course totals are weighted by exam
  frequency. The summary stop follows mastered topics (`summaryTopics`). The second pass counts from topic n. The room "overrun" look
  means reviews are due there. Groundwork and the reading fallback use the previous topic. `memory.forecast({groups})` replaces `weeks`.
  Calendar-week features stay: streak freeze, the run-day pips, the weekly chest, the "This week" stats.
- **For Phase 2:** floors = `topics().courses[cid]` (use `t.n`). Boss floors can take `t.exam` of 3-4 consecutive topics. The crown is
  the exam hall plus astro `full-exams`. Two QM topics (wkb, born-partial-waves) and solid-state superconductivity have no cards yet,
  so skip or grey them. `campaign.json` (week config) is no longer read for weeks, only for `courses[c].short`.

### Phase 2: the Tower (2026-12-08)
- **Where:** `game/src/tower.js` (pure rules, no DOM), `game/src/towerui.js` (overview, floor runs, HUD, modals), `game/src/rooms/crypt.js`
  (the 3D corridor), tower CSS at the end of `game/style.css` (`.tw-*`, `#tw-hud`, `.cp-tower*`), pixel fonts in `game/fonts/` (OFL).
  Smoke: `node game/test/tower-smoke.mjs`; screenshots: `node game/test/tower-shots.mjs` writes `docs/shots/tower/`.
- **Towers:** `buildTowers(topics, encOf)`: one tower per course, floors = topics with cards in `t.n` order; after every 3 floors a boss
  floor (`cid/boss-<topicId>`) with the old-exam bosses (`t.exam`, type boss) of those floors; the crown (`cid/crown`) is the exam hall plus
  astro `full-exams`. Topics without cards are skipped. A floor key needs 70 % of its counted cards passed (`CLEAR`); a boss floor
  opens with 2 of its 3 keys ("Challenge it anyway" forces it). Boss timer = 2 min per point (points = boss `minutes / 2`).
- **Attack sorts** (`SORTS`, `sortOf(e)`): Fog (lesson/reading), Swarm (quiz), Duel (calc), Ritual (derivation), Warden (sheet),
  Contraption (lab/sim), Gamble (Fermi), Trap (units), Rune (formula recall), Boss. Each has an icon (`icons.js`, also `drawIcon` for canvas)
  and a colour used on tiles, 3D door seals and plaques.
- **Rules:** 3 hearts (+1 with the Vial relic); the first wrong answer or failed card per card per run costs one heart (battle.js `setHooks`
  reports wrong answers and hints); 0 hearts = retreat. Relics drop on boss wins in order (vial, quill, aegis, lens, lantern, laurel).
  Signboards (reading cards) light a torch = one free hint on that floor. XP: key +50, boss +120, weakness rune +10, echo +12; Exam assist
  doubles card XP, costs a heart per hint and closes the formula sheet; Training opens it and refunds hints. Duels and bosses start with a
  weakness-rune pick (the right rune is the cited script reading, distractors are nearby readings, else topic labels).
  Ambushes every ~15 m walked (echo of a due card, or a quick Swarm/Trap/Rune fight). Session options: full floor, one door, lazy day
  (signboards and the rune shrine), boss attempt / one problem; the mixed hall shuffles due cards and cards from cleared floors.
- **State:** store flag `tower` = `{assist, keys, relics, bossWins, lv, cur, sel, run, init}`: all maps of timestamps or last-write values,
  no summed counters, so `merge.js` keeps it (last write wins). XP goes through `store.addXp` as before. Achievements: `stats.dungeons` /
  `dungeonClears` now count boss-floor entries and wins.
- **Entry points:** top-bar `#btn-tower` (also in the compact bar), key U, the campaign's Tower tab (replaced the old "Exam dungeon":
  `enterDungeon`/`dungeonHtml`/`settleDungeon` are gone). In a floor: E or click a door, Q leaves, U back to the tower.
  `window.__game.tower` has a test API (`open, enter, towers, run, state, crypt, interact, its, end, ambush`).
- **For Phase 3:** the 3D floors reuse `world.js` with a fake room `tower:<key>` (main.js `enterTowerFloor`); `player.bounds` clamps the
  corridor. Open ends: no sound design of its own, the overview tower shows ~10 floors at a time (it scrolls), mobile layout is basic
  (single column under 900 px), the crown hall's exam sets are plain doors (no special crown scene). Pre-existing smoke failures (404 on
  optional `guides.json` in exam-smoke and pile-smoke) are unrelated.

### Phase 3: one hub, no menus (2026-12-08)
- **Where:** `game/src/hub.js` (the hub: tarot spread, courtyard of practice places, Codex), hub/HUD/suits CSS in the Phase 3 block at
  the end of `game/style.css` (`.hb-*`, `.hud-btn`, `.cp-suit*`, `.tw-side*`, `.gl-list`), new icons in `icons.js` (anvil, trap, shrine,
  dummy, grave, oracle, cauldron, hourglass, board, cross, well, sigma, alpha, quill, journal, map, stars, bridge, flask, sun, spread,
  medal). Smoke: `node game/test/hub-smoke.mjs`; screenshots: `node game/test/hub-shots.mjs` writes `docs/shots/hub/`.
- **Hub:** the start screen leads into it, and H, M, the HUD "Hub" button, Esc from the root overlay and the tower's close button all
  come back to it. Six cards: Today (run pips ring, due count), the three towers (one ring segment per topic, coloured by mastery,
  red tick = due, spinning dashed ring), Codex, Stats (level medal). Below: the courtyard (13 practice places as plinths, a live
  ring when something waits there). Header: days to the exam, a "Next" button from `campaign.next()`, Walk and gear.
- **Minimal HUD:** Hub button, level/XP (opens Stats), hearts in a tower run, due-reviews chip (opens the due card), gear
  (settings and help). `?test=1&hub=1` opens the hub in tests; `window.__game.hub = {open(view), isOpen, view}`.
- **Campaign overlay = the ledger:** five suits (Run, Progress, Trophies, Stats, Log); run settings fold under the run
  (`details.cp-settings`); the Tower tab moved to the hub tower cards, Extras moved to the courtyard, the Codex Simulations card and
  the run settings fold. The study hub has no tab rows any more: each tab is a place with its own title.

| Old place | New place |
|---|---|
| Top bar Tower (`#btn-tower`) | Hub tower cards · T (U kept as an alias) |
| Top bar Today's run (`#btn-run`) | Hub Today card · R starts it |
| Top bar Campaign (`#btn-campaign`) | Today / Stats cards → ledger suits · C |
| Top bar Menu (`#btn-menu`), compact/long menu | The hub · M (H toggles) |
| Map (`#btn-map`) | Codex → Map · Shift+M |
| Formulas (`#btn-codex`) | Codex → Formulas · B |
| Exam hall (`#btn-exam`) | Courtyard Crown · X |
| Study hub (`#btn-pile`) with 11 tabs + More | Courtyard places · V (last place) |
| Missions (`#btn-missions`) | Courtyard Notice board · J (journal; was T) |
| Nexus (`#btn-nexus`) | Codex → Nexus · N |
| Connections (`#btn-conn`) | Codex → Connections (all) · gear "Connections here" · map · K |
| Profile (`#btn-profile`) | Gear → Profile · P |
| Help (`#btn-help`), tutorial (`#help`) | Gear → Controls and help · F1; gear → Replay the tutorial |
| Guide toggle (`#btn-guide`) | Gear → Guide on/off |
| "Full top bar" toggle (`hud`) | Removed (the HUD is always minimal) |
| Campaign tabs Today/Progress/Trophies/Stats | Ledger suits Run/Progress/Trophies/Stats |
| Campaign tab Tower | Hub tower cards |
| Campaign tab Extras | Courtyard + Codex Simulations + Run settings fold |
| Study tabs today/week | Ledger Log suit |
| Study tabs script, sheets, summary, radar | Codex cards Script, Sheets, Summary, Radar |
| Study tabs drills, mix, units, forge, derivs, feynman, calib, mistakes, weak, pile | Courtyard: dummy, cauldron, trap, anvil, altar, shrine, oracle, graveyard, infirmary, well |
| PORTALS quick, missions, exam | Courtyard hourglass, notice board, crown |
| PORTALS codex, nexus, connections, map | Codex cards |
| (new) | Codex Glossary page (per course + constants); tower side doors (drills, forge, graveyard, shrine) on floor cards |

- **Keys:** at the user's request the tower key is now **T** (U still works as an alias) and the daily missions moved from T to
  **J** (journal). Help text, the floor hint line, the floor HUD key strip, hub tooltips and the smokes were updated.
- **XP pop:** with the hub open, the floating "+N XP" rises from the hub's Stats card (it used to land on the Walk button).
  All 21 `PORTALS` are reachable from the hub (13 courtyard places + 8 Codex cards); `extras-smoke` and `hub-smoke` open each one.
- **Tests updated:** tower-, extras-, campaign-, progress-, desktop-, e2e, features- and touch-smoke use the hub/HUD instead of the
  removed buttons. Still failing for old reasons only: the 404 on optional `guides.json` (desktop-, touch-, features-, e2e, pile-, exam-smoke
  page-error checks) and the start/heatmap/rooms/theme smokes listed in the brief. `pile-smoke` still clicks `#btn-pile` and the study tab row.
- **For Phase 4:** the hub is tarot-styled, but the overlay card, ledger suits' contents, study pages, battle/card panels, settings
  big buttons and stats page still use the old style; `.cp-hero*` CSS is dead now. On phones the hub works but is a plain
  scroll (no dedicated layout), and formulas in a room take three taps (Hub → Codex → Formulas): add a contextual formulas
  button to the exercise panel. Pixel fonts are still the vendored ones from Phase 2.

### Phase 4: the tarot art direction everywhere (2026-12-08)
- **Where:** the Phase 4 layer at the end of `game/style.css` (after the Phase 3 hub block). It re-themes through the CSS variables, so
  every older panel follows: dark = the felt table (`--panel` #16291f, cream ink #efe5c8, gold `--gold-ink`, rules `--rule`), light =
  parchment (cream #f8f1df, ink #1b1b1b, dark gold, ink-blue links). Tokens: `--gold --cream --crimson --felt --felt2 --inkk --rule --tint
  --f-title (Cinzel) --f-body (Libre Caslon Text)`. Screenshots: `node game/test/style-shots.mjs [prefix]` writes `docs/shots/style/`.
- **Fonts:** Libre Caslon Text bold and italic are now vendored too (`game/fonts/libre-caslon-text-{bold,italic}.woff2`, OFL, Google Fonts),
  so bold body text is no longer faux-bold. Base text 17 px (Caslon); headings Cinzel.
- **Shapes and colour, by script over the pre-tower CSS:** every `border-radius` (not `%`, not the touch stick/buttons) set to 0 (144 rules),
  every linear/radial gradient flattened to its first colour (30; the portal ring disc and the felt dot texture kept), and font sizes under
  17 px raised one step (151 rules: 12 → 15, 13 → 15.5, 14 → 16.5, …). No `backdrop-filter` anywhere.
- **Components:** the overlay is a big card (7 px double gold rule, hard shadow, sticky Cinzel title band); buttons are gold plates with a
  hard ink shadow; chips are square tags; answer options are cards with a gold edge bar (right = green bar, wrong = crimson bar); rows,
  settings buttons, run/course boxes and bounty cards are "minor cards" (one rule plus an outline at 3 px, as in the mockup); the exercise
  panel and the formula drawer have a double gold edge; the battle bar is a cream tarot card in both themes (crimson HP, ink-blue focus);
  the room HUD is a felt plaque, the interact prompt a cream label, the crosshair a small diamond; toasts and the tutorial are cream cards;
  the exam hall timer is a Cinzel brass figure; settings buttons each carry a symbol (`SYM` in `settingsHtml`).
- **Tower:** boss floors show a horned skull (`horns`, new in `icons.js`) instead of the crown, a won boss shows a medal; the crown stays on
  the top floor only. Opened doors in the crypt show a lit doorway (`innerTex` in `rooms/crypt.js`: a warm room, the sort's colour on the
  lintel, a cream card with the sort's symbol on a stand) and a pool of light spills onto the corridor floor as the door swings open. The
  attack-sort suits on the floor card are full size again. With the card panel open, the floor HUD (hearts, assist, Tower/Leave) moves
  left of the panel; the foe's name and subtitle wrap instead of being cut. Doors now sit in facing pairs between the arches (not
  against an arch pillar), so each plaque hangs flush on the wall 2 cm off the surface, centred over its door lintel; long names shrink the
  sort label (40 → 22 px) and wrap the title over 2–3 lines instead of being cut. Torches sit on the arch pillar faces.
- **Formulas in one tap:** a Σ Formulas button in the room HUD (`#btn-fx`, also on touch), next to Hub; B still works.
- **Phone hub (390 × 844):** a header row, the Next card as a full-width plaque, the six cards as a 2 × 3 grid with alternating tilt, the
  courtyard as a 3-column plinth grid (the last odd plinth centred), the Codex as a 2-column grid.
- **XP pop:** `floatXp` (feedback.js) now tries spots next to the readout of the current screen (right of the hub title, under the tower
  level, under the room HUD bar) and checks the pop's whole drift path against every visible button and readout, falling back to a scan
  of the upper screen. The pop is a cream tag. The HUD bar moves left of the exercise panel on desktop, so `#xp` never sits under the
  panel's buttons. Desktop hub: a reserved XP slot under the title (left of the Walk/settings buttons). `node game/test/xp-overlap-smoke.mjs` checks room, room + panel, hub (1440, 1024, 820, 390 wide), tower overview,
  tower floor and the phone room HUD, and writes `docs/shots/style/xp-*.png`.
- **Dead CSS removed** (grep-checked against `src/`, `index.html`, `print.html`, content): `.cp-hero*`, `.cp-badge`, `.cp-rank`, `.cp-xpbar`,
  `.cp-up`, the old dungeon armour (`.cp-arm*`, `.cp-boss*`, `.cp-dungeon`), `.cp-box`, `.cp-fbar/.cp-fhead/.cp-finish`, `.cp-head4`,
  `.cp-tabs`, `.cp-towers/.cp-towercard/.cp-tgrid/.cp-tgo/.cp-tlead/.cp-tstat`, `.cp-triage`, `.cp-week`, `.cp-behind`, the old portal cards
  (`.pt-card/.pt-grid/.pt-badge/.pt-txt`), `.menu-only/.menu-set(s)`, `.ex-tab`, `.scout`, rules for the removed top-bar buttons
  (`#btn-run/#btn-campaign/#btn-tower/...`); also the unused hero code in `campaignui.js` and `heroData` in `main.js`. Kept: classes built
  at runtime (`c-${cid}`, `p-${k}`, `l${n}`), `img.fig` (content), `has-ch7` (reading pack).
- **Tests:** hub, tower, extras, campaign, progress, xp-overlap pass; theme and pile pass except the known resource-404 "no page errors" check.
  `theme-smoke` expects the parchment background and opens settings via `#btn-gear` (`#btn-menu` went in Phase 3); `pile-smoke` expects
  "In my pile" and now uses the courtyard (Well, Graveyard, Infirmary, Shrine) instead of `#btn-pile` and the study tab row.
- **Screenshots** (`docs/shots/style/`, 2x): `1-card-fight`, `1a-corridor`, `1d-plaque-close`, `1e-plaque-close-left`, `1b-floor-open-door`,
  `1c-tower-boss-icons`, `2-battle`, `3-ledger-progress`, `3b-ledger-run`, `4-formulas`, `5-forge`, `6-exam-hall`, `7-settings`,
  `8-room-hud-question`, `9-hub-phone`, `9b-hub-phone-yard`, `10-light-battle`, `11-light-ledger`, plus the XP proofs `xp-1` … `xp-7`.
- **Open:** the hub name / "Nobel Candidate" card / courtyard stay for the next phase as agreed; 3D room canvases (room signs, posters)
  keep their own neon palettes; the known `guides.json` / `private/ch7` 404s still fail the "no page errors" checks.

## Phase 5 progress log (2026-12-08): the Camp, the Logbook, practice modes as quest steps, the playable tutorial

- **Hub → Camp** in every visible text (header, top-bar button, page back buttons, key hints, help, room menu, tower ✕ tooltip). Code
  identifiers (`hub`, `#hub`, `data-hb`) stay.
- **Logbook** replaces "Nobel Candidate": level plate and open book, streak / study time today / hearts / relics, the rank as a small
  italic line (`logbookCard` in `hub.js`). Click opens the ledger's Stats suit.
- **Practice modes are quest steps** (`src/quests.js`, pure): 17 modes, pools per topic from real content (`buildPools`, via the topics
  API), `floorChain` turns a floor into doors + mode stops (signboard → drill dummy → swarm → units trap → … → shrine → forge/runes →
  altar → oracle → duels), a stop is skipped when its mode has nothing for the topic. Stops are doors in the crypt (`tw-stop`), count in
  the HUD ("N of M stops cleared"), the floor %, the clear, and pay XP. The tower floor card shows the chain (`questChain`).
  Old → new: courtyard place → quest stop (drills → drill dummy, units → units trap, feynman → shrine, calib → oracle, forge → anvil,
  derivs → altar, mistakes → graveyard, pile → well, mix → cauldron, fermi/sheets/labs → their card sorts, exam → crown).
- **Bounties:** 9 templates, each 2–3 modes across topics (`buildBounties`), three a day on the Camp's bounty board.
- **Today's run interleaves** a quest stop after every second card (max 3), played in place; the mock exam is a mode stop.
- **Echoes and ambushes** draw first from the floor topic's units, blitz, limit drills and runes.
- **Free practice** is a small row under the board; each place names the floor quest or bounty that uses it.
- **Playable tutorial** (`src/tutorial.js`, 16 steps) in a store sandbox (nothing saved, progress restored on end/skip): Camp → tower →
  floor → door/E → card → a wrong answer costs a heart → signboard/free hint → weakness rune → a units-trap stop → bounty board → boss
  timer → assist levels → Codex/B → Logbook → T/J/H. Gold highlight on the real element, "Show me" does a step, auto-advance when done.
  Settings checkbox "Play the tutorial"; also on first launch; `?tour=1`.
- **Minor:** room signs and hall labels in the tarot palette (`TAROT` in `mathtex.js`); the Camp scrolls instead of squeezing cards on
  short screens; toasts sit at the bottom while a page is open; a rune-pick timer no longer closes a modal that replaced it.
- **Tests:** `quest-mix-check` (1199 checks), `tutorial-smoke` (new), hub/tower/extras/campaign-smoke updated; progress and xp-overlap pass.
- **Screenshots** (`docs/shots/camp/`, 2x): `1-camp`, `2-logbook-opened`, `3a-floor-quest-chain`, `3b-floor-quest-in-the-crypt`,
  `3c-mode-stop-drills`, `4-bounty`, `5a`–`5e` tutorial steps, `6-settings-tutorial-checkbox`.
