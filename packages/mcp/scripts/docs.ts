import { cp, writeFile } from "node:fs/promises";
import { loadCatalog } from "../src/catalog.ts";
import { llmsFullTxt } from "../src/docs.ts";
import { writePages } from "./pages.ts";

const out = new URL("../dist/docs/", import.meta.url);
const catalog = await loadCatalog();

await writePages(out, catalog);
await Promise.all([
  writeFile(new URL("llms-full.txt", out), llmsFullTxt(catalog)),
  cp(new URL("../skills/culmen/", import.meta.url), new URL("skill/", out), { recursive: true }),
]);
