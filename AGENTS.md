<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- App data lives on the device: JSON in localStorage via `src/lib/store.ts`, voice memo audio in IndexedDB via `src/lib/audio-store.ts`. Why: the app works without accounts.
- Components read/write data only through the React Query hooks in `src/lib/data.ts` (all keys under `["db"]`). Why: one invalidation keeps every view in sync.
- Signed-in app pages live under the pathless `src/routes/_main/` layout with `ssr: false`. Why: device storage is not readable during server rendering.
- The only server code is the public `transcribeMemo` server function; it stores nothing and caps input size. Why: AI keys must stay on the server.
- Backups are a single JSON file (data + base64 audio) shared via the share sheet or downloaded; restore merges via `mergeDB`. Why: works with any drive without per-provider sign-in.
- The Lovable Cloud tables and voice-notes bucket from the first version are unused. Why: kept only because schema drops are blocked.
- Habit check-ins go through `useCheckIn`, which opens the single `HabitProof` dialog (via `src/lib/proof.ts`) before saving. Why: one place enforces the spoken proof.
- Recordings use `src/lib/audio-budget.ts` (low bitrate + total cap that drops oldest audio, keeping text). Why: keeps app storage small.
- Opening artwork uses CDN-hosted 480px/940px WebP variants via srcSet, fitting the portrait original on wider screens over a soft backdrop of the same selected image. Why: preserve composition and clarity without downloading other opening artwork or inventing detail by upscaling.
- Theme controls subscribe to one browser theme source and change the root theme synchronously, with temporary colour-only CSS transitions. Why: the first click and all controls stay in sync without delaying the switch or animating normal page updates.
- All tab routes are preloaded on app start (`router.preloadRoute` in `_main/route.tsx`, `defaultPreload: "intent"`). Why: avoids the first-tap pause while a page chunk loads.
- The streak heat map uses fixed 12px squares with sideways scroll, opening at the newest week. Why: squeezed-to-fit cells looked flat on phones.
- In the Android app shell, reminders are scheduled with the global `window.Capacitor.Plugins.LocalNotifications` (`src/lib/native-notify.ts`), resynced from data on open and every change; no Capacitor npm import. Why: notifications must fire with the app closed, and the web build stays package-free.
