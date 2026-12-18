# Sabr

A minimalist daily habit and task tracker, installable as a mobile-friendly PWA. All data stays on your device — no account needed.

## Features

- Today dashboard: quick add, checkboxes, categories, daily progress bar, streak bar
- Task details: stopwatch and countdown that log time to the task, reminders and notifications
- Voice notes with AI transcription
- Streak heat map, hours chart (day / week / month / year), overall stats
- Habits with goals, ranks and strength
- Calendar view, dark / light mode
- Backup and restore as a single JSON file: save to the phone or send to Google Drive, Dropbox and other cloud apps
- Android app shell through Capacitor (see below)

## Tech

TanStack Start, React 19, Tailwind CSS 4, shadcn/ui, Vite, Nitro.

## Development

Requires [Bun](https://bun.sh) (or Node 22+ with npm).

```sh
bun install
cp .env.example .env   # only needed for voice transcription
bun run dev
```

Other scripts: `bun run build`, `bun run test`, `bun run lint`.

## Environment

| Variable         | Where  | Purpose                                                      |
| ---------------- | ------ | ------------------------------------------------------------ |
| `OPENAI_API_KEY` | server | Voice-note transcription (`transcribeMemo`). Never expose it to the browser. |
| `TRANSCRIBE_MODEL` | server | Optional. Defaults to `gpt-4o-mini-transcribe`.            |

## Deploying

`bun run build` (without `STATIC=1`) uses Nitro, which detects Vercel, Netlify and Cloudflare automatically and otherwise builds a Node server in `.output/` (`node .output/server/index.mjs`). Force a target with `NITRO_PRESET=<preset>`. Set `OPENAI_API_KEY` in the host's environment variables.

## Android app

No hosting needed: the `Build APK` GitHub Action builds the web app (`STATIC=1`, client-only) and bundles it inside a Capacitor Android shell. Run it from the repo's Actions tab (Build APK, then Run workflow); the APK appears under Releases. Everything works offline except voice-note transcription, which needs the server build and `OPENAI_API_KEY`.

## Opening artwork

The opening screen images live in `public/opening/` (480px and 940px WebP for each of four images: samurai, desert warrior, cockpit, ghost).
