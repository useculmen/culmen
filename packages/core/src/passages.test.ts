import { describe, expect, test } from "vitest";
import { passageFinder, quoteFinder } from "./passages.ts";

const text = "The cat sat. The dog ran. The cat slept.";

describe("passageFinder", () => {
  const find = passageFinder(text);

  test("keeps a passage whose offsets still hold its quote", () => {
    const passage = { start: 26, end: 33, quote: "The cat" };
    expect(find(passage)).toEqual(passage);
  });

  test("follows the quote when text before it grows or shrinks", () => {
    const passage = { start: 13, end: 20, quote: "The dog" };
    expect(passageFinder(`Once upon a time. ${text}`)(passage)).toEqual({
      ...passage,
      start: 31,
      end: 38,
    });
    expect(passageFinder(text.slice(13))(passage)).toEqual({ ...passage, start: 0, end: 7 });
  });

  test("takes the occurrence nearest to where the passage was", () => {
    expect(find({ start: 2, end: 9, quote: "The cat" })?.start).toBe(0);
    expect(find({ start: 22, end: 29, quote: "The cat" })?.start).toBe(26);
  });

  test("ignores how the quote and the text are spaced", () => {
    expect(passageFinder("One.\n\n  Two  three.")({ start: 0, end: 9, quote: "One. Two" })).toEqual(
      {
        start: 0,
        end: 11,
        quote: "One. Two",
      },
    );
    expect(passageFinder("x One.Two")({ start: 0, end: 8, quote: "One. Two" })).toMatchObject({
      start: 2,
      end: 9,
    });
  });

  test("gives null when the quote is gone, also when other text took its place", () => {
    expect(passageFinder("The bird sat.")({ start: 0, end: 7, quote: "The cat" })).toBeNull();
  });

  test("trusts the offsets of a passage without a quote while the text is long enough", () => {
    expect(find({ start: 4, end: 7 })).toEqual({ start: 4, end: 7 });
    expect(find({ start: 4, end: 700 })).toBeNull();
    expect(find({ start: 7, end: 7 })).toBeNull();
    expect(find({ start: -1, end: 7 })).toBeNull();
  });

  test("counts characters outside the basic plane as the DOM does", () => {
    const found = passageFinder("😀😀 cat")({ start: 0, end: 3, quote: "cat" })!;
    expect("😀😀 cat".slice(found.start, found.end)).toBe("cat");
  });
});

describe("quoteFinder", () => {
  const find = quoteFinder(text);

  test("takes the occurrence whose surroundings fit best", () => {
    expect(find({ quote: "The cat", before: "The dog ran. ", after: " slept." })).toEqual({
      start: 26,
      end: 33,
    });
    expect(find({ quote: "The cat", before: "", after: " sat. The" })?.start).toBe(0);
  });

  test("gives null when the same words stand somewhere else", () => {
    expect(find({ quote: "dog", before: "Nobody saw a ", after: " anywhere" })).toBeNull();
    expect(find({ quote: "The cat" })).toBeNull();
    expect(find({ quote: "bird" })).toBeNull();
  });

  test("gives null when two places fit equally well", () => {
    const row = "Owner: nobody yet\n";
    const at = row.length * 3 + 7;
    const rows = row.repeat(6);
    expect(
      quoteFinder(rows)({
        quote: "nobody",
        before: rows.slice(at - 32, at),
        after: rows.slice(at + 6, at + 38),
      }),
    ).toBeNull();
  });

  test("gives null when only the nearest words around a short quote agree", () => {
    const rest = quoteFinder("Mona: status open today\nOmar: status closed today\n");
    expect(
      rest({
        quote: "open",
        before: "Mona: status open today\nLena: status ",
        after: " today\nOmar: status closed today",
      }),
    ).toBeNull();
  });

  test("finds words that occur once when nothing else is known, or when they are many", () => {
    expect(find({ quote: "dog  ran" })).toEqual({ start: 17, end: 24 });
    const long = "The cat sat. The dog ran. The cat slept.";
    expect(find({ quote: long, before: "Once ", after: " The end." })).toEqual({
      start: 0,
      end: 40,
    });
  });
});
