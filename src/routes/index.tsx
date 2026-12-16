import { createFileRoute, redirect } from "@tanstack/react-router";

// The app opens straight into Today — no landing page in front of it.
// The opening screen (Splash) plays once the app layout mounts.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sabrmark — Daily habits, streaks & focus time" },
      {
        name: "description",
        content:
          "A quiet daily habit and task tracker: streaks, a year heat map, focus timers and AI voice notes. Installs on your phone.",
      },
      { property: "og:title", content: "Sabrmark — Daily habits, streaks & focus time" },
      {
        property: "og:description",
        content:
          "A quiet daily habit and task tracker: streaks, a year heat map, focus timers and AI voice notes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: () => {
    throw redirect({ to: "/today", replace: true });
  },
});
