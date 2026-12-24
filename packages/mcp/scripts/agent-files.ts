import { cp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { frameworks, loadCatalog } from "../src/catalog.ts";
import { writePages } from "./pages.ts";

const target = pathToFileURL(`${process.cwd()}/`);
const skills = new URL("skills/", target);
const docs = new URL("docs/", target);
const framework = frameworks.find((name) => target.pathname.endsWith(`/${name}/`));
if (!framework) throw new Error("run this in the folder of a framework package");

await Promise.all([skills, docs].map((folder) => rm(folder, { recursive: true, force: true })));
if (!process.argv.includes("--clean")) {
  const catalog = await loadCatalog();
  await Promise.all([
    cp(new URL("../skills/", import.meta.url), skills, { recursive: true }),
    writePages(docs, catalog, framework, "../skills/culmen/SKILL.md"),
  ]);
}
