import { cpSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const site = join(root, "storybook-static");
const packages = join(root, "packages");

rmSync(site, { recursive: true, force: true });
cpSync(join(packages, "mcp/dist/docs"), site, { recursive: true });
for (const framework of ["solid", "react"])
  cpSync(join(packages, framework, "storybook-static"), join(site, framework), { recursive: true });

writeFileSync(join(site, "_redirects"), "/ /solid/ 302\n");
