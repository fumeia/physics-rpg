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
(to be filled in during Phase 2)

## Progress log
(each phase appends what was done, and what was moved where)
