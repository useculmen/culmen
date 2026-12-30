import { expect, test } from "vitest";
import { moveEdits, moveOffset, textEdits, type TextEdit } from "./text-edits.ts";

const write = (start: string, edits: readonly TextEdit[]) => {
  let text = start;
  for (const { from, to, text: added } of edits.toReversed())
    text = text.slice(0, from) + added + text.slice(to);
  return text;
};

const apply = (before: string, after: string) => {
  const edits = textEdits(before, after);
  expect(write(before, edits)).toBe(after);
  return edits;
};

const plain = (text: string) => text.replaceAll("|", "");

test("two changes far apart leave the text between them alone", () => {
  expect(apply("* one\n* two\n* three\n", "- one\n* two\n- three\n")).toEqual([
    { from: 0, to: 2, text: "- " },
    { from: 12, to: 14, text: "- " },
  ]);
});

test("a list that becomes a paragraph and a list keeps every word", () => {
  const edits = apply("a\n\n* pack it\n* call\n\n- write\n", "a\n\npack it\n\n- call\n\n* write\n");
  expect(edits.map(({ text }) => text).join("")).not.toMatch(/\p{L}/u);
});

test("only the letters of a word that differ change", () => {
  expect(apply("Say color now", "Say colour now")).toEqual([{ from: 8, to: 8, text: "u" }]);
});

test.each([
  ["Start.\n", "Start.\n\nBring notes.\n", 7],
  ["* a\n* b\n", "* a\n* c\n* b\n", 4],
  ["a\n\na\n", "a\n\na\n\na\n", 0],
])("lines added to %j go in as whole lines", (before, after, from) => {
  const [edit, ...others] = apply(before, after);
  expect(others).toEqual([]);
  expect(edit).toMatchObject({ from, to: from });
  expect(edit!.text).toMatch(/\n$/);
});

test("an emoji that changes stays whole", () => {
  expect(apply("a 😀 b", "a 😁 b")).toEqual([{ from: 2, to: 4, text: "😁" }]);
  expect(apply("𝐚𝐛", "𝐚𝐜")).toEqual([{ from: 2, to: 4, text: "𝐜" }]);
  expect(moveOffset(1, "co", "😀 lo")).toBe(0);
});

test.each([
  ["Write notes", "Write all notes", "Write notes today", "Write all notes today"],
  ["Write all notes", "Write notes", "Write all long notes today", "Write long notes today"],
  ["Pack the box", "Pack", "Go", "Go"],
  ["", "one", "two", "onetwo"],
])("an edit of %j to %j leaves %j as %j", (before, after, live, merged) => {
  expect(write(live, moveEdits(textEdits(before, after), before, live))).toBe(merged);
});

test.each([
  ["Go| on", "So Go| on"],
  ["Go| on", "Go| far on"],
  ["a\n|b", "a\nnew\n|b"],
  ["Start on Monday| at nine", "Start early on Monday| at ten\n\nBring notes"],
  ["Keep th|is word", "Keep |word"],
])("a caret at %j is at %j after another person's change", (before, after) => {
  const moved = moveOffset(before.indexOf("|"), plain(before), plain(after));
  expect(moved).toBe(after.indexOf("|"));
});
