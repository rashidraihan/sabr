import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";

// Nitro picks the deploy target on its own (Vercel, Netlify and Cloudflare are
// auto-detected in their CI). Elsewhere it builds a Node server. To force one:
//   NITRO_PRESET=node-server bun run build
// STATIC=1 builds a client-only bundle (no server) into dist/client. The Android
// app bundles that build, so it needs no hosting. Voice transcription needs the
// server build, so it is unavailable in the static one.
const isStatic = process.env["STATIC"] === "1";

export default defineConfig(({ command }) => ({
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Use src/server.ts (our SSR error wrapper) as the server entry.
      server: { entry: "server" },
      ...(isStatic ? { spa: { enabled: true } } : {}),
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    ...(command === "build" && !isStatic ? [nitro()] : []),
    viteReact(),
  ],
  // The Build APK workflow sets BUILD_NUMBER; the app compares it with the newest release.
  define: { __BUILD_NUMBER__: JSON.stringify(process.env["BUILD_NUMBER"] ?? "") },
  resolve: {
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
}));
