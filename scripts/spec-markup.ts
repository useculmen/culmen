import { spawnSync } from "node:child_process";
import { join } from "node:path";

const [name] = process.argv.slice(2);

if (!name) {
  console.error("Usage: pnpm spec:markup <name>\n  name: a component folder, such as tree");
  process.exit(1);
}

const run = spawnSync(
  "pnpm",
  ["exec", "vitest", "run", "--project", "solid (chromium)", "src/spec-markup.test.tsx"],
  {
    cwd: join(import.meta.dirname, ".."),
    env: { ...process.env, CULMEN_SPEC_MARKUP: name },
    encoding: "utf8",
  },
);

const markup = /^spec-markup:(.*)$/m.exec(run.stdout)?.[1];

if (markup === undefined) {
  process.stderr.write(run.stdout + run.stderr);
  process.exit(1);
}

console.log(markup);
