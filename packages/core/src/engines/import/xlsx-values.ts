export type ShownAs =
  | { kind: "number"; width: number; percents: number }
  | { kind: "day" | "time" | "dayTime" | "elapsed" | "fromValue" };

const plain: ShownAs = { kind: "number", width: 0, percents: 0 };
const percent: ShownAs = { kind: "number", width: 0, percents: 1 };
const day: ShownAs = { kind: "day" };
const time: ShownAs = { kind: "time" };
const dayTime: ShownAs = { kind: "dayTime" };
const elapsed: ShownAs = { kind: "elapsed" };
const fromValue: ShownAs = { kind: "fromValue" };

const knownFormats: readonly (readonly [ids: readonly number[], shown: ShownAs])[] = [
  [[9, 10], percent],
  [[14, 15, 16, 17, 27, 28, 29, 30, 31, 36, 50, 51, 54, 57, 58], day],
  [[18, 19, 20, 21, 32, 33, 45, 47], time],
  [[22], dayTime],
  [[46], elapsed],
  [[34, 35, 52, 53, 55, 56], fromValue],
];

const knownFormat = new Map(
  knownFormats.flatMap(([ids, shown]) => ids.map((id) => [id, shown] as const)),
);

export const longestCode = 255;

export const shownByCode = (code: string): ShownAs => {
  const [first = ""] = code.replaceAll(/"[^"]*"|[\\_*]./gs, " ").split(";");
  const shape = first.replaceAll(/\[[^\]]*\]/g, " ");
  const zeros = /^[-0 ]*$/.test(shape) ? shape.split("0").length - 1 : 0;
  if (zeros > 1) return { kind: "number", width: zeros, percents: 0 };
  const isElapsed = /\[(?:h+|m+|s+)\]/i.test(first);
  const letters = first
    .replaceAll(/\[(h+|m+|s+)\]/gi, "$1")
    .replaceAll(/\[[^\]]*\]|general|E[+-]/gi, " ")
    .replaceAll(/AM\/PM|A\/P|上午\/下午/gi, "h")
    .toLowerCase();
  const tokens = letters.match(/y+|m+|d+|h+|s+|[geb]+/g) ?? [];
  let hasDay = false;
  let hasTime = false;
  for (const [index, token] of tokens.entries()) {
    const isMinutes =
      token.startsWith("m") && (tokens[index - 1]?.[0] === "h" || tokens[index + 1]?.[0] === "s");
    if (isMinutes || /^[hs]/.test(token) || (isElapsed && token.startsWith("m"))) hasTime = true;
    else hasDay = true;
  }
  if (hasDay) return hasTime ? dayTime : day;
  if (hasTime) return isElapsed ? elapsed : time;
  const percents = shape.split("%").length - 1;
  return percents === 0 ? plain : { kind: "number", width: 0, percents };
};

export const shownById = (id: number, codes: ReadonlyMap<number, string>): ShownAs => {
  const code = codes.get(id);
  return code === undefined ? (knownFormat.get(id) ?? plain) : shownByCode(code);
};

const numberParts = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d{1,5}))?$/i;

const mostDigits = 15;
const largestExponent = 400;
const longestNumber = 400;

export interface ExactNumber {
  text: string;
  isRounded: boolean;
}

const withoutLastZeros = (digits: string) => {
  let end = digits.length;
  while (digits[end - 1] === "0") end -= 1;
  return digits.slice(0, end);
};

export const readNumber = (raw: string, percents = 0): ExactNumber | undefined => {
  const match = raw.length > longestNumber ? null : numberParts.exec(raw);
  if (!match) return undefined;
  const [, sign, whole = "", fraction = "", power = "0"] = match;
  const exponent = Number(power);
  if (whole + fraction === "" || Math.abs(exponent) > largestExponent) return undefined;
  const all = whole + fraction;
  const significant = all.replace(/^0+/, "");
  const digits = withoutLastZeros(significant);
  const signs = "%".repeat(percents);
  if (digits === "") return { text: `0${signs}`, isRounded: false };
  const point = whole.length + exponent - (all.length - significant.length);
  if (digits.length > mostDigits && point <= mostDigits)
    return readNumber(Number(raw).toPrecision(mostDigits), percents);
  const place = point + percents * 2;
  const size =
    place <= 0
      ? `0.${"0".repeat(-place)}${digits}`
      : place >= digits.length
        ? digits.padEnd(place, "0")
        : `${digits.slice(0, place)}.${digits.slice(place)}`;
  return { text: `${sign === "-" ? "-" : ""}${size}${signs}`, isRounded: point > mostDigits };
};

export const withZeros = (text: string, width: number): string =>
  /^-?\d+$/.test(text) ? text.replace(/\d+/, (digits) => digits.padStart(width, "0")) : text;

const dayLength = 86_400_000;
const falseLeapDay = 60;
const lastDay1900 = 2_958_465;
const lastDay1904 = 2_957_003;

const readDay = (days: number, is1904: boolean): string | undefined => {
  if (is1904 ? days > lastDay1904 : days < 1 || days === falseLeapDay || days > lastDay1900)
    return undefined;
  const start = is1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, days < falseLeapDay ? 31 : 30);
  return new Date(start + days * dayLength).toISOString().slice(0, 10);
};

const readClock = (milliseconds: number): string => {
  const hours = Math.floor(milliseconds / 3_600_000);
  const rest = new Date(milliseconds % 3_600_000).toISOString().slice(14, 23);
  return `${String(hours).padStart(2, "0")}:${rest.replace(/\.000$/, "")}`;
};

export const readSerial = (
  serial: number,
  kind: Exclude<ShownAs["kind"], "number">,
  is1904: boolean,
): string | undefined => {
  const whole = Math.round(serial * dayLength);
  if (!Number.isSafeInteger(whole) || whole < 0) return undefined;
  const days = Math.floor(whole / dayLength);
  const clock = whole % dayLength;
  if (kind === "elapsed") return readClock(whole);
  if (kind === "time" || (kind === "fromValue" && days === 0)) return readClock(clock);
  const found = readDay(days, is1904);
  if (found === undefined || kind === "day" || (kind === "fromValue" && clock === 0)) return found;
  return `${found}T${readClock(clock)}`;
};

const isoDate =
  /^(\d{4}-\d{2}-\d{2})(?:T(\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?))?$/;

export const readIsoDate = (raw: string, kind: ShownAs["kind"]): string | undefined => {
  if (/^\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?$/.test(raw))
    return Number.isNaN(Date.parse(`2000-01-01T${raw}`)) ? undefined : raw;
  const match = isoDate.exec(raw);
  if (!match || Number.isNaN(Date.parse(raw))) return undefined;
  const midnight = Date.parse(match[1]!);
  if (Number.isNaN(midnight) || new Date(midnight).toISOString().slice(0, 10) !== match[1])
    return undefined;
  return kind === "day" ? match[1] : raw;
};
