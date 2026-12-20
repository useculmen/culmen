import { mkdir, writeFile } from "node:fs/promises";
import type { Entry } from "../src/catalog.ts";
import { llmsTxt, page } from "../src/docs.ts";

export const writePages = async (out: URL, catalog: readonly Entry[], skill?: string) => {
  await mkdir(new URL("components/", out), { recursive: true });
  await Promise.all([
    writeFile(new URL("llms.txt", out), llmsTxt(catalog, skill)),
    ...catalog.map((entry) =>
      writeFile(new URL(`components/${entry.id}.md`, out), `${page(catalog, entry)}\n`),
    ),
  ]);
};
