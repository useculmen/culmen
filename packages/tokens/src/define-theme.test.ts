import Color from "colorjs.io";
import { describe, expect, test } from "vitest";
import { defineTheme, type ThemeOptions } from "./define-theme.ts";
import primitive from "./primitive.tokens.json" with { type: "json" };

type Mode = "light" | "dark";
type Tone = "red" | "green" | "amber";

const standard = {
  text: 4.5,
  line: 0,
  filled: 0,
  controlEdge: 3,
  status: { light: "700", dark: "200" },
} as const;
const more = {
  text: 7,
  line: 3,
  filled: 3,
  controlEdge: 4.5,
  status: { light: "800", dark: "200" },
} as const;

const colorsOf = (css: string, mode: Mode) =>
  Object.fromEntries(
    [
      ...css.matchAll(
        /--culmen-color-([a-z-]+): light-dark\((oklch\([^)]+\)|#\w+), (oklch\([^)]+\)|#\w+)\)/g,
      ),
    ].map(([, name, light, dark]) => [name!, new Color(mode === "light" ? light! : dark!)]),
  );

const primitiveColor = (tone: Tone, step: "200" | "700" | "800") =>
  new Color("oklch", primitive.color[tone][step].$value.components as [number, number, number]);

const plain = ["bg-canvas", "bg-surface", "bg-hover", "bg-pressed"];
const raised = ["raised-bg", "raised-bg-hover", "raised-bg-pressed"];

const problemsOf = (
  colors: Record<string, Color>,
  mode: Mode,
  limits: typeof standard | typeof more,
) => {
  const pairs: [foreground: string, background: string, minimum: number][] = [
    ...["fg-default", "fg-muted", "accent-text"].flatMap((foreground) =>
      [...plain, ...raised, "accent-subtle"].map((background): [string, string, number] => [
        foreground,
        background,
        limits.text,
      ]),
    ),
    ...[...plain, ...raised].map((background): [string, string, number] => [
      "border-control",
      background,
      limits.controlEdge,
    ]),
    ...["border-default", "raised-border"].flatMap((foreground) =>
      [...plain, ...raised].map((background): [string, string, number] => [
        foreground,
        background,
        limits.line,
      ]),
    ),
    ...[...plain, ...raised, "accent-subtle"].map((background): [string, string, number] => [
      "accent-border",
      background,
      3,
    ]),
    ["accent-fg", "accent-bg", limits.text],
    ["accent-fg", "accent-bg-hover", limits.text],
    ["accent-fg", "accent-border", 4.5],
    ["fg-default", "border-default", limits.filled],
  ];
  const statuses = (["red", "green", "amber"] as const).flatMap((tone) =>
    [...plain, ...raised].map((background) => ({
      name: `${tone} on ${background}`,
      ratio: primitiveColor(tone, limits.status[mode]).contrast(colors[background]!, "WCAG21"),
      minimum: limits.text,
    })),
  );
  return [
    ...pairs.map(([foreground, background, minimum]) => ({
      name: `${foreground} on ${background}`,
      ratio: colors[foreground]!.contrast(colors[background]!, "WCAG21"),
      minimum,
    })),
    ...statuses,
  ]
    .filter(({ ratio, minimum }) => ratio < minimum)
    .map(({ name, ratio }) => `${mode}, ${limits.text}:1: ${name} is ${ratio.toFixed(2)}`);
};

const unreadable = (options: ThemeOptions) => {
  const { css } = defineTheme(options);
  const usual = css.slice(0, css.indexOf("@media"));
  const given =
    typeof options.accent === "string"
      ? `light-dark(${options.accent}, `
      : `light-dark(${options.accent.light}, ${options.accent.dark})`;
  const moved = usual.includes(`--culmen-color-accent-bg: ${given}`) ? [] : ["the accent moved"];
  return (["light", "dark"] as const).flatMap((mode) => [
    ...moved,
    ...problemsOf(colorsOf(usual, mode), mode, standard),
    ...problemsOf(colorsOf(css, mode), mode, more),
  ]);
};

const channels = ["00", "33", "66", "99", "cc", "ff"];
const accents = channels.flatMap((red) =>
  channels.flatMap((green) => channels.map((blue) => `#${red}${green}${blue}`)),
);

test.each([
  ["the default ground", {}],
  ["a white ground", { ground: "#ffffff", ink: "#000000" }],
  ["a warm ground", { ground: "#faf7f2", ink: "#1c1917" }],
  ["the darkest ground", { ground: "#edeff2", ink: "#111827" }],
  ["a strong yellow ground", { ground: "#fff7c2", ink: "#1c1917" }],
  ["a pale ink", { ink: "#3f4550" }],
])("every accent gives a readable theme on %s", (_, rest) => {
  const problems = accents.flatMap((accent) =>
    unreadable({ accent, ...rest }).map((problem) => `${accent} ${problem}`),
  );
  expect(problems).toEqual([]);
});

test("an accent chosen for dark mode gives a readable theme or is refused as too dark", () => {
  const refused: string[] = [];
  const problems = accents.flatMap((dark) => {
    try {
      return unreadable({ accent: { light: "#1b4fd8", dark } });
    } catch {
      refused.push(dark);
      return [];
    }
  });
  expect(problems).toEqual([]);
  expect(refused).toContain("#000033");
  expect(refused.filter((dark) => new Color(dark).get("oklch.l")! > 0.6)).toEqual([]);
});

describe("defineTheme", () => {
  test("keeps the exact brand color and draws a darker edge around a pale one", () => {
    const { css, notes } = defineTheme({ accent: "#facc15" });
    const { "accent-bg": fill, "accent-border": edge } = colorsOf(css, "light");
    expect(fill!.to("srgb").toString({ format: "hex" })).toBe("#facc15");
    expect(edge!.get("oklch.l")).toBeLessThan(fill!.get("oklch.l")!);
    expect(notes).toEqual([
      expect.stringMatching(/^The accent #facc15 is hard to see on the light background/),
    ]);
  });

  test("darkens a button only for a person who asks for more contrast", () => {
    const { css } = defineTheme({ accent: "#0ea5e9" });
    const [usual, stronger] = [
      css.slice(0, css.indexOf("@media")),
      css.slice(css.indexOf("@media")),
    ];
    expect(usual).toContain("--culmen-color-accent-bg: light-dark(#0ea5e9,");
    expect(stronger).toContain('.culmen:not([data-contrast="standard"])');
    expect(stronger).toContain('.culmen[data-contrast="more"]');
    expect(stronger).not.toContain("#0ea5e9");
  });

  test.each(["#118844", "#6666ff", "#0077ee"])("keeps %s, whose text only just reads", (accent) => {
    expect(defineTheme({ accent }).css).toContain(`accent-bg: light-dark(${accent}, `);
  });

  test("changes a black button when the pointer is on it", () => {
    const { "accent-bg-hover": hover } = colorsOf(defineTheme({ accent: "#000000" }).css, "light");
    expect(hover!.get("oklch.l")).toBeGreaterThan(0.05);
  });

  test("has nothing to say about a color that is easy to see", () => {
    expect(defineTheme({ accent: "#0f766e" }).notes).toEqual([]);
  });

  test("says that a red accent looks like danger", () => {
    expect(defineTheme({ accent: "#dc2626" }).notes).toEqual([
      expect.stringContaining("the color of danger"),
    ]);
  });

  test("uses the accent given for dark mode as it is", () => {
    const { css } = defineTheme({ accent: { light: "#0f766e", dark: "#2dd4bf" } });
    const { "accent-bg": fill } = colorsOf(css, "dark");
    expect(fill!.to("srgb").toString({ format: "hex" })).toBe("#2dd4bf");
  });

  test("sets the radius and the typefaces only when they are given", () => {
    expect(defineTheme({ accent: "#0f766e" }).css).not.toMatch(/radius|font/);
    const { css } = defineTheme({
      accent: "#0f766e",
      radius: "round",
      fonts: { text: "Inter, sans-serif" },
    });
    expect(css).toContain("--culmen-radius-control: 0.75rem;");
    expect(css).toContain("--culmen-font-family-text: Inter, sans-serif;");
  });

  test.each<[string, ThemeOptions, string]>([
    ["a dark ground", { accent: "#0f766e", ground: "#d6d3d1" }, "The ground #d6d3d1 is too dark"],
    ["a pale ink", { accent: "#0f766e", ink: "#6b7280" }, "The ink #6b7280 is too light"],
    [
      "a dark accent for dark mode",
      { accent: { light: "#0f766e", dark: "#003333" } },
      "The accent #003333 is too dark for dark mode",
    ],
    ["a color name", { accent: "teal" }, '"teal" is not a color'],
    [
      "a typeface that ends the rule",
      { accent: "#0f766e", fonts: { text: "x;} body{display:none" } },
      "is not a list of font families",
    ],
  ])("refuses %s", (_, options, message) => {
    expect(() => defineTheme(options)).toThrow(message);
  });
});
