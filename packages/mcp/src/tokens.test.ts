import { expect, test } from "vitest";
import { filterTokens, loadTokens, tokenText } from "./tokens.ts";

const tokens = await loadTokens();

const names = (query: string) =>
  filterTokens(tokens, query).map(({ name }) => name.replace("--culmen-", ""));

test.each([
  ["background", "color-bg-canvas"],
  ["primary", "color-accent-bg"],
  ["brand color", "color-accent-bg"],
  ["motion", "duration-fast"],
  ["animation", "duration-fast"],
  ["spacing", "space-0-5"],
  ["padding", "space-0-5"],
  ["margin", "space-0-5"],
  ["gap", "space-0-5"],
  ["error", "color-danger-bg"],
  ["destructive", "color-danger-bg"],
  ["text color", "color-fg-default"],
  ["text size", "font-size-100"],
  ["border", "color-border-default"],
  ["border radius", "radius-control"],
  ["rounded corners", "radius-control"],
  ["borderRadius", "radius-control"],
  ["button background", "color-accent-bg"],
  ["primary button background", "color-accent-bg"],
  ["input background", "color-bg-surface"],
  ["button height", "size-control-lg"],
  ["line height", "font-line-height-normal"],
  ["gray 500", "color-neutral-500"],
  ["color accent", "color-accent-bg"],
  ["--culmen-color-bg-canvas", "color-bg-canvas"],
])("shows first for %s: %s", (query, name) => {
  expect(names(query)[0]).toBe(name);
});

test("motion covers easing, and spacing keeps letter spacing after the scale", () => {
  expect(names("motion")).toContain("easing-standard");
  expect(names("spacing").at(-1)).toBe("font-letter-spacing-800");
});

test("a number matches a whole step", () => {
  expect(names("space 1")).toEqual(["space-1", "space-1-5"]);
});

test.each([
  ["breakpoint", "Culmen has no breakpoint tokens"],
  ["z-index", "Culmen has no z-index tokens"],
  ["gradient", "Culmen has no gradient tokens"],
  [
    "sidebar width",
    'No token has every word of "sidebar width", so search for one word at a time. The tokens are about border, color',
  ],
])("says that there is none for %s", (query, says) => {
  expect(tokenText(tokens, query)).toContain(says);
});
