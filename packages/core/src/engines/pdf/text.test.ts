import { expect, test } from "vitest";
import { findQuote, findWords, partsOf, pdfText } from "./text.ts";

const line = (str: string, hasEOL = true) => ({ str, hasEOL });

const { text, starts } = pdfText([
  { type: "beginMarkedContent" },
  line("The customer’s fee — 4,800", false),
  line(" ", false),
  line("euros"),
  line("", true),
  line("falls after an interrup-"),
  line("tion of a well-"),
  line("known service. The fee"),
]);

const quoted = (quote: string, around = {}) => {
  const found = findQuote(text, { quote, ...around });
  return found && text.slice(found.start, found.end);
};

const search = (words: string) =>
  findWords(text, words).map(({ start, end }) => text.slice(start, end));

test("joins the items of a page and keeps the place of each", () => {
  expect(text).toBe(
    "The customer’s fee — 4,800 euros\nfalls after an interrup-\ntion of a well-\nknown service. The fee\n",
  );
  expect(starts).toHaveLength(7);
  expect(partsOf({ text, starts }, { start: 22, end: 35 })).toEqual([
    { item: 0, from: 22, to: 26 },
    { item: 1, from: 0, to: 1 },
    { item: 2, from: 0, to: 6 },
    { item: 4, from: 0, to: 2 },
  ]);
});

test.each([
  ["customer's fee - 4,800 euros falls", "customer’s fee — 4,800 euros\nfalls"],
  ["an interruption of", "an interrup-\ntion of"],
  ["a well-known service", "a well-\nknown service"],
  ["a wellknown service", "a well-\nknown service"],
])("finds %j", (quote, found) => {
  expect(quoted(quote)).toBe(found);
});

test("takes the passage that the words around it point to, and else the first", () => {
  expect(findQuote(text, { quote: "fee" })!.start).toBe(text.indexOf("fee"));
  expect(findQuote(text, { quote: "fee", before: "service. The" })!.start).toBe(
    text.lastIndexOf("fee"),
  );
});

test("finds nothing for blank or other words", () => {
  expect(quoted(" ")).toBeNull();
  expect(quoted("the supplier")).toBeNull();
});

test("searches for text over a line, also a word that a hyphen splits", () => {
  expect(search("euros falls")).toEqual(["euros\nfalls"]);
  expect(search("interruption of")).toEqual(["interrup-\ntion of"]);
  expect(search("tion")).toEqual(["tion"]);
  expect(search("well- known")).toEqual(["well-\nknown"]);
  expect(search("FEE")).toEqual(["fee", "fee"]);
});
