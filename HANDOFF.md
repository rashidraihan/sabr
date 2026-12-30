# Sabr: project handoff

## What it is
Sabr: a daily habit + task tracker for one person (Raihan). Local-first (no accounts).
Opening screen: "Sabr." and "Progress takes patience." with a cockpit or ghost image.
Android APK, built on GitHub Actions. Repo: github.com/rashidraihan/sabr (public).

## Stack
TanStack Start + React 19, Tailwind 4, shadcn/ui, Vite + Nitro, Vitest (130 tests).
Data: JSON in localStorage (`src/lib/store.ts`), audio in IndexedDB. Read/write only through
the hooks in `src/lib/data.ts`. Only server code: `transcribeMemo` (needs `OPENAI_API_KEY`).
Android: Capacitor shell built in `.github/workflows/build-apk.yml` (`STATIC=1` build bundled
into the APK, no hosting). Native code lives in `android-plugin/` (Java plugins + icon `res/`).
App id `com.rashidraihan.sabr`. Versions are `1.0.<GitHub run number>`.
Signed with a permanent key (repo secret `SIGNING_KEYSTORE_B64`); the build checks the
fingerprint. The app updates itself from GitHub releases (Profile > Updates, or on open).

## Where things are
- Pages: `src/routes/_main/` (today, habits, calendar, streaks, stats = Profile, tasks.$taskId, route = layout/nav/header)
- UI: `src/components/app/` (WhenPick = date+time+earlier reminders chip; ScrollRuler/MinuteRuler;
  TimeLeft = Orbit strip; ReminderCard = habits only; TaskRow; Splash; Logo; BackupCard; Update*)
- Logic: `src/lib/` (reminders.ts, when.ts, habits.ts, stats.ts, time-left.ts, time-format.ts,
  backup.ts, native-notify.ts, native-files.ts, updates.ts, app-ready.ts, section-theme.ts)
- Pop-up message styling: bottom of `src/styles.css`. Page colours: `[data-section]` blocks there.
- More rules: `AGENTS.md` (one line about theme transitions there is out of date; the theme
  switch now freezes element transitions and cross-fades the whole screen).

## Decisions already made (don't re-ask)
- Daily habits only. No weekly/monthly/yearly habits. Tasks are one-off (no auto-repeat).
- Habit strength (Batch 2, not built yet): done day +10% of the gap to 100, missed day -5% of current.
  Add an optional "rest day" (once a week, no penalty) and a "how it works" note.
- Tasks: one chip beside the tag sets date, optional time, and up to 3 earlier reminders
  (suggestions 1 day / 3 days / 1 week / 2 weeks / 3 weeks). Date only = no alert.
  The red "Missed" box on Today is date-based and stays.
- Orbit strip (Today page only): Day green, Week lime, Month blue, Year purple.
- Time format: 12-hour or 24-hour only (starts on the phone's style). No Appearance section.
- Header: swoosh mark (public/icons/logo-mark.png) on the page-colour tile, white in light mode, text "Sabr."
- Backups: "Save to phone" (Documents/Sabr) and "Cloud" (share sheet); Restore opens the picker.
  Old backups marked sabr / sabrmark / daymark must keep restoring.
- Name stays Sabr for now (Dawam was the favourite alternative); app icon unchanged.

## Still to do (in this order)
- Built since Batch 2: swipe actions, drag reorder, picture celebration, first-open tour. New Year recap, announcements.json messages, evening streak alerts, angled nav bar.
1. Batch 2 is built (rest day, gentler scoring, 7/14/21/90 goals, hourly sticky habit reminder
   08:00-22:00 via `android-plugin/Sticky*.java`). The "V1" milestone was postponed by Raihan.
   Confirm on the phone before moving on.
2. Nav bar: sliding highlight (exists in mockup) plus per-icon animations. Today (check draws) and
   Habits (swords clash) are fixed; suggested C for Calendar and Profile, D for Streaks. Not built.
3. Built, confirm on the phone: notification progress/due text with Done/Check in and Later buttons,
   sticky for tasks too (max 3 in total).
4. Automatic weekly backup, evening reminder, long-press "Add task".
5. Widgets (read-only first). Last.

## How Raihan likes to work
- Concise answers, one clear recommendation, plain words.
- For anything visual or new, show a mockup/examples first and wait for "go" before building.
- Deliver a zip of the whole project. He applies it: delete everything except `.git` and `.env`,
  extract, `git add -A`, commit, push, run "Build APK" on GitHub, then update inside the app.
- Always run: `npx tsc --noEmit`, `bun run test`, `bun run build`, and `STATIC=1 bun run build`.
- He tests on a Redmi Note 11 (Android, Xiaomi). Send screenshots when something looks wrong.

## Keep token use low (this chat got too long)
- One topic per chat; start a new chat per batch.
- Put several requests in one message. Crop screenshots to the part that matters.
- Ask for mockups only when a design choice is open. Ask for "just the zip and 5 lines".
