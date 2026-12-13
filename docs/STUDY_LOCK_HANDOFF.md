# Handoff: "study-lock" Android app (written 2026-12-13)

## Who and why
The lock has **two equal purposes**: getting the user's life and **sleep rhythm** under control, and protecting study time. Their screen time
is too high and they know it. They want a **direct blocker**, not a time-tracking app. Do not show usage stats, guilt messages or
"you spent X hours" screens. Keep the tone neutral and kind.

The user also studies for three physics exams in mid-January 2027: quantum mechanics, solid state physics and astrophysics. The
physics-rpg repo (`fumeia/physics-rpg`) is their study game.

What follows from the sleep purpose:
- The **night lock is the core feature**, and it must keep working after the exams. Don't tie it to the exam period or the game.
- The run pass must not undermine sleep. Late-night studying just to unlock the phone would defeat the purpose. Options to propose:
  - passes earned by runs finished before the lock starts;
  - no pass usable in the last hour or so before the morning unlock;
  - a cap of one pass per night.

  Ask the user which they prefer.
- A consistent wake-up time (07:00 unlock every day) matters as much as the bedtime. Lock times are per weekday, but avoid big swings.
- Optional and gentle: a "wind-down" notice about 30 minutes before the lock starts, with no nagging.

Exams come first (see `physics-rpg/CLAUDE.md`). Keep this project lean and build only what is listed here. If feature work starts eating
study time, say so gently. No "takes N minutes" estimates in the UI.

## What to build (Android only, sideloaded, Kotlin)
The project lives in a new repo, e.g. `study-lock`. The user creates it; the agent cannot create repositories.

1. **Scheduled night lock.** Most apps are blocked from a per-weekday start time until 07:00.
   - Defaults: 23:00 on Saturday and Sunday, 22:00 on Tuesday to Friday.
   - Monday: the user wrote "12 pm". This probably means midnight (00:00), so **confirm with the user**.
   - All times can be edited in the app.
2. **Lock on command (study slot).** A "Lock now for N minutes/hours" button for when the user has decided to study.
   It cannot simply be cancelled, only through the emergency override below.
3. **Unlock pass.** A **fully finished run** in physics-rpg grants **one 30-minute pass** while the lock is active.
   - Only fully finished runs count. A run "ticked off early" with the *Tick today's run* button does **not** count.
   - Each finished run gives one pass. A pass is used once and is not refunded.
   - The previous chat suggested a design choice to raise with the user: passes could be earned by runs done during the day, so they don't
     study late at night just to unlock.
4. **Always allowed.**
   - Phone/dialer, emergency calls, SMS, clock/alarm and the study-lock app itself.
   - Configurable extras: an authenticator/2FA app, banking, maps/transit, and the physics-rpg app or its browser if they want to study during a lock.
   - **Notifications stay on.** Emergency WhatsApp messages reach the user, and they can **reply inline from the notification**
     (Android RemoteInput) while WhatsApp itself stays blocked.
5. **Quick note on the lock screen.** The blocking screen has a small text field. It saves "for later" notes locally and shows the list
   after unlock, so the user can park a thought without opening an app.
6. **Emergency override, with friction.** For example: type a fixed long sentence, wait 5 minutes, then get 10 minutes, logged.
   Without one, the first time the lock blocks something important the user would uninstall it.

## Suggested technical approach
- An **AccessibilityService** watches foreground app changes (`TYPE_WINDOW_STATE_CHANGED`). When a blocked package appears, it
  shows a full-screen block activity, or sends the user home with `performGlobalAction(GLOBAL_ACTION_HOME)`.
  - Optional toggle: "guard Settings during the lock", so the service can't be switched off on a whim. Keep emergency access working.
- Schedules and passes are kept with Room or DataStore. WorkManager or AlarmManager handle the lock start and end.
- An existing FOSS app to study or fork: **TimeLimit** (open source, on F-Droid). It already has per-weekday schedules,
  allowlists and locked unlock rules. Check its licence before copying code.
- Signing: updates must be signed with the same key. Use a keystore that is **not** committed, for example as a GitHub Actions secret.
  Ask the user before committing anything secret-like.
- Build: the previous cloud container had Java 21, Gradle 8.14 and network access to dl.google.com, maven.google.com and
  services.gradle.org. The Android SDK has to be fetched with `cmdline-tools`. A GitHub Actions workflow that builds the APK is also an option.

## Link to physics-rpg (started, NOT tested, NOT on main)
On branch `claude/affectionate-babbage-d862tl` of physics-rpg, two small changes are committed but not yet tested:
- `game/src/campaignui.js` `onProgress()`: when a run is summarized and **not** ticked, it appends `{date, n, at}` to the store
  value `fullRuns` (the last 60 are kept). `date` is the run's local date (`YYYY-MM-DD`); `at` is the finish time in epoch ms.
- `game/serve.py`: a new `GET /api/run-status/<profile>` returns `{fullRuns: [...last 30], now}`. It needs the same
  `X-Token` header as the rest of `/api/*` (env `PHYSICS_RPG_TOKEN`).

To do on that side:
- Test both changes (a Playwright smoke in `game/test/`; see `run-nottoday-smoke.mjs` for the pattern).
- Check that `fullRuns` survives the save merge (`game/src/merge.js`).
- Merge to main using the repo's flow:
  `git fetch origin main && git merge --no-edit origin/main && git push origin HEAD:main`, and also push the claude branch.

The phone app polls this endpoint. It counts runs with `date == today` (phone local date) that are not yet used as passes, keyed by `at`.

Server access from the phone:
- The game runs on the user's server behind Caddy, which may have **basic auth** in front (see `physics-rpg/docs/DEPLOY.md`).
- The app needs four settings: the server URL, the basic-auth username and password (if used), the `X-Token`, and the profile name.
  Profiles live in `game/profiles/<name>.json`; the default profile is `default`.
- Store these in EncryptedSharedPreferences.

## User preferences that apply to every chat
- Don't ask too much. Work iteratively and commit each piece.
- In physics-rpg, never write into `materials/`.
- Run quick, targeted checks, not full test suites.
- No "vibe-coded" UI: no purple or other gradients, no rounded pill buttons, no Tailwind look. physics-rpg uses a tarot style:
  felt green #1f3a2e, cream #f3e9d2, gold #c9a227, crimson #9b2335, with the fonts Cinzel and Libre Caslon. It would be nice if the lock screen matched.
- Commit messages end with `Co-Authored-By` and `Claude-Session` lines, as the session's attribution reminder says. No model names in commits.
- Treat the user's email address as private.
