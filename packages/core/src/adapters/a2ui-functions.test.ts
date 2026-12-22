import { expect, test } from "vitest";
import { a2uiFunctionSpecs } from "./a2ui-catalog.ts";
import { a2uiBasicFunctions } from "./a2ui-functions.ts";

const run = (name: string, args: Record<string, unknown>) => a2uiBasicFunctions[name]!.run(args);

test("has every function that the catalog lists, with the same limits on who calls it", () => {
  expect(Object.keys(a2uiBasicFunctions).toSorted()).toEqual(
    Object.keys(a2uiFunctionSpecs).toSorted(),
  );
  expect(a2uiBasicFunctions["openUrl"]!.requiresUserActivation).toBe(
    a2uiFunctionSpecs.openUrl.requiresUserActivation,
  );
});

test("checks values", () => {
  const valid = (name: string, args: Record<string, unknown>) =>
    (run(name, args) as { valid: boolean }).valid;
  expect([
    valid("length", { value: "Ada", min: 2, max: 3 }),
    valid("numeric", { value: "7", min: 1, max: 8 }),
    valid("email", { value: "ada@example.com" }),
    valid("required", { value: 0 }),
  ]).toEqual([true, true, true, true]);
  expect([
    valid("length", { value: [], min: 1 }),
    valid("numeric", { value: "many", min: 1 }),
    valid("email", { value: "ada@" }),
    valid("required", { value: [] }),
  ]).toEqual([false, false, false, false]);
  expect(run("and", { values: [true, { valid: true }] })).toBe(true);
  expect(run("or", { values: [false, { valid: false }] })).toBe(false);
  expect(run("not", { value: { valid: false } })).toBe(true);
});

test("formats numbers, money, dates and plurals", () => {
  expect(run("pluralize", { value: 1, one: "1 guest", other: "guests" })).toBe("1 guest");
  expect(run("pluralize", { value: 3, one: "1 guest", other: "guests" })).toBe("guests");
  expect(run("formatCurrency", { value: 12, currency: "eur" })).toMatch(/12\.00/);
  const value = "2026-01-16T14:05:09";
  const date = (format: string) => run("formatDate", { value, format });
  expect(date("yyyy-MM-dd HH:mm:ss")).toBe("2026-01-16 14:05:09");
  expect(date("h:mm a 'on' d/M/yy")).toBe("2:05 PM on 16/1/26");
  expect(date("EEEE, d MMMM")).toBe("Friday, 16 January");
  expect(run("formatDate", { value: "soon", format: "yyyy" })).toBe("");
});

const matches = (value: string, pattern: string) =>
  (run("regex", { value, pattern }) as { valid: boolean }).valid;

test.each([
  ["AB-12", "^[A-Z]{2}-\\d+$"],
  ["ada@example.com", "^[a-z]+@[a-z]+\\.com$"],
  ["passw0rd", "^(?=.*\\d).{8,}$"],
  ["two words", "\\w+\\s+\\w+"],
  ["foobar", "^(?:foo|bar|baz){1,5}$"],
  ["abab", "^(ab)+$"],
  ["a.b", "a\\.b"],
  ["x", "[^\\]a-c]"],
  ["Maria Fernanda Rodriguezes", "^\\w+\\s+\\w+\\s+\\w+$"],
  [`${"a".repeat(2000)} b`, "\\w+\\s+\\w+"],
  ["catdog", "^(?:cat|dog)+$"],
  ["a foo b bar", "^.*foo.*bar$"],
  ["aaaaaaaaaaab", "^a+a{1,65}b$"],
  ["ada.l@mail.example.com", "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"],
  ["Passw0rd", "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}$"],
  ["+44 20 7946 0000", "^\\+?[\\d\\s()-]{7,}$"],
  ["https://a.example/x", "^https?:\\/\\/[\\w.-]+(?:\\/.*)?$"],
])("matches %j with %s", (value, pattern) => {
  expect(matches(value, pattern)).toBe(true);
});

test.each([
  "(a+)+$",
  "^(?:.*b)+$",
  "(a?){1000}a{1000}",
  "(a{1,2})+",
  "(a|ab)*c",
  "(a|ab){13}",
  "^(?:a|ab|c){8}$",
  "^(?:a|ab){11,12}a$",
  "^a+a{0,65}b$",
  "\\d+\\s*\\d+",
  ".*a.*b",
  "^.*a.*a.*a.*b$",
  "a*a*a*a*a*a*b",
  "^.*(?=.*(?:a|b).*c)d",
  "^.*[\\u{3b1}-\\u{3c9}]*[\\u{3b2}]*$",
  "(?=a(?=b))",
  "(\\w)\\1",
  "(?<=a)b",
  "(?<n>a)",
  "\\p{L}",
  "((a{1000}){1000}){1000}",
  "(",
  "a".repeat(257),
])("refuses the pattern %s", (pattern) => {
  expect(() => matches("aaaa", pattern)).toThrow();
});

test("matches at most 4,096 characters, in little time for the costliest pattern it takes", () => {
  expect(matches("a".repeat(4096), "a")).toBe(true);
  expect(matches("a".repeat(4097), "a")).toBe(false);
  const started = performance.now();
  expect(matches("a".repeat(4096), "^.*a.*b$")).toBe(false);
  expect(matches("a".repeat(4096), "a+b")).toBe(false);
  expect(performance.now() - started).toBeLessThan(2000);
});

test("formats a date without a time as that day in every time zone", () => {
  expect(run("formatDate", { value: "2026-01-16", format: "d HH:mm" })).toBe("16 00:00");
});
