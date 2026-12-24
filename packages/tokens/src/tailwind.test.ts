import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compile } from "tailwindcss";
import { expect, test } from "vitest";

const source = dirname(fileURLToPath(import.meta.url));

const stylesheet = (id: string, base: string) =>
  id === "tailwindcss"
    ? fileURLToPath(import.meta.resolve("tailwindcss/index.css"))
    : resolve(base, id);

const build = async (candidates: string[]) => {
  const compiler = await compile('@import "./tailwind.css";\n@import "tailwindcss";', {
    base: source,
    loadStylesheet: async (id, base) => {
      const path = stylesheet(id, base);
      return { path, base: dirname(path), content: await readFile(path, "utf8") };
    },
  });
  return compiler.build(candidates);
};

const utilities: [candidate: string, declaration: string][] = [
  ["bg-surface", "background-color: var(--culmen-color-bg-surface)"],
  ["text-muted", "color: var(--culmen-color-fg-muted)"],
  ["border-control", "border-color: var(--culmen-color-border-control)"],
  ["bg-accent-bg", "background-color: var(--culmen-color-accent-bg)"],
  ["ring-focus-ring", "--tw-ring-color: var(--culmen-color-focus-ring)"],
  ["p-4", "padding: var(--culmen-space-4)"],
  ["gap-0.5", "gap: var(--culmen-space-0-5)"],
  ["h-control-md", "height: var(--culmen-size-control-md)"],
  ["rounded-control", "border-radius: var(--culmen-radius-control)"],
  ["border-hairline", "border-width: var(--culmen-border-width-hairline)"],
  ["font-text", "font-family: var(--culmen-font-family-text)"],
  ["text-300", "font-size: var(--culmen-font-size-300)"],
  ["font-semibold", "font-weight: var(--culmen-font-weight-semibold)"],
  ["leading-tight", "line-height: var(--culmen-font-line-height-tight)"],
  ["tracking-600", "letter-spacing: var(--culmen-font-letter-spacing-600)"],
  ["shadow-overlay", "--tw-shadow: var(--culmen-shadow-overlay)"],
  ["duration-fast", "transition-duration: var(--culmen-duration-fast)"],
  ["ease-standard", "transition-timing-function: var(--culmen-easing-standard)"],
];

test("Tailwind utilities resolve to Culmen tokens", async () => {
  const css = await build(utilities.map(([candidate]) => candidate));
  for (const [, declaration] of utilities) expect(css).toContain(declaration);
});

test("Culmen layers sit between Tailwind base and utilities", async () => {
  const css = await build([]);
  expect(css).toContain("@layer theme, base, culmen, components, utilities;");
  expect(css).toContain("@layer culmen.tokens");
  expect(css).toContain("--culmen-color-bg-surface:");
});
