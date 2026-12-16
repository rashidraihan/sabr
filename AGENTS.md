# Agent notes

## Project rules

- App data lives on the device: JSON in localStorage via `src/lib/store.ts`, voice memo audio in IndexedDB via `src/lib/audio-store.ts`. Why: the app works without accounts.
- Components read/write data only through the React Query hooks in `src/lib/data.ts` (all keys under `["db"]`). Why: one invalidation keeps every view in sync.
- Signed-in app pages live under the pathless `src/routes/_main/` layout with `ssr: false`. Why: device storage is not readable during server rendering.
- The only server code is the public `transcribeMemo` server function (OpenAI transcription, key in `OPENAI_API_KEY`); it stores nothing and caps input size. Why: AI keys must stay on the server.
- Backups are a single JSON file (data + base64 audio) shared via the share sheet or downloaded; restore merges via `mergeDB`. Why: works with any drive without per-provider sign-in.
- Habit check-ins go through `useCheckIn`, which opens the single `HabitProof` dialog (via `src/lib/proof.ts`) before saving. Why: one place enforces the spoken proof.
- Recordings use `src/lib/audio-budget.ts` (low bitrate + total cap that drops oldest audio, keeping text). Why: keeps app storage small.
- Opening artwork uses static 480px/940px WebP variants in `public/opening/` via srcSet, fitting the portrait original on wider screens over a soft backdrop of the same selected image. Why: preserve composition and clarity without downloading other opening artwork or inventing detail by upscaling.
- Theme controls subscribe to one browser theme source and change the root theme synchronously, with temporary colour-only CSS transitions. Why: the first click and all controls stay in sync without delaying the switch or animating normal page updates.
- All tab routes are preloaded on app start (`router.preloadRoute` in `_main/route.tsx`, `defaultPreload: "intent"`). Why: avoids the first-tap pause while a page chunk loads.
- The streak heat map uses fixed 12px squares with sideways scroll, opening at the newest week. Why: squeezed-to-fit cells looked flat on phones.
- In the Android app shell, reminders are scheduled with the global `window.Capacitor.Plugins.LocalNotifications` (`src/lib/native-notify.ts`), resynced from data on open and every change; no Capacitor npm import. Why: notifications must fire with the app closed, and the web build stays package-free.
