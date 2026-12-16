// One-time helper: downloads the opening-screen artwork from the old live site
// into public/opening/. Run it BEFORE the old site goes offline:
//   node scripts/download-opening-art.mjs <old-site-url>
// After that the images are plain static files and this script can be deleted.
import { mkdir, writeFile } from "node:fs/promises";

const base = (process.argv[2] ?? "").replace(/\/+$/, "");
if (!base) {
  console.error("Usage: node scripts/download-opening-art.mjs <old-site-url>");
  process.exit(1);
}

const FILES = [
  [
    "cockpit-480.webp",
    "/__l5e/assets-v1/27ad3b4a-7905-4ca8-9ec8-d76d46927a22/cockpit-480.webp"
  ],
  [
    "cockpit-940.webp",
    "/__l5e/assets-v1/b6923999-7627-456e-8eec-e5356533765e/cockpit-940.webp"
  ],
  [
    "desert-warrior-480.webp",
    "/__l5e/assets-v1/de9f5047-17c7-4d68-b191-0eff6ab2176f/desert-warrior-480.webp"
  ],
  [
    "desert-warrior-940.webp",
    "/__l5e/assets-v1/159e1e9d-4ac7-45ee-b99d-d3923927da68/desert-warrior-940.webp"
  ],
  [
    "ghost-480.webp",
    "/__l5e/assets-v1/9bf96ec1-1b07-41a2-a3dd-0784d3493668/ghost-480.webp"
  ],
  [
    "ghost-940.webp",
    "/__l5e/assets-v1/632982e9-2dd9-4fcc-9f0c-80d387c509ef/ghost-940.webp"
  ],
  [
    "green-rider-480.webp",
    "/__l5e/assets-v1/d35e0fca-7366-4770-9638-0285aabbae84/green-rider-480.webp"
  ],
  [
    "green-rider-940.webp",
    "/__l5e/assets-v1/b25a0e1d-f02a-4ca7-9bbc-d4b75ae1973f/green-rider-940.webp"
  ],
  [
    "samurai-blossom-480.webp",
    "/__l5e/assets-v1/9669b29a-ece7-4a37-a217-6547df16dbf9/samurai-blossom-480.webp"
  ],
  [
    "samurai-blossom-940.webp",
    "/__l5e/assets-v1/49e9a8a0-1804-48b7-a883-3cc51203fb84/samurai-blossom-940.webp"
  ],
  [
    "storm-longship-480.webp",
    "/__l5e/assets-v1/c0d499a2-6475-4de8-82ca-51f4fd8399d6/storm-longship-480.webp"
  ],
  [
    "storm-longship-940.webp",
    "/__l5e/assets-v1/d7ab5ef5-ae71-4192-8136-bfdeac4163a5/storm-longship-940.webp"
  ]
];

await mkdir("public/opening", { recursive: true });
let failed = 0;
for (const [name, path] of FILES) {
  const res = await fetch(base + path);
  if (!res.ok) {
    console.error("FAILED", name, res.status);
    failed++;
    continue;
  }
  await writeFile("public/opening/" + name, Buffer.from(await res.arrayBuffer()));
  console.log("ok", name);
}
process.exit(failed ? 1 : 0);
