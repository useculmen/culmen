import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { describe, expect, test } from "vitest";

const directory = join(import.meta.dirname, "src");
const read = (file: string) => readFileSync(file, "utf8");
const all = (text: string, pattern: RegExp) =>
  [...text.matchAll(pattern)].map((match) => match[1]!);
const unique = (values: string[]) => [...new Set(values)];

const sheets = globSync("*.css", { cwd: directory })
  .toSorted()
  .map((file) => [basename(file, ".css"), read(join(directory, file))] as const);

const declarations = /(--culmen-[a-z0-9-]+)\s*:/g;

const known = new Set([
  ...all(read(join(import.meta.dirname, "../tokens/dist/tokens.css")), declarations),
  ...sheets.flatMap(([, css]) => all(css, declarations)),
]);

const selectorsOnly = (css: string) =>
  css.replaceAll(/@layer [a-z.]+|url\([^)]*\)|"[^"]*"|\d*\.\d+[a-z%]*/g, "");

const physical =
  /^\s*((?:margin|padding)-(?:left|right|top|bottom)|left|right|top|bottom|(?:min-|max-)?(?:width|height))\s*:/gm;

const literalColor = /(#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\()/gi;

describe.each(sheets)("%s.css", (sheet, css) => {
  test("puts every rule in the components layer", () => {
    const topLevel = css
      .replaceAll(/^@import [^;]+;$/gm, "")
      .split("\n")
      .filter((line) => /^\S/.test(line));
    expect(topLevel).toEqual(["@layer culmen.components {", "}"]);
  });

  test("reads only custom properties that a token or a stylesheet defines", () => {
    const used = unique(all(css, /var\((--culmen-[a-z0-9-]+)/g));
    expect(used.filter((name) => !known.has(name))).toEqual([]);
  });

  test("names every class with the culmen- prefix, apart from the root", () => {
    const classes = unique(all(selectorsOnly(css), /\.(-?[a-zA-Z_][\w-]*)/g));
    expect(classes.filter((name) => name !== "culmen" && !name.startsWith("culmen-"))).toEqual([]);
  });

  test("takes colors from tokens and system colors, not literals", () => {
    expect(all(css, literalColor)).toEqual([]);
  });

  test("puts the accent fill only under the text and marks drawn on it", () => {
    const lines = css.split("\n").map((line) => line.trim());
    const misplaced = lines.filter(
      (line) =>
        line.includes("var(--culmen-color-accent-bg)") &&
        !/^(?:background|fill|--[a-z-]+-bg):/.test(line),
    );
    expect(misplaced).toEqual([]);
  });

  test("uses logical properties for spacing, position and size", () => {
    expect(all(css, physical)).toEqual([]);
  });

  test("keeps px for hairlines, with nothing over 2px", () => {
    expect(all(css, /(\d*\.?\d+)px\b/g).filter((value) => Number(value) > 2)).toEqual([]);
  });

  test("gives a pressed color to everything that takes the hover color", () => {
    const hovered = all(
      css,
      /^\s*(&[^~>\n]*:hover[^~>\n]*) \{\n\s*background: var\(--culmen-color-bg-hover\)/gm,
    );
    const pressed = all(css, /^\s*(&[^~>\n]*:active[^~>\n]*) \{/gm);
    expect(
      hovered.filter((selector) => !pressed.includes(selector.replace(":hover", ":active"))),
    ).toEqual([]);
  });

  test("styles hover only on devices that can hover", () => {
    const hovers: string[] = [];
    const conditions: string[] = [];
    for (const [line] of css.matchAll(/[^{};]+(?=\{)|\{|\}/g)) {
      if (line === "}") conditions.pop();
      else if (line !== "{") {
        if (
          line.includes(":hover") &&
          !conditions.some((condition) => condition.startsWith("@media (hover: hover)"))
        )
          hovers.push(line.trim());
        conditions.push(line.trim());
      }
    }
    expect(hovers).toEqual([]);
  });

  test.runIf(css.includes(":not(:hover"))(
    "hides a control only where people hover, and never while it has focus",
    () => {
      expect(css.match(/:not\(:hover(?!, :focus-within\))/g)).toBeNull();
      expect(unique(all(css, /@media ([^{]+) \{[^@]*?:not\(:hover/g))).toEqual([
        sheet === "message"
          ? "(hover: hover) and (pointer: fine)"
          : "(hover: hover) and (not (any-pointer: coarse))",
      ]);
    },
  );

  test.runIf(css.includes("::placeholder"))(
    "sets field text to at least 1rem on touch screens, so iOS does not zoom in",
    () => {
      expect(css).toMatch(/@media \(pointer: coarse\) \{[^@]*?font-size: (1rem|max\(1rem, 1em\));/);
    },
  );
});

test("stacks fields and rows with flex, because WebKit is seven times slower for each grid in a grid", () => {
  const stacked = sheets
    .filter(([sheet]) => sheet === "form" || sheet === "field-list")
    .map(([sheet, css]) => [
      sheet,
      [...css.matchAll(/^ {2}(\.[^{]+) \{\n([^{}]*)/gm)]
        .filter(([, , rule]) => /display: grid;/.test(rule!) && !rule!.includes("repeat("))
        .flatMap(([, selectors]) => selectors!.split(/,\s+/)),
    ]);
  expect(Object.fromEntries(stacked)).toEqual({
    "field-list": [],
    form: [
      ".culmen-form",
      ".culmen-form__header",
      ".culmen-form__problems",
      ".culmen-form__answers",
    ],
  });
});
