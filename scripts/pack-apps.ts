import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";

const root = join(import.meta.dirname, "..");
const packed = mkdtempSync(join(tmpdir(), "culmen-apps-"));
const packages = ["tokens", "icons", "css", "core", "solid", "react", "test"];

const pnpm = (cwd: string, ...args: string[]) =>
  execFileSync("pnpm", args, { cwd, stdio: "inherit" });

const pack = (name: string) => {
  const file = join(packed, `${name}.tgz`);
  pnpm(join(root, "packages", name), "pack", "--out", file);
  return `  "@culmen/${name}": "file:${file}"\n`;
};

const overrides = packages.map(pack).join("");

cpSync(join(root, "apps"), join(packed, "apps"), {
  recursive: true,
  filter: (path) => !/^(node_modules|dist|\.turbo|.+\.test\.tsx?)$/.test(basename(path)),
});
const { packageManager } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
writeFileSync(join(packed, "package.json"), JSON.stringify({ private: true, packageManager }));
writeFileSync(
  join(packed, "pnpm-workspace.yaml"),
  `${readFileSync(join(root, "pnpm-workspace.yaml"), "utf8")}overrides:\n${overrides}`,
);

pnpm(packed, "install");
pnpm(packed, "--recursive", "run", "build");
console.log(`The apps built from packed packages in ${packed}`);
