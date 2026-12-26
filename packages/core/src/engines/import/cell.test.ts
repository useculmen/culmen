import { expect, test } from "vitest";
import { guessFormat, matchColumns, readCell, type ImportField } from "./index.ts";
import { looksLikeData } from "./table.ts";

const number: ImportField = { name: "n", label: "N", type: "number" };
const date: ImportField = { name: "d", label: "D", type: "date" };
const time: ImportField = { name: "t", label: "T", type: "date-time" };
const text: ImportField = { name: "s", label: "S", type: "text" };

const clear = { isAmbiguous: false };

test.each(["0012", " padded ", "1,234", "01/02/2026", "=HYPERLINK(1)", "+1-555-0134", "-", "٣"])(
  "text %j stays as it is",
  (given) => {
    expect(readCell(text, given)).toEqual({ value: given });
  },
);

test("only the quote before a formula character is taken off", () => {
  expect(readCell(text, "'=1+1")).toEqual({ value: "=1+1" });
  expect(readCell(text, "'+49 30")).toEqual({ value: "+49 30" });
  expect(readCell(text, "'tis")).toEqual({ value: "'tis" });
  expect(readCell(text, "'0012")).toEqual({ value: "'0012" });
  expect(readCell(number, "'-5")).toEqual({ value: -5 });
});

test.each([
  ["12", 12],
  ["-5", -5],
  ["−5", -5],
  ["+5", 5],
  ["(500)", -500],
  ["($1,234.50)", -1234.5],
  ["-$5", -5],
  ["1,234.50", 1234.5],
  ["1.234,50", 1234.5],
  ["1,234,567", 1_234_567],
  ["1.234.567", 1_234_567],
  ["12,34,567.5", 1_234_567.5],
  ["1 234,5", 1234.5],
  ["1\u202f234", 1234],
  ["1'234.50", 1234.5],
  ["0,5", 0.5],
  ["1,23", 1.23],
  ["0.125", 0.125],
  [".5", 0.5],
  ["€ 7", 7],
  ["7 €", 7],
  ["USD 7", 7],
  ["7 EUR", 7],
  ["15%", 15],
  ["-0", 0],
  ["123456789012345", 123_456_789_012_345],
])("reads the number %j without a chosen format", (given, value) => {
  expect(readCell(number, given)).toEqual({ value });
});

test.each([
  ["1,234", "Decimals or thousands"],
  ["1.234", "Decimals or thousands"],
  ["1234567890123456", "15 digits"],
  ["0.1234567890123456", "15 digits"],
  ["١٢٣", "digits 0 to 9"],
  ["1.2E+05", "Enter a number"],
  ["12 apples", "Enter a number"],
  ["SKU123", "Enter a number"],
  ["SKU 123", "Enter a number"],
  ["1,2,3", "Enter a number"],
  ["1.2.3", "Enter a number"],
  ["-(5)", "Enter a number"],
  ["5-", "Enter a number"],
  ["0x10", "Enter a number"],
  ["Infinity", "Enter a number"],
  ["$5€", "Enter a number"],
])("never guesses the number %j", (given, message) => {
  expect(readCell(number, given)).toEqual({ problem: expect.stringContaining(message) as string });
});

test("a chosen or found decimal mark settles unclear numbers and refuses the other form", () => {
  const point = { format: { ...clear, decimal: "." } as const };
  const comma = { format: { ...clear, decimal: "," } as const };
  expect(readCell(number, "1,234", point)).toEqual({ value: 1234 });
  expect(readCell(number, "1,234", comma)).toEqual({ value: 1.234 });
  expect(readCell(number, "1.234", comma)).toEqual({ value: 1234 });
  expect(readCell(number, "1.234,50", point)).toHaveProperty("problem");
  expect(readCell(number, "1,234.50", comma)).toHaveProperty("problem");
});

test("the evidence of a column decides, and evidence against itself decides nothing", () => {
  expect(guessFormat(number, ["1,234", "0.5"])).toEqual({ decimal: ".", isAmbiguous: false });
  expect(guessFormat(number, ["1.234", "7,5"])).toEqual({ decimal: ",", isAmbiguous: false });
  expect(guessFormat(number, ["1.234", "12"])).toEqual({ isAmbiguous: true });
  expect(guessFormat(number, ["7,5", "7.5", "1,234"])).toEqual({ isAmbiguous: true });
  expect(guessFormat(number, ["7", "12"])).toEqual({ isAmbiguous: false });
  expect(guessFormat(date, ["01/02/2026", "13/02/2026"])).toEqual({
    dateOrder: "dmy",
    isAmbiguous: false,
  });
  expect(guessFormat(date, ["01/02/2026", "02/13/2026"])).toEqual({
    dateOrder: "mdy",
    isAmbiguous: false,
  });
  expect(guessFormat(date, ["01/02/2026"])).toEqual({ isAmbiguous: true });
  expect(guessFormat(date, ["01/02/2026", "13/02/2026", "02/13/2026"])).toEqual({
    isAmbiguous: true,
  });
  expect(guessFormat(date, ["2026-02-01", "05/05/2026"])).toEqual({ isAmbiguous: false });
  expect(guessFormat(time, ["01/02/2026 10:00", "13/02/2026 10:00"])).toMatchObject({
    dateOrder: "dmy",
  });
});

test("a column of two currencies does not lose which is which", () => {
  const format = guessFormat(number, ["$5", "€5", "5"]);
  expect(format.isMixedCurrency).toBe(true);
  expect(readCell(number, "$5", { format })).toEqual({
    problem: "This column holds more than one currency",
  });
  expect(readCell(number, "5", { format })).toEqual({ value: 5 });
  expect(guessFormat(number, ["$5", "$6"])).not.toHaveProperty("isMixedCurrency");
});

test.each([
  ["2026-01-02", "2026-01-02"],
  ["2026/1/2", "2026-01-02"],
  ["2026-01-02 00:00:00", "2026-01-02"],
  ["13/01/2026", "2026-01-13"],
  ["01-13-2026", "2026-01-13"],
  ["5.5.2026", "2026-05-05"],
])("reads the date %j", (given, value) => {
  expect(readCell(date, given)).toEqual({ value });
});

test.each([
  ["01/02/2026", "Day or month first"],
  ["01/02/26", "four digits"],
  ["٠١/٠٢/٢٠٢٦", "digits 0 to 9"],
  ["2026-02-30", "Enter a date"],
  ["30/02/2026", "Enter a date"],
  ["14/14/2026", "Enter a date"],
  ["2026-01-02 10:30", "Enter a date"],
  ["45000", "Enter a date"],
  ["01/02-2026", "Enter a date"],
])("never guesses the date %j", (given, message) => {
  expect(readCell(date, given)).toEqual({ problem: expect.stringContaining(message) as string });
});

test("a chosen order settles unclear dates and refuses one it does not fit", () => {
  const dayFirst = { format: { ...clear, dateOrder: "dmy" } as const };
  expect(readCell(date, "01/02/2026", dayFirst)).toEqual({ value: "2026-02-01" });
  expect(readCell(date, "01/02/2026", { format: { ...clear, dateOrder: "mdy" } })).toEqual({
    value: "2026-01-02",
  });
  expect(readCell(date, "01/13/2026", dayFirst)).toHaveProperty("problem");
});

test("a time keeps its zone, takes the app's, and is refused where a clock change makes it unclear", () => {
  const berlin = { timeZone: "Europe/Berlin" };
  expect(readCell(time, "2026-01-02 10:30+0530")).toEqual({ value: "2026-01-02T10:30:00+05:30" });
  expect(readCell(time, "2026-01-02 10:30")).toHaveProperty(
    "problem",
    expect.stringContaining("time zone"),
  );
  expect(readCell(time, "2026-01-02 10:30", berlin)).toEqual({ value: "2026-01-02T09:30:00.000Z" });
  expect(readCell(time, "13/01/2026 3:05 PM", berlin)).toEqual({
    value: "2026-01-13T14:05:00.000Z",
  });
  expect(readCell(time, "2026-01-02 12:15 am", { timeZone: "UTC" })).toEqual({
    value: "2026-01-02T00:15:00.000Z",
  });
  expect(readCell(time, "2026-10-25 02:30", berlin)).toHaveProperty(
    "problem",
    expect.stringContaining("comes twice"),
  );
  expect(readCell(time, "2026-03-29 02:30", berlin)).toHaveProperty(
    "problem",
    expect.stringContaining("does not exist"),
  );
  for (const wrong of ["2026-01-02", "2026-01-02 25:00", "2026-01-02 13:00 PM", "2026-02-30 10:00"])
    expect(readCell(time, wrong, berlin)).toHaveProperty("problem");
});

test("a choice is read by value or label, never by a near match", () => {
  const grade: ImportField = {
    name: "g",
    label: "G",
    type: "choice",
    options: [
      { value: "a", label: "A+" },
      { value: "b", label: "A-" },
      { value: "x", label: "Same" },
      { value: "y", label: "same" },
    ],
  };
  expect(readCell(grade, "A+")).toEqual({ value: "a" });
  expect(readCell(grade, " a- ")).toEqual({ value: "b" });
  expect(readCell(grade, "a")).toEqual({ value: "a" });
  expect(readCell(grade, "A+-")).toHaveProperty("problem");
  expect(readCell(grade, "Same")).toEqual({ value: "x" });
  expect(readCell(grade, "SAME")).toEqual({ problem: "Choose an answer" });
});

test("choices are split without breaking a label that holds a comma", () => {
  const tags: ImportField = {
    name: "c",
    label: "C",
    type: "choices",
    options: ["red", "blue", "black, white"],
  };
  expect(readCell(tags, "blue, red")).toEqual({ value: ["red", "blue"] });
  expect(readCell(tags, "black, white")).toEqual({ value: ["black, white"] });
  expect(readCell(tags, "black, white; red;red")).toEqual({ value: ["red", "black, white"] });
  expect(readCell(tags, "red; green")).toHaveProperty("problem");
});

test("a blank cell is left out, also for yes and no, and a required one is a problem", () => {
  const active: ImportField = { name: "b", label: "B", type: "boolean" };
  expect(readCell(active, " ")).toEqual({ value: undefined });
  expect(readCell(active, "No")).toEqual({ value: false });
  expect(readCell(active, "1")).toEqual({ value: true });
  expect(readCell(active, "maybe")).toHaveProperty("problem");
  expect(readCell({ ...text, required: true }, "  ")).toEqual({ problem: "Enter an answer" });
  expect(readCell({ ...text, required: true, problems: { missing: "Give a name." } }, "")).toEqual({
    problem: "Give a name.",
  });
});

test("the rules of the field still hold, and an address that runs code is refused", () => {
  expect(readCell({ ...number, max: 10 }, "11")).toEqual({ problem: "Enter 10 or less" });
  expect(readCell({ name: "i", label: "I", type: "integer" }, "1.5")).toHaveProperty("problem");
  expect(readCell({ ...text, pattern: "^\\d{4}$" }, "12")).toHaveProperty("problem");
  const url: ImportField = { name: "u", label: "U", type: "url" };
  expect(readCell(url, "https://example.com ")).toEqual({ value: "https://example.com" });
  expect(readCell(url, "javascript:alert(1)")).toHaveProperty("problem");
  expect(readCell(url, "example.com")).toHaveProperty("problem");
});

test("a problem never repeats the text of the cell", () => {
  for (const field of [number, date, time])
    expect(JSON.stringify(readCell(field, "secret-7391"))).not.toContain("7391");
});

const fields: readonly ImportField[] = [
  { name: "name", label: "Full name", type: "text", aliases: ["Contact"] },
  { name: "email", label: "Email", type: "email" },
  { name: "country", label: "Country", type: "choice", options: ["Peru", "India"] },
  { name: "spend", label: "Spend", type: "number" },
];

const matched = (...given: Parameters<typeof matchColumns>) =>
  matchColumns(...given).map(({ field, by }) => (by ? `${field ?? ""} ${by}` : ""));

test("matches by name, label or alias without case, spaces, accents or punctuation", () => {
  expect(matched(["FULL_NAME", "é-mail", "contact", "Spend ($)"], [], fields)).toEqual([
    "name name",
    "email name",
    "",
    "spend name",
  ]);
  expect(matched(["Contact", "Emails", "#"], [], fields)).toEqual(["name alias", "", ""]);
});

const named = (label: string): ImportField[] => [{ name: "x", label, type: "text" }];

test("letters that differ by more than an accent are different names", () => {
  expect(matched(["パス"], [], named("バス"))).toEqual([""]);
  expect(matched(["कि"], [], named("कु"))).toEqual([""]);
  expect(matched(["バ ス"], [], named("バス"))).toEqual(["x name"]);
  expect(matched(["Straße Ñ"], [], named("strasse n"))).toEqual([""]);
  expect(matched(["ANO"], [], named("Año"))).toEqual(["x name"]);
});

test("matches by values only when one field and one column fit, and never a number or a text", () => {
  const rows = [
    ["a@example.com", "Peru", "12", "Ada"],
    ["", "India", "13", "Grace"],
  ];
  expect(matched(["w", "x", "y", "z"], rows, fields)).toEqual([
    "email values",
    "country values",
    "",
    "",
  ]);
  expect(matched(["w", "x"], [["a@example.com", "b@example.com"]], fields)).toEqual(["", ""]);
  const two = [...fields, { name: "other", label: "Other", type: "email" } as const];
  expect(matched(["w"], [["a@example.com"]], two)).toEqual([""]);
});

test("a saved match comes first, may leave a column out and never takes a field twice", () => {
  const saved = { Mail: "email", Email: "email", Contact: "", Old: "gone" };
  expect(matched(["Mail", "Email", "Contact", "Old"], [], fields, saved)).toEqual([
    "email saved",
    "",
    " saved",
    "",
  ]);
  expect(matched(["toString", "constructor"], [], fields, {})).toEqual(["", ""]);
});

test("gives repeated and blank headers keys of their own", () => {
  const header = ["Email", "Email", "", "Email (2)", "", " Email "];
  const keys = matchColumns(header, [["", "", "", "", "", "", "x"]], fields).map(({ key }) => key);
  expect(keys).toEqual([
    "Email",
    "Email (3)",
    "column (3)",
    "Email (2)",
    "column (5)",
    "Email (4)",
    "column (7)",
  ]);
});

const length = 32_000;

const long = (start: string, middle: string, end: string) =>
  start + middle.repeat(Math.ceil(length / middle.length)) + end;

test.each([
  ["spaces after a digit", long("1", " ", "x")],
  ["spaces after a sign", long("-", " ", "x")],
  ["spaces after a sign and a currency", long("- $", " ", "x")],
  ["spaces between two signs", `${long("-", " ", "-")}${long("", " ", "x")}`],
  ["digits with spaces", long("", "1 ", "x")],
  ["digits with commas", long("1", ",111", "x")],
  ["digits with points", long("", ".1", "x")],
  ["digits", long("", "1", "x")],
  ["brackets", long("(", " ", "1")],
  ["spaces after a time", long("2026-01-02 10:30", " ", "x")],
  ["spaces before a time", long("2026-01-02", " ", "x")],
  ["times", long("", "T0:00", "x")],
  ["zeros after midnight", long("2026-01-02T00:00:00.", "0", "x")],
  ["at signs", long("", "a@", "")],
  ["an address without an end", long("a@", "b.", " ")],
  ["an address of a page", long("https://", "a/", " ")],
  ["quotes", long("", "'=", "")],
  ["accents", long("e", "\u0301", "")],
  ["parts of a choice", long("", "x;", "")],
])("a cell of %s is read at once", (_, given) => {
  const every: ImportField[] = [
    number,
    date,
    time,
    text,
    { name: "e", label: "E", type: "email" },
    { name: "u", label: "U", type: "url" },
    { name: "b", label: "B", type: "boolean" },
    { name: "c", label: "C", type: "choice", options: ["x", "y"] },
    { name: "cs", label: "CS", type: "choices", options: ["x", "y"] },
  ];
  const start = performance.now();
  looksLikeData([given]);
  matchColumns([given], [[given]], every);
  for (const field of every) {
    guessFormat(field, [given]);
    readCell(field, given, { timeZone: "UTC" });
  }
  expect(performance.now() - start).toBeLessThan(500);
});
