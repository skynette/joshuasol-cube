// Fails unless every Blender-made asset exists and sits within its size budget.
import { statSync, readFileSync } from "node:fs";

const KB = 1024;
const RANGE = ["c2", "c4", "c5", "mirror", "pyraminx", "skewb", "megaminx"];
const IDS = ["c2", "c3", "c4", "c5", "pyraminx", "skewb", "megaminx", "mirror"];
const FIN = ["classic", "stickerless", "black", "white"];

const budgets = {};
const want = (path, max) => (budgets[path] = max);
want("public/models/cubie.glb", 120 * KB);
want("public/models/hero.glb", 300 * KB);
for (const id of RANGE) want(`public/models/${id}.glb`, (id === "c5" ? 480 : 400) * KB); // 98 bevelled pieces; lazy-loaded
want("public/env/studio.hdr", 450 * KB);
want("public/textures/logo_dark.png", 40 * KB);
want("public/textures/logo_light.png", 40 * KB);
want("public/scene/cameras.json", 4 * KB);
want("public/stills/poster-hero.webp", 160 * KB);
want("public/stills/poster-hero-portrait.webp", 160 * KB);
want("public/stills/still-pieces.webp", 160 * KB);
want("public/stills/still-solve.webp", 160 * KB);
for (const f of FIN) want(`public/stills/finish-${f}.webp`, 120 * KB);
for (const id of IDS) want(`public/stills/thumb-${id}.webp`, 80 * KB);
want("public/stills/desk-empty.webp", 300 * KB);
want("public/stills/desk-full.webp", 300 * KB);
want("public/og.png", 600 * KB);

const problems = [];
const size = (p) => { try { return statSync(p).size; } catch { return -1; } };
for (const [p, max] of Object.entries(budgets)) {
  const s = size(p);
  if (s < 0) problems.push(`missing  ${p}`);
  else if (s > max) problems.push(`too big  ${p}  ${(s / KB).toFixed(0)} KB > ${(max / KB).toFixed(0)} KB`);
}
const first = ["public/models/cubie.glb", "public/models/hero.glb", "public/env/studio.hdr", "public/stills/poster-hero.webp"].reduce((a, p) => a + Math.max(0, size(p)), 0);
if (first > 900 * KB) problems.push(`first-load assets ${(first / KB).toFixed(0)} KB > 900 KB`);
try {
  const cams = JSON.parse(readFileSync("public/scene/cameras.json", "utf8"));
  for (const k of ["hero", "heroPortrait"]) if (typeof cams[k]?.fov !== "number") problems.push(`cameras.json: ${k}.fov missing`);
  if (typeof cams.deskSpot?.x !== "number") problems.push("cameras.json: deskSpot missing");
} catch { problems.push("cameras.json unreadable"); }

if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`assets ok · first-load ${(first / KB).toFixed(0)} KB`);
