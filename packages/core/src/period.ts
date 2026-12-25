import { dateFormat } from "./date-format.ts";

export const periodUnits = ["month", "quarter", "year"] as const;

export type PeriodUnit = (typeof periodUnits)[number];

const patterns: Record<PeriodUnit, RegExp> = {
  month: /^\d{4}-(?:0[1-9]|1[0-2])$/,
  quarter: /^\d{4}-Q[1-4]$/,
  year: /^\d{4}$/,
};

const partsInYear: Record<PeriodUnit, number> = { month: 12, quarter: 4, year: 1 };

const lastYear = 9999;

const two = (value: number) => String(value).padStart(2, "0");

const isDate = (text: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toJSON()?.slice(0, 10) === text;

const write = (year: number, part: number, unit: PeriodUnit) => {
  const start = String(year).padStart(4, "0");
  if (unit === "year") return start;
  return unit === "month" ? `${start}-${two(part)}` : `${start}-Q${part}`;
};

const unitOf = (value: string) => periodUnits.find((unit) => patterns[unit].test(value));

const partOf = (value: string) => Number(value.slice(5).replace("Q", "")) || 1;

export const isPeriod = (value: string, unit: PeriodUnit): boolean => patterns[unit].test(value);

export const periodOf = (date: string, unit: PeriodUnit): string => {
  const month = Number(date.slice(5, 7));
  return write(Number(date.slice(0, 4)), unit === "quarter" ? Math.ceil(month / 3) : month, unit);
};

export const shiftPeriod = (value: string, by: number): string => {
  const unit = unitOf(value);
  if (!unit) return value;
  const parts = partsInYear[unit];
  const place = Number(value.slice(0, 4)) * parts + partOf(value) - 1 + by;
  const kept = Math.min(Math.max(place, 0), lastYear * parts + parts - 1);
  return write(Math.floor(kept / parts), (kept % parts) + 1, unit);
};

export const periodRange = (value: string): readonly [start: string, end: string] | undefined => {
  const unit = unitOf(value);
  if (!unit) return undefined;
  const months = 12 / partsInYear[unit];
  const last = partOf(value) * months;
  const end = new Date(`${value.slice(0, 4)}-${two(last)}-01T00:00:00Z`);
  end.setUTCMonth(last, 0);
  return [
    `${value.slice(0, 4)}-${two(last - months + 1)}-01`,
    `${value.slice(0, 4)}-${two(last)}-${two(end.getUTCDate())}`,
  ];
};

const plain = (text: string, locale: string | undefined) =>
  text
    .normalize("NFKC")
    .toLocaleLowerCase(locale)
    .replaceAll(/[\s.,]/g, "");

const readMonthName = (text: string, year: string, locale: string | undefined) => {
  const typed = plain(text, locale);
  const name = plain(text.replace(year, ""), locale);
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(`${year}-${two(index + 1)}-01T00:00:00Z`);
    const format = (options: Intl.DateTimeFormatOptions) =>
      plain(
        dateFormat(locale, {
          ...options,
          calendar: "gregory",
          numberingSystem: "latn",
          timeZone: "UTC",
        }).format(date),
        locale,
      );
    return {
      whole: (["long", "short"] as const).map((month) => format({ month, year: "numeric" })),
      names: (["long", "short"] as const).map((month) => format({ month })),
    };
  });
  const same = months.findIndex(
    ({ whole, names }) => whole.includes(typed) || names.includes(name),
  );
  if (same >= 0) return same + 1;
  const alike = months.flatMap(({ names }, index) =>
    name.length > 2 && names[0]!.startsWith(name) ? index + 1 : [],
  );
  return alike.length === 1 ? alike[0] : undefined;
};

const readMonth = (text: string, locale: string | undefined) => {
  const yearFirst = /^(\d{4}) ?[-/. ] ?(\d{1,2})$/.exec(text);
  const yearLast = /^(\d{1,2}) ?[-/. ] ?(\d{4})$/.exec(text);
  const year = yearFirst?.[1] ?? yearLast?.[2] ?? /(?<!\d)\d{4}(?!\d)/.exec(text)?.[0];
  if (year === undefined) return undefined;
  const month = yearFirst?.[2] ?? yearLast?.[1] ?? readMonthName(text, year, locale);
  return month === undefined ? undefined : write(Number(year), Number(month), "month");
};

const readQuarter = (text: string) => {
  const found =
    /^(?<year>\d{4})[-/ ]?Q(?<quarter>[1-4])$/i.exec(text) ??
    /^Q(?<quarter>[1-4])[-/ ]?(?<year>\d{4})$/i.exec(text);
  return found?.groups && `${found.groups["year"]}-Q${found.groups["quarter"]}`;
};

export const readPeriod = (text: string, unit: PeriodUnit, locale?: string): string | undefined => {
  const typed = text.normalize("NFKC").trim().replaceAll(/\s+/g, " ");
  if (isDate(typed)) return periodOf(typed, unit);
  const read =
    unit === "month" ? readMonth(typed, locale) : unit === "quarter" ? readQuarter(typed) : typed;
  return read !== undefined && isPeriod(read, unit) ? read : undefined;
};
