export type Oklch = readonly [lightness: number, chroma: number, hue: number];
type Rgb = readonly [red: number, green: number, blue: number];

const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

export const parseHex = (hex: string): Oklch => {
  const digits = /^#([0-9a-f]{6})$/i.exec(hex)?.[1];
  if (!digits) throw new Error(`"${hex}" is not a color in the form #0f766e.`);
  const channel = (at: number) => toLinear(parseInt(digits.slice(at, at + 2), 16) / 255);
  const [r, g, b] = [channel(0), channel(2), channel(4)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const greenRed = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const blueYellow = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(greenRed, blueYellow),
    ((Math.atan2(blueYellow, greenRed) * 180) / Math.PI + 360) % 360,
  ];
};

const toRgb = ([lightness, chroma, hue]: Oklch): Rgb => {
  const greenRed = chroma * Math.cos((hue * Math.PI) / 180);
  const blueYellow = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * greenRed + 0.2158037573 * blueYellow) ** 3;
  const m = (lightness - 0.1055613458 * greenRed - 0.0638541728 * blueYellow) ** 3;
  const s = (lightness - 0.0894841775 * greenRed - 1.291485548 * blueYellow) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};

const isDisplayable = (color: Oklch) =>
  toRgb(color).every((channel) => channel > -0.0005 && channel < 1.0005);

export const displayable = ([lightness, chroma, hue]: Oklch): Oklch => {
  let fitted = chroma;
  while (fitted > 0 && !isDisplayable([lightness, fitted, hue]))
    fitted = Math.max(0, fitted - 0.002);
  return [lightness, fitted, hue];
};

const within = (channel: number) => Math.min(1, Math.max(0, channel));

const luminance = (color: Oklch) => {
  const [r, g, b] = toRgb(color);
  return 0.2126 * within(r) + 0.7152 * within(g) + 0.0722 * within(b);
};

export const contrast = (one: Oklch, other: Oklch) => {
  const [first, second] = [luminance(one), luminance(other)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
};
