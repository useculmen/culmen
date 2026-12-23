import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { loadedIcon, loadIcon } from "./load.ts";
import * as line from "./line.ts";
import { fileTypeDrawings } from "./file-drawings.ts";
import * as fileTypeIcons from "./file-type-icons.ts";
import { fileTypes } from "./file-types.ts";
import { fileTypeStyles, nameFileType } from "./files.ts";
import { iconMeanings } from "./meanings.ts";
import { iconNames } from "./names.ts";
import * as filled from "./filled.ts";

const distinct = (values: string[]) => new Set(values).size;

test.each([
  ["sprite.svg", line],
  ["filled.svg", filled],
])("%s and the imports draw every name with the same paths", (file, icons) => {
  const sprite = readFileSync(new URL(`../dist/${file}`, import.meta.url), "utf8");
  const symbols = [...sprite.matchAll(/<symbol id="([^"]+)"[^>]*>(.*?)<\/symbol>/g)];
  expect(symbols.map(([, name]) => name)).toEqual([
    ...iconNames,
    ...fileTypeStyles.flatMap((style) => fileTypes.map((type) => nameFileType(type, style))),
  ]);
  expect(
    symbols.map(([, , markup]) => [...markup!.matchAll(/ d="([^"]+)"/g)].map(([, d]) => d)),
  ).toEqual(
    [...Object.values(icons), ...Object.values(fileTypeDrawings)].map(({ paths }) =>
      paths.map(({ d }) => d),
    ),
  );
});

test("an icon loaded by its name is the same as its import", async () => {
  expect(loadedIcon("copy")).toBeUndefined();
  await loadIcon("copy");
  expect(iconNames.map(loadedIcon)).toEqual(Object.values(line));
  expect(Object.values(fileTypeDrawings)).toEqual(Object.values(fileTypeIcons));
});

test("no two icons mean the same or look the same", () => {
  expect(distinct(Object.values(iconMeanings).map(({ means }) => means))).toBe(iconNames.length);
  expect(distinct(Object.values(line).map((icon) => JSON.stringify(icon.paths)))).toBe(
    iconNames.length,
  );
});
