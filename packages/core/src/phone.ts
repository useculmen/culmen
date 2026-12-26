import type { Choice } from "./choices.ts";
import type { phoneFieldMessages } from "./messages/phone-field.ts";
import type { TranslateGroup } from "./translate.ts";

interface PhoneFormatter {
  input(text: string): string;
  getNumber():
    | {
        number: string;
        country?: string;
        formatNational(options: { nationalPrefix: boolean }): string;
      }
    | undefined;
}

export interface PhoneNumbers {
  AsYouType: new (country?: never) => PhoneFormatter;
  getCountries(): readonly string[];
  getCountryCallingCode(country: string): string;
  validatePhoneNumberLength(text: string, country?: never): string | undefined;
}

export type PhoneNumbersLoader = () => Promise<PhoneNumbers>;

export type PhoneProblem = "too-short" | "too-long" | "not-a-number" | "unknown-country";

export interface PhoneReading {
  text: string;
  value: string;
  country: string | null;
  problem: PhoneProblem | null;
}

const mainCountries: Readonly<Record<string, string>> = {
  "1": "US",
  "7": "RU",
  "39": "IT",
  "44": "GB",
  "47": "NO",
  "61": "AU",
  "212": "MA",
  "262": "RE",
  "290": "SH",
  "358": "FI",
  "590": "GP",
  "599": "CW",
};

const formatAs = (numbers: PhoneNumbers, text: string, country: string | undefined) => {
  const formatter = new numbers.AsYouType(country as never);
  return { formatted: formatter.input(text), number: formatter.getNumber() };
};

const known = new WeakMap<PhoneNumbers["getCountries"], ReadonlyMap<string, string>>();

const codesOf = (numbers: PhoneNumbers) => {
  const kept = known.get(numbers.getCountries);
  if (kept) return kept;
  const codes = new Map(
    numbers
      .getCountries()
      .map((country) => [country, numbers.getCountryCallingCode(country)] as const),
  );
  known.set(numbers.getCountries, codes);
  return codes;
};

export const callingCode = (numbers: PhoneNumbers, country: string | null): string | undefined =>
  country === null ? undefined : codesOf(numbers).get(country);

const countryOf = (numbers: PhoneNumbers, dialed: string, preferred: string | null) => {
  const codes = codesOf(numbers);
  const hasCode = (country: string) => dialed.startsWith(`+${codes.get(country)}`);
  if (preferred !== null && codes.has(preferred) && hasCode(preferred)) return preferred;
  const found = [...codes.keys()].find(hasCode);
  return found === undefined ? null : (mainCountries[codes.get(found)!] ?? found);
};

const dialable = /^[\s(]*\+?[\p{Nd}\s().,\-/\u2010-\u2015\u2212\u30FC]*$/u;

const digitsOf = (text: string) => text.replaceAll(/\P{Nd}/gu, "");

const readDigits = (numbers: PhoneNumbers, text: string) => {
  const plain = text
    .normalize("NFKC")
    .replaceAll(/\p{Cf}/gu, "")
    .replace(/^\s*tel:/i, "");
  if (plain.trim() === "") return "";
  const digits = digitsOf(plain);
  if (!dialable.test(plain)) return undefined;
  if (plain.includes("+")) return `+${digits}`;
  if (digits === "") return undefined;
  const abroad = `+${digits.slice(2)}`;
  return digits.startsWith("00") && countryOf(numbers, abroad, null) !== null ? abroad : digits;
};

const problems: Readonly<Record<string, PhoneProblem>> = {
  TOO_SHORT: "too-short",
  INVALID_LENGTH: "too-short",
  TOO_LONG: "too-long",
  INVALID_COUNTRY: "unknown-country",
};

export function readPhone(
  numbers: PhoneNumbers,
  text: string,
  country: string | null,
): PhoneReading {
  const dialed = readDigits(numbers, text);
  if (dialed === undefined) return { text, value: "", country, problem: "not-a-number" };
  if (dialed === "") return { text: "", value: "", country, problem: null };
  const home = callingCode(numbers, country) === undefined ? undefined : country!;
  try {
    const { formatted, number } = formatAs(numbers, dialed, home);
    const isInternational = dialed.startsWith("+");
    const found = isInternational
      ? (number?.country ?? countryOf(numbers, dialed, country))
      : (home ?? null);
    const shown = {
      text: digitsOf(formatted).length === digitsOf(dialed).length ? formatted : text,
      country: found,
    };
    if (dialed.startsWith("00") || (found === null && !number))
      return { ...shown, value: "", problem: "unknown-country" };
    const problem = number
      ? numbers.validatePhoneNumberLength(number.number)
      : numbers.validatePhoneNumberLength(dialed, home as never);
    return {
      ...shown,
      value: number?.number ?? "",
      problem: problem === undefined ? null : (problems[problem] ?? "not-a-number"),
    };
  } catch {
    return { text, value: "", country, problem: "too-short" };
  }
}

export function readHeld(
  numbers: PhoneNumbers,
  text: string,
  held: string,
  country: string | null,
): PhoneReading {
  const read = readPhone(numbers, text, country);
  const isUntouched =
    read.value === "" && held !== "" && text === readPhone(numbers, held, country).text;
  return isUntouched ? { ...read, value: held } : read;
}

export function showPhone(
  numbers: PhoneNumbers,
  value: string,
  country: string | null,
): Pick<PhoneReading, "text" | "country"> {
  const read = readPhone(numbers, value, country);
  if (read.country === null || read.value === "") return { text: read.text, country };
  try {
    const { number } = formatAs(numbers, read.value, read.country);
    const national = number?.formatNational({ nationalPrefix: false }) ?? "";
    const again = readPhone(numbers, national, read.country);
    const isSame = again.value === read.value;
    const grouped = read.problem === null ? national : again.text;
    return { text: isSame ? grouped : read.text, country: read.country };
  } catch {
    return { text: read.text, country: read.country };
  }
}

export function phoneTextIn(numbers: PhoneNumbers, value: string, country: string | null): string {
  const read = readPhone(numbers, value, country);
  const { text } = showPhone(numbers, value, country);
  return readPhone(numbers, text, country).value === read.value ? text : read.text;
}

export function tidyPhone(numbers: PhoneNumbers, text: string, country: string | null): string {
  const read = readPhone(numbers, text, country);
  if (read.value === "" || read.problem !== null) return read.text;
  return read.text.startsWith("+")
    ? readPhone(numbers, read.value, null).text
    : phoneTextIn(numbers, read.value, country);
}

export function movePhone(numbers: PhoneNumbers, text: string, to: string): string {
  const dialed = readDigits(numbers, text);
  if (!dialed?.startsWith("+")) return tidyPhone(numbers, text, to);
  const code = callingCode(numbers, countryOf(numbers, dialed, null));
  const digits = dialed.slice(1);
  const isUnfinishedCode = code === undefined && digits.length < 4;
  return tidyPhone(numbers, isUnfinishedCode ? "" : digits.slice(code?.length ?? 0), to);
}

const names = new Map<string, Intl.DisplayNames>();

const namesFor = (locale: string | undefined, style: "long" | "short") => {
  const key = `${locale} ${style}`;
  const kept = names.get(key) ?? new Intl.DisplayNames(locale, { type: "region", style });
  names.set(key, kept);
  return kept;
};

export const countryName = (country: string, locale: string | undefined): string =>
  (/^[A-Z]{2}$/.test(country) && namesFor(locale, "long").of(country)) || country;

export function phoneCountries(
  numbers: PhoneNumbers,
  locale: string | undefined,
  only?: readonly string[],
): Choice[] {
  const { compare } = new Intl.Collator(locale);
  return Array.from(codesOf(numbers), ([value, code]) => ({
    value,
    label: countryName(value, locale),
    keywords: [`+${code}`, value, namesFor(locale, "short").of(value) ?? value],
  }))
    .filter(({ value }) => only?.includes(value) ?? true)
    .toSorted((one, other) => compare(one.label, other.label));
}

const folded = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const countryScore = (
  { value, label, keywords = [] }: { value: string; label: string; keywords?: string[] },
  query: string,
): number => {
  const sought = folded(query.trim());
  if (!sought) return 1;
  if (/^\+?\d+$/.test(sought)) {
    const code = keywords[0]?.slice(1) ?? "";
    const digits = sought.replace("+", "");
    if (!code.startsWith(digits)) return 0;
    if (code !== digits) return 1;
    return mainCountries[code] === value ? 3 : 2;
  }
  const name = folded(label);
  if (keywords.some((word) => folded(word) === sought)) return 4;
  if (name.startsWith(sought)) return 3;
  if (name.split(/[^\p{L}]+/u).some((word) => word.startsWith(sought))) return 2;
  return name.includes(sought) ? 1 : 0;
};

export const phoneProblemText = (
  { problem, country }: Pick<PhoneReading, "problem" | "country">,
  t: TranslateGroup<typeof phoneFieldMessages>,
  locale: string | undefined,
): string | undefined => {
  if (problem === null) return undefined;
  if (problem === "not-a-number") return t("phoneField.notNumber");
  if (problem === "unknown-country") return t("phoneField.noCountry");
  const isShort = problem === "too-short";
  if (country === null) return t(isShort ? "phoneField.tooShort" : "phoneField.tooLong");
  return t(isShort ? "phoneField.tooShortFor" : "phoneField.tooLongFor", {
    country: countryName(country, locale),
  });
};
