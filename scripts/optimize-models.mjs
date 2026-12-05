// Compresses the raw Blender GLBs in blender/tmp into public/models (meshopt geometry, webp textures).
import { execFileSync } from "node:child_process";
import { readdirSync, mkdirSync, statSync } from "node:fs";

const SRC = "blender/tmp", OUT = "public/models";
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(SRC).filter((f) => f.endsWith(".glb"))) {
  const args = ["gltf-transform", "optimize", `${SRC}/${f}`, `${OUT}/${f}`,
    "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", "1024",
    "--simplify", process.env.SIMPLIFY === "0" ? "false" : "true", "--simplify-error", "0.0004",
    "--join", "false", "--flatten", "false", "--instance", "false", "--palette", "false"];
  execFileSync("npx", args, { stdio: "pipe" });
  console.log(`${f.padEnd(14)} ${(statSync(`${SRC}/${f}`).size / 1024).toFixed(0).padStart(6)} KB → ${(statSync(`${OUT}/${f}`).size / 1024).toFixed(0).padStart(5)} KB`);
}
