import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { expect, test } from "vitest";
import guide from "../mcp/skills/culmen/react.md?raw";
import "../react/build.ts?raw";

const indexes = Object.keys(
  import.meta.glob("../react/src/*/*.{ts,tsx}", { query: "?raw" }),
).filter((file) => basename(file) === "index.ts");

const built = join(import.meta.dirname, "../react/dist/server");

const imports = (file: string) =>
  Array.from(
    readFileSync(file, "utf8").matchAll(/\b(?:from |import\(?|import )"([^"]+)"/g),
    ([, path]) => path!,
  );

const reached = (file: string, found = new Set<string>()): Set<string> => {
  if (found.has(file)) return found;
  found.add(file);
  if (!relative(built, file).startsWith(".."))
    for (const path of imports(file))
      if (path.startsWith(".")) reached(join(dirname(file), path), found);
  return found;
};

const parts = indexes.map((file) => {
  const name = basename(dirname(file));
  const files = [...reached(join(built, name, "index.js"))];
  const isOnServer = (path: string) => !relative(built, path).startsWith("..");
  return {
    name,
    server: files.filter(isOnServer),
    browser: files.filter((path) => !isOnServer(path)),
  };
});

test("the server output of a part never loads the compiler runtime", () => {
  const files = new Set(parts.flatMap(({ server }) => server));
  expect(files.size).toBeGreaterThan(parts.length);
  expect([...files].filter((file) => imports(file).includes("react/compiler-runtime"))).toEqual([]);
});

test("a server component can import every part", { timeout: 30_000 }, () => {
  const files = parts.map(({ name }) => join(built, name, "index.js"));
  const answer = execFileSync(
    process.execPath,
    ["--conditions=react-server", join(import.meta.dirname, "load-server-parts.ts"), ...files],
    { encoding: "utf8" },
  );
  expect(JSON.parse(answer)).toEqual([]);
});

test("what the server output leaves to the browser says so", () => {
  const files = new Set(parts.flatMap(({ browser }) => browser));
  expect(
    [...files].filter((file) => !readFileSync(file, "utf8").startsWith('"use client"')),
  ).toEqual([]);
});

test("the guide lists each component that sends no script", () => {
  const listed = /send no Culmen JavaScript[^:]*: ([^.]+)\./.exec(guide)![1]!;
  const names = parts
    .filter(({ browser }) => browser.length === 0)
    .map(({ name }) =>
      name.replaceAll(/(?:^|-)(\w)/g, (_, letter: string) => letter.toUpperCase()),
    );
  expect(Array.from(listed.matchAll(/`(\w+)`/g), ([, found]) => found).toSorted()).toEqual(
    names.toSorted(),
  );
});
