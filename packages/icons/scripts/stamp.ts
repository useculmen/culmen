import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import type { Drawing } from "./draw.ts";

const sources = ["studio.ts", "finishes.ts"].map((file) =>
  readFileSync(new URL(`../src/${file}`, import.meta.url)),
);

export function stamp({ body, ring, line, detail, spots, peak }: Drawing) {
  return createHash("sha256")
    .update(Buffer.concat(sources))
    .update(JSON.stringify({ body, ring, line, detail, spots, peak }))
    .digest("hex")
    .slice(0, 12);
}
