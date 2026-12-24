import { moreContrast } from "./more-contrast.ts";
import { contrast, displayable, parseHex, type Oklch } from "./oklch.ts";

type Mode = "light" | "dark";

export interface ThemeOptions {
  accent: string | Readonly<Record<Mode, string>>;
  ground?: string;
  ink?: string;
  radius?: "square" | "soft" | "default" | "round";
  fonts?: Readonly<Partial<Record<"text" | "heading" | "code", string>>>;
}

export interface Theme {
  css: string;
  notes: string[];
}

const readableText = 4.5;
const visibleEdge = 3;
const standardLimits = { ink: 0, text: readableText, line: 0, controlEdge: visibleEdge };
const moreLimits = { ink: 10, text: 7, line: visibleEdge, controlEdge: 4.5 };
const target = 0.05;
const strongestChroma = 0.221;
const lowestGround = 0.95;
const white: Oklch = [1, 0, 0];
const black: Oklch = [0, 0, 0];
const radii = { square: "0rem", soft: "0.25rem", default: "0.5rem", round: "0.75rem" };

const reach = (start: Oklch, backgrounds: readonly Oklch[], minimum: number, step: number) => {
  let color = displayable(start);
  while (backgrounds.some((background) => contrast(color, background) < minimum + target)) {
    const lightness = Math.min(1, Math.max(0, color[0] + step));
    if (lightness === color[0]) return color;
    color = displayable([lightness, start[1], start[2]]);
  }
  return color;
};

const colorsOf = (
  mode: Mode,
  accent: Oklch,
  exact: boolean,
  ground: Oklch,
  ink: Oklch,
  limits = standardLimits,
) => {
  const light = mode === "light";
  const step = light ? -0.005 : 0.005;
  const gray = ground[1] < 0.002;
  const tinted = (lightness: number, chroma: number) =>
    displayable([Math.min(1, lightness), gray ? 0 : chroma, ground[2]]);
  const strength = Math.min(1, accent[1] / strongestChroma);
  const branded = (lightness: number, chroma: number) =>
    displayable([lightness, chroma * strength, accent[2]]);

  const canvas = light ? ground : tinted(0.16, 0.012);
  const surface = light ? tinted(ground[0] + 0.021, ground[1] / 2) : tinted(0.208, 0.015);
  const hover = light ? tinted(ground[0] - 0.029, ground[1] + 0.003) : tinted(0.26, 0.015);
  const pressed = light ? tinted(ground[0] - 0.059, ground[1] + 0.006) : tinted(0.3, 0.015);
  const border = light ? tinted(ground[0] - 0.08, ground[1] + 0.008) : tinted(0.32, 0.016);
  const raised = light ? surface : tinted(0.26, 0.015);
  const raisedHover = light ? hover : tinted(0.3, 0.015);
  const raisedPressed = light ? pressed : tinted(0.335, 0.016);
  const raisedBorder = light ? border : tinted(0.38, 0.016);
  const subtle = light ? branded(0.941, 0.024) : branded(0.3, 0.08);
  const plain = [canvas, surface, hover, pressed, raised, raisedHover, raisedPressed];

  const chosen: Oklch =
    light || exact ? accent : displayable([Math.max(0.7, accent[0]), accent[1], accent[2]]);
  const nearBlack = tinted(0.16, 0.012);
  const onFill =
    [white, nearBlack].find((color) => contrast(color, chosen) >= readableText) ?? black;
  const fill =
    contrast(onFill, chosen) >= limits.text
      ? chosen
      : reach(chosen, [onFill], limits.text, onFill === white ? -0.005 : 0.005);
  const darkens = fill[0] > (onFill === white ? 0.25 : 0.85);

  return {
    "bg-canvas": canvas,
    "bg-surface": surface,
    "bg-hover": hover,
    "bg-pressed": pressed,
    "fg-default": reach(light ? ink : tinted(0.95, 0.006), plain, limits.ink, step),
    "fg-muted": reach(
      light ? tinted(0.501, 0.025) : tinted(0.72, 0.02),
      [...plain, subtle],
      limits.text,
      step,
    ),
    "border-default": reach(border, plain, limits.line, step),
    "border-control": reach(tinted(0.6, 0.022), plain, limits.controlEdge, step),
    "raised-bg": raised,
    "raised-bg-hover": raisedHover,
    "raised-bg-pressed": raisedPressed,
    "raised-border": reach(raisedBorder, plain, limits.line, step),
    "accent-bg": fill,
    "accent-bg-hover": displayable([fill[0] + (darkens ? -0.073 : 0.073), fill[1], fill[2]]),
    "accent-fg": onFill,
    "accent-subtle": subtle,
    "accent-text": reach(
      light ? branded(0.403, 0.187) : branded(0.85, 0.07),
      [...plain, subtle],
      limits.text,
      step,
    ),
    "accent-border": reach(fill, [...plain, subtle], visibleEdge, step),
  } satisfies Record<string, Oklch>;
};

const write = (color: Oklch) => `oklch(${color.map((part) => Number(part.toFixed(4))).join(" ")})`;

export function defineTheme({
  accent,
  ground: groundHex = "#f7f8fa",
  ink: inkHex = "#14181f",
  radius,
  fonts = {},
}: ThemeOptions): Theme {
  const ground = parseHex(groundHex);
  const ink = parseHex(inkHex);
  if (ground[0] < lowestGround)
    throw new Error(
      `The ground ${groundHex} is too dark for light mode. Use one with an OKLCH lightness of at least ${lowestGround}.`,
    );

  const exact = typeof accent !== "string";
  const given = exact ? accent : { light: accent, dark: accent };
  const light = colorsOf("light", parseHex(given.light), exact, ground, ink);
  const dark = colorsOf("dark", parseHex(given.dark), exact, ground, ink);
  if (contrast(ink, light["bg-pressed"]) < 7)
    throw new Error(
      `The ink ${inkHex} is too light to read on the ground ${groundHex}. Use one with a contrast of at least 7:1.`,
    );

  if (contrast(dark["accent-fg"], dark["accent-border"]) < readableText)
    throw new Error(
      `The accent ${given.dark} is too dark for dark mode. Use a lighter one, or give one accent for both modes and its dark color is worked out.`,
    );

  const notes: string[] = [];
  for (const [mode, colors] of Object.entries({ light, dark }) as [Mode, typeof light][])
    if (colors["accent-border"][0] !== colors["accent-bg"][0])
      notes.push(
        `The accent ${given[mode]} is hard to see on the ${mode} background, so edges, lines and focus rings use ${write(colors["accent-border"])}.`,
      );
  const [, chroma, hue] = parseHex(given.light);
  if (chroma > 0.12 && hue > 10 && hue < 40)
    notes.push(
      `The accent ${given.light} is red, the color of danger, so a main button looks like one that deletes. Give such buttons clear labels.`,
    );

  const exactly = new Map([given.light, given.dark].map((hex) => [write(parseHex(hex)), hex]));
  const declare = (lights: typeof light, darks: typeof dark) =>
    (Object.keys(lights) as (keyof typeof light)[]).map((name) => {
      const [first, second] = [lights[name], darks[name]].map((color) => {
        const value = write(color);
        return name === "accent-bg" ? (exactly.get(value) ?? value) : value;
      });
      return `--culmen-color-${name}: light-dark(${first}, ${second});`;
    });
  const lines = declare(light, dark);
  const standard = new Set(lines);
  const more = declare(
    colorsOf("light", parseHex(given.light), exact, ground, ink, moreLimits),
    colorsOf("dark", parseHex(given.dark), exact, ground, ink, moreLimits),
  ).filter((line) => !standard.has(line));
  if (radius) lines.push(`--culmen-radius-control: ${radii[radius]};`);
  for (const [kind, family] of Object.entries(fonts)) {
    if (/[;{}<>]/.test(family)) throw new Error(`"${family}" is not a list of font families.`);
    lines.push(`--culmen-font-family-${kind}: ${family};`);
  }
  return {
    css: `.culmen {\n${lines.map((line) => `  ${line}\n`).join("")}}\n${moreContrast(more)}`,
    notes,
  };
}
