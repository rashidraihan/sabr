# Sabr: project handoff

## What it is
Sabr: a daily habit + task tracker for one person (Raihan). Local-first (no accounts).
Opening screen: "Sabr." and "Progress takes patience." with a cockpit or ghost image.
Android APK, built on GitHub Actions. Repo: github.com/rashidraihan/sabr (public).

## Stack
TanStack Start + React 19, Tailwind 4, shadcn/ui, Vite + Nitro, Vitest (139 tests).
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
- Daily habits only. No weekly/monthly/yearly habits. Tasks are one-off until repeat ships in Batch 3.
- Habit strength: done day +10% of the gap to 100, missed day -5% of current. One rest day a week.
- Today is swipe-only (right done, left delete, hold to reorder); no checkboxes, no swipe hint.
- Tasks: one chip beside the tag sets date, optional time, and up to 3 earlier reminders
  (suggestions 1 day / 3 days / 1 week / 2 weeks / 3 weeks). Date only = no alert.
  The red "Missed" box on Today is date-based and stays.
- Orbit strip (Today page only): Day green, Week lime, Month blue, Year purple.
- Time format: 12-hour or 24-hour only (starts on the phone's style). No Appearance section.
- Header: swoosh mark (public/icons/logo-mark.png) on the page-colour tile, white in light mode, text "Sabr."
- Backups: "Save to phone" (Documents/Sabr) and "Cloud" (share sheet); Restore opens the picker.
  Old backups marked sabr / sabrmark / daymark must keep restoring.
- Name stays Sabr for now (Dawam was the favourite alternative); app icon unchanged.

## Done and in the app
Rest day, gentler scoring, 7/14/21/90 goals, sticky hourly reminders with Done/Check in and Later,
swipe + reorder, picture celebration (`src/assets/celebrate/`, full screen), first-open tour,
angled nav bar, New Year recap (1-7 Jan), messages from `announcements.json` (see
ANNOUNCEMENTS.md; dates must be YYYY-MM-DD), streak warnings at 20:00 and 23:00, Back on task page.

## Batch 3 = v1.1 (build in this order)
Demo Raihan approved: https://claude.ai/artifact/AA2upoLqq4Y4EUJaA5tp21
1. Repeating tasks. Rename "Set date" to "Schedule". Only two chips, Daily and Weekly; none picked
   means once; tapping the picked chip turns it off. Weekly shows S M T W T F S (first letters),
   one or more days, ordered by the "Week starts on" setting. No voice note for these.
2. Automatic weekly backup.
3. Birthday, "Your story" card in Profile: "Today is day N" with rolling digits, age in years and
   days, and ONE "Find a day" box: shows the next thousand-day milestone until a number is typed,
   then OK gives the exact date and "in X days" / "X days ago". Birthday and milestones get a
   full-screen celebration plus notification, and show on Today only on that day. Say "days lived".
   Birth date stays on the phone and in backups.
When it ships, change "1.0." to "1.1." in `.github/workflows/build-apk.yml` and check that the
in-app updater treats 1.1.x as newer than 1.0.x. v2.0 is reserved for widgets or device sync.

## Later
Background check of announcements.json with a phone notification, long-press "Add task",
"V1" milestone (postponed), widgets (last). Evening reminder is covered by streak warnings.
Known: one test in `src/test/when-pick.test.tsx` fails at some times of day (clock-dependent);
`TZ=Etc/GMT-2 bun run test` may help. The scrollbar fix on the opening screen needs a phone check.
Pull before zipping so `announcements.json` (edited on GitHub) is never overwritten.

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
