import { cp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { loadCatalog } from "../src/catalog.ts";
import { writePages } from "./pages.ts";

const target = pathToFileURL(`${process.cwd()}/`);
const skills = new URL("skills/", target);
const docs = new URL("docs/", target);

await Promise.all([skills, docs].map((folder) => rm(folder, { recursive: true, force: true })));
if (!process.argv.includes("--clean")) {
  const catalog = await loadCatalog();
  await Promise.all([
    cp(new URL("../skills/", import.meta.url), skills, { recursive: true }),
    writePages(docs, catalog, "../skills/culmen/SKILL.md"),
  ]);
}
