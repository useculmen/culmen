import { expect, test } from "vitest";
import {
  isPeriod,
  periodOf,
  periodRange,
  periodUnits,
  readPeriod,
  shiftPeriod,
  type PeriodUnit,
} from "./period.ts";

const units = (value: string): PeriodUnit[] => periodUnits.filter((unit) => isPeriod(value, unit));

test.each([
  ["2026-12", "month", "en-US", "2026-12"],
  ["12/2026", "month", "en-US", "2026-12"],
  ["3/2026", "month", "en-US", "2026-03"],
  ["12.2026", "month", "de-DE", "2026-12"],
  ["Dec 2026", "month", "en-US", "2026-12"],
  ["Dec. 2026", "month", "en-US", "2026-12"],
  ["Sept 2026", "month", "en-US", "2026-09"],
  ["2026 december", "month", "en-US", "2026-12"],
  ["  December   2026 ", "month", "en-US", "2026-12"],
  ["Dez 2026", "month", "de-DE", "2026-12"],
  ["Dez. 2026", "month", "de-DE", "2026-12"],
  ["Dezember 2026", "month", "de-DE", "2026-12"],
  ["März 2026", "month", "de-DE", "2026-03"],
  ["diciembre de 2026", "month", "es-ES", "2026-12"],
  ["2026年12月", "month", "ja-JP", "2026-12"],
  ["2026年1月", "month", "ja-JP", "2026-01"],
  ["2026-12-24", "month", "en-US", "2026-12"],
  ["2026-Q4", "quarter", "en-US", "2026-Q4"],
  ["Q4 2026", "quarter", "en-US", "2026-Q4"],
  ["2026 Q4", "quarter", "de-DE", "2026-Q4"],
  ["q4 2026", "quarter", "de-DE", "2026-Q4"],
  ["2026-05-01", "quarter", "en-US", "2026-Q2"],
  ["2026", "year", "en-US", "2026"],
  ["2026-12-24", "year", "de-DE", "2026"],
] as const)("reads %j as a %s in %s", (text, unit, locale, value) => {
  expect(readPeriod(text, unit, locale)).toBe(value);
});

test.each([
  ["13/2026", "month"],
  ["0/2026", "month"],
  ["2026", "month"],
  ["12/26", "month"],
  ["Ju 2026", "month"],
  ["Dezember 2026", "month"],
  ["someday", "month"],
  ["2026-02-30", "month"],
  ["Q5 2026", "quarter"],
  ["12/2026", "quarter"],
  ["26", "year"],
  ["2026-12", "year"],
  ["", "year"],
] as const)("refuses %j as a %s", (text, unit) => {
  expect(readPeriod(text, unit, "en-US")).toBe(undefined);
});

test("reads back every month the way each language writes it", () => {
  for (const locale of ["en-US", "de-DE", "fr-FR", "pl-PL", "ru-RU", "ko-KR", "vi-VN", "pt-BR"])
    for (const month of ["long", "short"] as const) {
      const format = new Intl.DateTimeFormat(locale, { month, year: "numeric", timeZone: "UTC" });
      for (let part = 1; part <= 12; part += 1) {
        const value = `2026-${String(part).padStart(2, "0")}`;
        const text = format.format(new Date(`${value}-01T00:00:00Z`));
        expect([text, readPeriod(text, "month", locale)]).toEqual([text, value]);
      }
    }
});

test("knows the values of each unit", () => {
  expect(["2026-12", "2026-Q4", "2026", "2026-13", "2026-Q5", "26"].map(units)).toEqual([
    ["month"],
    ["quarter"],
    ["year"],
    [],
    [],
    [],
  ]);
});

test("finds the period a date lies in", () => {
  expect(periodUnits.map((unit) => periodOf("2026-08-31", unit))).toEqual([
    "2026-08",
    "2026-Q3",
    "2026",
  ]);
});

test("shifts over the end of a year in both directions", () => {
  expect(shiftPeriod("2026-12", 1)).toBe("2027-01");
  expect(shiftPeriod("2026-01", -13)).toBe("2024-12");
  expect(shiftPeriod("2026-Q4", 1)).toBe("2027-Q1");
  expect(shiftPeriod("2026-Q1", -1)).toBe("2025-Q4");
  expect(shiftPeriod("2026", -12)).toBe("2014");
  expect(shiftPeriod("9999-12", 1)).toBe("9999-12");
});

test("gives the first and the last day", () => {
  expect(periodRange("2028-02")).toEqual(["2028-02-01", "2028-02-29"]);
  expect(periodRange("2027-02")).toEqual(["2027-02-01", "2027-02-28"]);
  expect(periodRange("2026-Q4")).toEqual(["2026-10-01", "2026-12-31"]);
  expect(periodRange("2026")).toEqual(["2026-01-01", "2026-12-31"]);
  expect(periodRange("2026-13")).toBe(undefined);
});
