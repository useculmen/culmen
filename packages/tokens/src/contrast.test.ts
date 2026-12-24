import Color from "colorjs.io";
import { describe, expect, test } from "vitest";
import primitive from "./primitive.tokens.json" with { type: "json" };
import semantic from "./semantic.tokens.json" with { type: "json" };

type Mode = "light" | "dark";
type Contrast = "standard" | "more";

const lookup = (tree: object, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], tree);

const color = (id: string, mode: Mode, contrast: Contrast): Color => {
  const token = lookup(semantic, id) as {
    $extensions: { mode: Record<Mode, string> & Partial<Record<`${Mode}-contrast`, string>> };
  };
  const { [mode]: usual, [`${mode}-contrast` as const]: stronger } = token.$extensions.mode;
  const alias = ((contrast === "more" && stronger) || usual).slice(1, -1);
  const value = lookup(primitive, alias) as
    | { $value: { components: [number, number, number] } }
    | undefined;
  return value ? new Color("oklch", value.$value.components) : color(alias, mode, contrast);
};

const text = 4.5;
const graphic = 3;

const everyBackground = [
  "color.bg.canvas",
  "color.bg.surface",
  "color.bg.hover",
  "color.bg.pressed",
  "color.raised.bg",
  "color.raised.bg-hover",
  "color.raised.bg-pressed",
];
const everyText = [
  "color.fg.default",
  "color.fg.muted",
  "color.accent.text",
  "color.danger.text",
  "color.success.text",
  "color.warning.text",
];

const pairs: [foreground: string, background: string, minimum: number][] = [
  ...everyText.flatMap((foreground) =>
    everyBackground.map((background): [string, string, number] => [foreground, background, text]),
  ),
  ...["accent", "danger", "success", "warning"].flatMap((tone): [string, string, number][] => [
    ["color.fg.default", `color.${tone}.subtle`, text],
    ["color.fg.muted", `color.${tone}.subtle`, text],
  ]),
  ...everyBackground.map((background): [string, string, number] => [
    "color.border.control",
    background,
    graphic,
  ]),
  ["color.accent.fg", "color.accent.border", text],
  ["color.accent.border", "color.accent.subtle", graphic],
  ["color.accent.border", "color.raised.bg", graphic],
  ["color.danger.border", "color.raised.bg", graphic],
  ["color.success.border", "color.raised.bg", graphic],
  ["color.warning.border", "color.raised.bg", graphic],
  ["color.focus.ring", "color.raised.bg", graphic],
  ["color.accent.fg", "color.accent.bg", text],
  ["color.accent.fg", "color.accent.bg-hover", text],
  ["color.accent.text", "color.accent.subtle", text],
  ["color.danger.fg", "color.danger.bg", text],
  ["color.danger.text", "color.danger.subtle", text],
  ["color.danger.border", "color.bg.canvas", graphic],
  ["color.danger.border", "color.bg.surface", graphic],
  ["color.success.fg", "color.success.bg", text],
  ["color.success.text", "color.success.subtle", text],
  ["color.success.border", "color.bg.canvas", graphic],
  ["color.success.border", "color.bg.surface", graphic],
  ["color.warning.fg", "color.warning.bg", text],
  ["color.warning.text", "color.warning.subtle", text],
  ["color.warning.border", "color.bg.canvas", graphic],
  ["color.warning.border", "color.bg.surface", graphic],
  ["color.warning.border", "color.warning.subtle", graphic],
  ["color.success.border", "color.success.subtle", graphic],
  ["color.danger.border", "color.danger.subtle", graphic],
  ["color.accent.bg", "color.accent.subtle", graphic],
  ["color.focus.ring", "color.bg.canvas", graphic],
  ["color.focus.ring", "color.bg.surface", graphic],
];

describe.each<Mode>(["light", "dark"])("%s mode", (mode) => {
  test.each(pairs)("%s on %s", (foreground, background, minimum) => {
    expect(
      color(background, mode, "standard").contrast(color(foreground, mode, "standard"), "WCAG21"),
    ).toBeGreaterThanOrEqual(minimum);
  });

  test.each(pairs)("%s on %s with more contrast", (foreground, background, minimum) => {
    expect(
      color(background, mode, "more").contrast(color(foreground, mode, "more"), "WCAG21"),
    ).toBeGreaterThanOrEqual(minimum === text && foreground !== "color.accent.fg" ? 7 : minimum);
  });

  test.each([
    ["color.accent.fg", "color.accent.bg", 7],
    ["color.accent.fg", "color.accent.bg-hover", 7],
    ["color.danger.fg", "color.danger.bg-hover", 7],
    ["color.accent.filled", "color.border.default", graphic],
    ["color.danger.filled", "color.border.default", graphic],
    ["color.accent.filled", "color.accent.unfilled", graphic],
    ...everyBackground.flatMap((background): [string, string, number][] => [
      ["color.border.control", background, 4.5],
      ["color.border.default", background, graphic],
      ["color.raised.border", background, graphic],
      ...["accent", "danger", "success", "warning"].map((tone): [string, string, number] => [
        `color.${tone}.border`,
        background,
        graphic,
      ]),
    ]),
  ] satisfies [string, string, number][])(
    "%s on %s reaches %d with more contrast",
    (foreground, background, minimum) => {
      expect(
        color(background, mode, "more").contrast(color(foreground, mode, "more"), "WCAG21"),
      ).toBeGreaterThanOrEqual(minimum);
    },
  );
});
