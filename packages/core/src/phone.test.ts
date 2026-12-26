import * as max from "libphonenumber-js/max";
import * as min from "libphonenumber-js/min";
import * as mobile from "libphonenumber-js/mobile";
import examples from "libphonenumber-js/mobile/examples";
import { expect, test } from "vitest";
import {
  callingCode,
  movePhone,
  countryScore,
  phoneCountries,
  readPhone,
  showPhone,
  tidyPhone,
  type PhoneNumbers,
} from "./phone.ts";

const builds: Record<string, PhoneNumbers> = { min, mobile, max };

const mobiles = Object.entries(examples).map(
  ([country, national]) => [country, `+${callingCode(min, country)}${national}`] as const,
);

test.each(Object.entries(builds))("reads a number with the %s build", (_, numbers) => {
  expect(readPhone(numbers, "4155552671", "US")).toEqual({
    text: "(415) 555-2671",
    value: "+14155552671",
    country: "US",
    problem: null,
  });
});

test.each([
  ["+44 20 7946 0958", "US", "+44 20 7946 0958", "+442079460958", "GB", null],
  ["0044 2079460958", "US", "+44 20 7946 0958", "+442079460958", "GB", null],
  ["tel:+44-20-7946-0958", "US", "+44 20 7946 0958", "+442079460958", "GB", null],
  ["\u202A+44 20 7946\u00A00958\u202C", null, "+44 20 7946 0958", "+442079460958", "GB", null],
  ["(+44) 20 7946 0958", null, "+44 20 7946 0958", "+442079460958", "GB", null],
  ["+44", "US", "+44", "", "GB", "too-short"],
  ["+1", "GB", "+1", "", "US", "too-short"],
  ["+1", "CA", "+1", "", "CA", "too-short"],
  ["+1 416 555 0123", "US", "+1 416 555 0123", "+14165550123", "CA", null],
  ["+", "GB", "+", "", null, "unknown-country"],
  ["+4", "GB", "+4", "", null, "unknown-country"],
  ["+999 123", "GB", "+999123", "", null, "unknown-country"],
  ["+800 1234 5678", "GB", "+800 1234 5678", "+80012345678", null, null],
  ["00", "GB", "00", "", "GB", "unknown-country"],
  ["020", "GB", "020", "+4420", "GB", "too-short"],
  ["41555526711", "US", "41555526711", "+141555526711", "US", "too-long"],
  ["020 7946 0958", null, "02079460958", "", null, "unknown-country"],
  ["020 7946 0958", "XX", "02079460958", "", null, "unknown-country"],
  ["٤١٥٥٥٥٢٦٧١", "US", "(415) 555-2671", "+14155552671", "US", null],
  ["４１５５５５２６７１", "US", "(415) 555-2671", "+14155552671", "US", null],
  ["1-800-FLOWERS", "US", "1-800-FLOWERS", "", "US", "not-a-number"],
  ["415 555 2671 ext 12", "US", "415 555 2671 ext 12", "", "US", "not-a-number"],
  ["415+5552671", "US", "415+5552671", "", "US", "not-a-number"],
  ["-", "US", "-", "", "US", "not-a-number"],
  ["  ", "US", "", "", "US", null],
] as const)("reads %j in %s", (typed, country, text, value, found, problem) => {
  expect(readPhone(min, typed, country)).toEqual({ text, value, country: found, problem });
});

test("reads any two digits in every country", () => {
  for (const country of min.getCountries()) {
    for (let digits = 0; digits < 100; digits += 1) {
      const text = String(digits).padStart(2, "0");
      const read = readPhone(min, text, country);
      expect([country, text, read.value === "" || read.problem !== null]).toEqual([
        country,
        text,
        true,
      ]);
      showPhone(min, text, country);
    }
  }
  expect(readPhone(min, "02", "WS")).toEqual({
    text: "02",
    value: "",
    country: "WS",
    problem: "too-short",
  });
}, 60_000);

test.each([
  ["061234567", "FR", "+3361234567"],
  ["8495123456", "RU", "+7495123456"],
  ["1415555267", "US", "+1415555267"],
])("checks the length of %s in %s without the national prefix", (typed, country, value) => {
  expect(readPhone(min, typed, country)).toMatchObject({ value, problem: "too-short" });
});

test("shows a value as people write it in its country, and reads it back", () => {
  expect(showPhone(min, "+14155552671", null)).toEqual({ text: "(415) 555-2671", country: "US" });
  expect(showPhone(min, "+442079460958", "US")).toEqual({ text: "020 7946 0958", country: "GB" });
  expect(showPhone(min, "+919876543210", null)).toEqual({ text: "98765 43210", country: "IN" });
  expect(showPhone(min, "+1415555", null)).toEqual({ text: "(415) 555", country: "US" });
  expect(showPhone(min, "", "US")).toEqual({ text: "", country: "US" });
  expect(mobiles.length).toBeGreaterThan(200);
  for (const [country, value] of mobiles) {
    const shown = showPhone(min, value, country);
    expect([shown.text, readPhone(min, shown.text, shown.country)]).toEqual([
      shown.text,
      expect.objectContaining({ value, problem: null }),
    ]);
  }
});

test("typing key by key gives the same value as reading the whole number", () => {
  for (const [country, value] of mobiles) {
    const typed = [...value].reduce((text, key) => readPhone(min, text + key, "US").text, "");
    expect([country, readPhone(min, typed, "US").value]).toEqual([country, value]);
  }
});

test("tidies a finished number and leaves an unfinished one", () => {
  expect(tidyPhone(min, "2079460958", "GB")).toBe("020 7946 0958");
  expect(tidyPhone(min, "1 415 555 2671", "US")).toBe("(415) 555-2671");
  expect(tidyPhone(min, "+44 (0)20 7946 0958", "US")).toBe("+44 20 7946 0958");
  expect(tidyPhone(min, "415 555", "US")).toBe("(415) 555");
  expect(tidyPhone(min, "call me", "US")).toBe("call me");
});

test("keeps the digits when a person picks another country", () => {
  expect(movePhone(min, "020 7946 0958", "GB")).toBe("020 7946 0958");
  expect(movePhone(min, "(139) 123-45678", "CN")).toBe("139 1234 5678");
  expect(movePhone(min, "+1 415 555 2671", "GB")).toBe("4155552671");
  expect(movePhone(min, "+4", "GB")).toBe("");
  expect(movePhone(min, "+44", "US")).toBe("");
  expect(movePhone(min, "+999 123", "US")).toBe("(999) 123");
  expect(movePhone(min, "call me", "US")).toBe("call me");
});

test("lists countries by name, with the words that find them", () => {
  const all = phoneCountries(min, "en");
  expect(all.length).toBe(min.getCountries().length);
  expect(all.find(({ value }) => value === "GB")).toEqual({
    value: "GB",
    label: "United Kingdom",
    keywords: ["+44", "GB", "UK"],
  });
  expect(phoneCountries(min, "de", ["US", "DE", "AT"]).map(({ label }) => label)).toEqual([
    "Deutschland",
    "Österreich",
    "Vereinigte Staaten",
  ]);
});

test("a calling code that countries share first stands for the one with most people", () => {
  const shared = Map.groupBy(min.getCountries(), (country) => min.getCountryCallingCode(country));
  const firsts = [...shared]
    .filter(([, countries]) => countries.length > 1)
    .map(([code]) => readPhone(min, `+${code}`, null).country);
  expect(firsts.toSorted()).toEqual(
    ["AU", "CW", "FI", "GB", "GP", "IT", "MA", "NO", "RE", "RU", "SH", "US"].toSorted(),
  );
});

test.each([
  ["us", "US"],
  ["uk", "GB"],
  ["ger", "DE"],
  ["1", "US"],
  ["+44", "GB"],
  ["44", "GB"],
  ["aland", "AX"],
  ["kingdom", "GB"],
  ["49", "DE"],
])("a search for %s finds %s first", (query, first) => {
  const [best] = phoneCountries(min, "en").toSorted(
    (one, other) => countryScore(other, query) - countryScore(one, query),
  );
  expect(best?.value).toBe(first);
});

const found = (query: string) =>
  phoneCountries(min, "en")
    .filter((country) => countryScore(country, query) > 0)
    .map(({ value }) => value);

test("a search leaves out countries that do not match", () => {
  expect(found("ger")).toEqual(["DZ", "DE", "NE", "NG"]);
  expect(found("zzz")).toEqual([]);
  expect(found("")).toHaveLength(min.getCountries().length);
});
