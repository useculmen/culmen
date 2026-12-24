import { mkdir, writeFile } from "node:fs/promises";
import { inFramework, type Entry, type Framework } from "../src/catalog.ts";
import { llmsTxt, page } from "../src/docs.ts";

export const writePages = async (
  out: URL,
  catalog: readonly Entry[],
  framework: Framework,
  skill: string,
) => {
  await mkdir(new URL("components/", out), { recursive: true });
  await Promise.all([
    writeFile(new URL("llms.txt", out), llmsTxt(catalog, skill, framework)),
    ...inFramework(catalog, framework).map((entry) =>
      writeFile(
        new URL(`components/${entry.id}.md`, out),
        `${page(catalog, entry, undefined, framework)}\n`,
      ),
    ),
  ]);
};
