import { cp, mkdir, writeFile } from "node:fs/promises";
import { exampleFile, loadCatalog } from "../src/catalog.ts";
import { llmsFullTxt } from "../src/docs.ts";
import { writePages } from "./pages.ts";

const out = new URL("../dist/docs/", import.meta.url);
const examples = new URL("../dist/examples/", import.meta.url);
const catalog = await loadCatalog();

await Promise.all([writePages(out, catalog), mkdir(examples, { recursive: true })]);
await Promise.all([
  ...catalog.map(({ id }) => cp(exampleFile(id), new URL(`${id}.tsx`, examples))),
  writeFile(new URL("llms-full.txt", out), llmsFullTxt(catalog)),
  cp(new URL("../skills/culmen/", import.meta.url), new URL("skill/", out), { recursive: true }),
]);
