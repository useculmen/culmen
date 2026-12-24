import Color from "colorjs.io";
import { describe, expect, test } from "vitest";
import primitive from "./primitive.tokens.json" with { type: "json" };
import semantic from "./semantic.tokens.json" with { type: "json" };

type Mode = "light" | "dark";

const lookup = (tree: object, path: string): unknown =>
  path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], tree);

const color = (id: string, mode: Mode) => {
  const token = lookup(semantic, id) as { $extensions: { mode: Record<Mode, string> } };
  const alias = token.$extensions.mode[mode].slice(1, -1);
  const { components } = (
    lookup(primitive, alias) as { $value: { components: [number, number, number] } }
  ).$value;
  return new Color("oklch", components);
};

const text = 4.5;
const graphic = 3;

const pairs: [foreground: string, background: string, minimum: number][] = [
  ["color.fg.default", "color.bg.canvas", text],
  ["color.fg.default", "color.bg.surface", text],
  ["color.fg.default", "color.bg.hover", text],
  ["color.fg.default", "color.bg.pressed", text],
  ["color.fg.muted", "color.bg.pressed", text],
  ["color.fg.muted", "color.bg.canvas", text],
  ["color.fg.muted", "color.bg.surface", text],
  ["color.accent.fg", "color.accent.bg", text],
  ["color.accent.fg", "color.accent.bg-hover", text],
  ["color.accent.text", "color.accent.subtle", text],
  ["color.accent.text", "color.bg.surface", text],
  ["color.accent.text", "color.bg.pressed", text],
  ["color.danger.fg", "color.danger.bg", text],
  ["color.danger.text", "color.danger.subtle", text],
  ["color.danger.text", "color.bg.surface", text],
  ["color.danger.text", "color.bg.canvas", text],
  ["color.danger.border", "color.bg.canvas", graphic],
  ["color.danger.border", "color.bg.surface", graphic],
  ["color.success.fg", "color.success.bg", text],
  ["color.success.text", "color.success.subtle", text],
  ["color.success.text", "color.bg.surface", text],
  ["color.success.text", "color.bg.canvas", text],
  ["color.success.border", "color.bg.canvas", graphic],
  ["color.success.border", "color.bg.surface", graphic],
  ["color.warning.fg", "color.warning.bg", text],
  ["color.warning.text", "color.warning.subtle", text],
  ["color.warning.text", "color.bg.surface", text],
  ["color.warning.text", "color.bg.canvas", text],
  ["color.warning.border", "color.bg.canvas", graphic],
  ["color.warning.border", "color.bg.surface", graphic],
  ["color.warning.border", "color.warning.subtle", graphic],
  ["color.success.border", "color.success.subtle", graphic],
  ["color.danger.border", "color.danger.subtle", graphic],
  ["color.accent.bg", "color.accent.subtle", graphic],
  ["color.border.control", "color.bg.canvas", graphic],
  ["color.border.control", "color.bg.surface", graphic],
  ["color.focus.ring", "color.bg.canvas", graphic],
  ["color.focus.ring", "color.bg.surface", graphic],
];

describe.each<Mode>(["light", "dark"])("%s mode", (mode) => {
  test.each(pairs)("%s on %s", (foreground, background, minimum) => {
    expect(
      color(background, mode).contrast(color(foreground, mode), "WCAG21"),
    ).toBeGreaterThanOrEqual(minimum);
  });
});
