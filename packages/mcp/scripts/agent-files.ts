import { cp, rm } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const skills = new URL("skills/", pathToFileURL(`${process.cwd()}/`));

await rm(skills, { recursive: true, force: true });
if (!process.argv.includes("--clean")) {
  await cp(new URL("../skills/", import.meta.url), skills, { recursive: true });
}
