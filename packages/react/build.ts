import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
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

for (const built of globSync("**/*.js", { cwd: output })) {
  const path = built.replace(/js$/, "ts");
  const source = join(sources, globSync([path, `${path}x`], { cwd: sources })[0]!);
  const compiled = await compile(source, readFileSync(source, "utf8"));
  const { code } = await transformWithOxc(compiled.code, source, {
    jsx: { runtime: "automatic", development: false },
  });
  writeFileSync(
    join(output, built),
    code.replaceAll(/((?:\bfrom |\bimport\(?|\bimport )"\.[^"]+)\.tsx?"/g, '$1.js"') +
      styleCheck(built),
  );
}
