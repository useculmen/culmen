import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const site = join(root, "storybook-static");
const packages = join(root, "packages");

rmSync(site, { recursive: true, force: true });
cpSync(join(packages, "mcp/dist/docs"), site, { recursive: true });
for (const framework of ["solid", "react"])
  cpSync(join(packages, framework, "storybook-static"), join(site, framework), { recursive: true });

writeFileSync(join(site, "_redirects"), "/ /solid/ 302\n");

const skill = join(packages, "mcp/skills/culmen");
const discovery = join(site, ".well-known/agent-skills");
const archive = join(discovery, "culmen.tar.gz");
const description = /^description: (.+)$/m.exec(readFileSync(join(skill, "SKILL.md"), "utf8"))?.[1];
if (!description) throw new Error("the culmen skill has no description");

mkdirSync(discovery, { recursive: true });
execFileSync("tar", ["-czf", archive, "-C", skill, ...readdirSync(skill)]);
const digest = createHash("sha256").update(readFileSync(archive)).digest("hex");
writeFileSync(
  join(discovery, "index.json"),
  JSON.stringify({
    $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
    skills: [
      {
        name: "culmen",
        type: "archive",
        description,
        url: "/.well-known/agent-skills/culmen.tar.gz",
        digest: `sha256:${digest}`,
      },
    ],
  }),
);
