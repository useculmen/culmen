import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Drawing } from "./draw.ts";

const scene = readFileSync(new URL("scene.ts", import.meta.url));

export function stamp({ body, ring, line, detail, spots, peak }: Drawing) {
  return createHash("sha256")
    .update(scene)
    .update(JSON.stringify({ body, ring, line, detail, spots, peak }))
    .digest("hex")
    .slice(0, 12);
}
