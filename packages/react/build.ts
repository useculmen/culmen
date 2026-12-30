import { existsSync, globSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { transformWithOxc } from "vite";
import { compile } from "./compiler.ts";

const sources = join(import.meta.dirname, "src");
const output = join(import.meta.dirname, "dist");
const styles = join(import.meta.dirname, "../css/src");

const styleCheck = (file: string) => {
  const id = basename(file, ".js");
  return basename(dirname(file)) === id && existsSync(join(styles, `${id}.css`))
    ? `import { expectStyles } from "@culmen/core/dev";\nif (process.env.NODE_ENV !== "production") expectStyles("${id}");\n`
    : "";
};

const jsx = { runtime: "automatic", development: false } as const;

const toBuilt = (code: string, rename = (path: string) => path) =>
  code.replaceAll(
    /((?:\bfrom |\bimport\(?|\bimport )")(\.[^"]+)\.tsx?"/g,
    (_, start: string, path: string) => `${start}${rename(path)}.js"`,
  );

for (const built of globSync("**/*.js", { cwd: output })) {
  const path = built.replace(/js$/, "ts");
  const source = join(sources, globSync([path, `${path}x`], { cwd: sources })[0]!);
  const compiled = await compile(source, readFileSync(source, "utf8"));
  const { code } = await transformWithOxc(compiled.code, source, { jsx });
  writeFileSync(join(output, built), toBuilt(code) + styleCheck(built));
}

const isClient = (path: string) => readFileSync(path, "utf8").startsWith('"use client"');

const sourceOf = (path: string) => [`${path}.ts`, `${path}.tsx`].find(existsSync)!;

const written = new Set<string>();

const writeForServer = async (source: string) => {
  if (written.has(source)) return;
  written.add(source);
  const path = relative(sources, source).replace(/tsx?$/, "js");
  const target = join(output, "server", path);
  const { code } = await transformWithOxc(readFileSync(source, "utf8"), source, { jsx });
  const needed: string[] = [];
  const built = toBuilt(code, (from) => {
    const file = sourceOf(resolve(dirname(source), from));
    if (!isClient(file)) {
      needed.push(file);
      return from;
    }
    return relative(dirname(target), join(output, relative(sources, file))).replace(/\.tsx?$/, "");
  });
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, built);
  for (const file of needed) await writeForServer(file);
};

for (const index of globSync("*/index.ts", { cwd: sources }))
  await writeForServer(join(sources, index));
