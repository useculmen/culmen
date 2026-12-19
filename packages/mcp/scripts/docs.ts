import { mkdir, writeFile } from "node:fs/promises";
import { loadCatalog } from "../src/catalog.ts";
import { llmsFullTxt, llmsTxt, page } from "../src/docs.ts";

const out = new URL("../dist/docs/", import.meta.url);
const catalog = await loadCatalog();

await mkdir(new URL("components/", out), { recursive: true });
await Promise.all([
  writeFile(new URL("llms.txt", out), llmsTxt(catalog)),
  writeFile(new URL("llms-full.txt", out), llmsFullTxt(catalog)),
  ...catalog.map((entry) =>
    writeFile(new URL(`components/${entry.id}.md`, out), `${page(catalog, entry)}\n`),
  ),
]);
