import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { loadedIcon, loadIcons } from "./load.ts";
import * as line from "./line.ts";
import { iconMeanings } from "./meanings.ts";
import { iconNames } from "./names.ts";
import * as solid from "./solid.ts";

const distinct = (values: string[]) => new Set(values).size;

test.each([
  ["sprite.svg", line],
  ["solid.svg", solid],
])("%s and the imports draw every name with the same paths", (file, icons) => {
  const sprite = readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");
  const symbols = [...sprite.matchAll(/<symbol id="([^"]+)"[^>]*>(.*?)<\/symbol>/g)];
  expect(symbols.map(([, name]) => name)).toEqual(iconNames);
  expect(
    symbols.map(([, , markup]) => [...markup!.matchAll(/ d="([^"]+)"/g)].map(([, d]) => d)),
  ).toEqual(Object.values(icons).map(({ paths }) => paths.map(({ d }) => d)));
});

test("an icon loaded by its name is the same as its import", async () => {
  expect(loadedIcon("copy")).toBeUndefined();
  await loadIcons();
  expect(iconNames.map(loadedIcon)).toEqual(Object.values(line));
});

test("no two icons mean the same or look the same", () => {
  expect(distinct(Object.values(iconMeanings).map(({ means }) => means))).toBe(iconNames.length);
  expect(distinct(Object.values(line).map((icon) => JSON.stringify(icon.paths)))).toBe(
    iconNames.length,
  );
});
