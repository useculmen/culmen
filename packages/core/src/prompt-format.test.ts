import { expect, test } from "vitest";
import { formatPrompt, type PromptFormat } from "./prompt-format.ts";
import type { PromptValue } from "./prompt.ts";

const ada = { type: "mention", value: "ada", label: "Ada" };

const apply = (value: PromptValue, start: number, end: number, format: PromptFormat) => {
  const edit = formatPrompt(value, { start, end }, format);
  const text = value.map((part) => (typeof part === "string" ? part : "@")).join("");
  const content = edit.content.map((part) => (typeof part === "string" ? part : "@")).join("");
  const next = text.slice(0, edit.range.start) + content + text.slice(edit.range.end);
  const { selection } = edit;
  return `${next.slice(0, selection.start)}[${next.slice(selection.start, selection.end)}]${next.slice(selection.end)}`;
};

test.each<[PromptFormat, string]>([
  ["bold", "Try **[again]** later"],
  ["italic", "Try _[again]_ later"],
  ["strikethrough", "Try ~~[again]~~ later"],
  ["code", "Try `[again]` later"],
])("%s wraps the selection and leaves out the spaces around it", (format, expected) => {
  expect(apply(["Try again later"], 3, 10, format)).toBe(expected);
});

test("removes marks that stand around or inside the selection", () => {
  expect(apply(["Try **again** later"], 6, 11, "bold")).toBe("Try [again] later");
  expect(apply(["Try **again** later"], 4, 13, "bold")).toBe("Try [again] later");
});

test("puts the caret between the marks when nothing is selected, and removes them again", () => {
  expect(apply(["Try "], 4, 4, "bold")).toBe("Try **[]**");
  expect(apply(["Try ****"], 6, 6, "bold")).toBe("Try []");
});

test("asks for the address of a link, or first for its text", () => {
  const linked = "Read [the docs](https://[])";
  const edit = formatPrompt(["Read the docs"], { start: 5, end: 13 }, "link");
  expect(edit.content.join("")).toBe("[the docs](https://)");
  expect(edit.selection).toEqual({ start: linked.length - 3, end: linked.length - 3 });
  expect(formatPrompt([], { start: 0, end: 0 }, "link").selection).toEqual({ start: 1, end: 1 });
});

test("marks each line that has text, and changes or removes the marks", () => {
  expect(apply(["one\n\ntwo\nthree"], 1, 7, "list")).toBe("[- one\n\n- two]\nthree");
  expect(apply(["one\ntwo"], 0, 7, "list-numbers")).toBe("[1. one\n2. two]");
  expect(apply(["- one\n- two"], 0, 11, "list-numbers")).toBe("[1. one\n2. two]");
  expect(apply(["> one\n> two"], 0, 11, "quote")).toBe("[one\ntwo]");
  expect(apply([], 0, 0, "list")).toBe("- []");
  expect(apply(["one\n"], 4, 4, "list")).toBe("one\n- []");
});

test("leaves out the line after a selection that ends with its line break", () => {
  expect(apply(["one\ntwo"], 0, 4, "list")).toBe("[- one]\ntwo");
});

test("puts a list inside a quote, and takes away one without the other", () => {
  expect(apply(["- one\n- two"], 0, 11, "quote")).toBe("[> - one\n> - two]");
  expect(apply(["> - one\n> - two"], 0, 15, "quote")).toBe("[- one\n- two]");
  expect(apply(["> one"], 0, 5, "list")).toBe("[> - one]");
  expect(apply(["> - one"], 0, 7, "list-numbers")).toBe("[> 1. one]");
  expect(apply(["> - one"], 0, 7, "list")).toBe("[> one]");
});

test("marks each line on its own, inside its list or quote mark, and removes the marks again", () => {
  expect(apply(["one\n\ntwo"], 0, 8, "bold")).toBe("[**one**\n\n**two**]");
  expect(apply(["**one**\n\n**two**"], 0, 16, "bold")).toBe("[one\n\ntwo]");
  expect(apply(["**one**\n\n**two**"], 2, 14, "bold")).toBe("[one\n\ntwo]");
  expect(apply(["**one**\ntwo"], 0, 11, "bold")).toBe("[**one**\n**two**]");
  expect(apply(["**one\ntwo**"], 2, 9, "bold")).toBe("[one\ntwo]");
  expect(apply(["- one\n> - two"], 0, 13, "bold")).toBe("- [**one**\n> - **two**]");
  expect(apply(["- one"], 0, 5, "bold")).toBe("- **[one]**");
});

test("puts bold after a list or quote mark when only the mark is selected", () => {
  expect(apply(["- one"], 0, 2, "bold")).toBe("- **[]**one");
  expect(apply(["- one"], 0, 1, "bold")).toBe("- **[]**one");
  expect(apply(["- ****one"], 4, 4, "bold")).toBe("- []one");
  expect(apply(["> - one"], 1, 7, "bold")).toBe("> - **[one]**");
});

test("keeps tokens", () => {
  expect(formatPrompt(["Ask ", ada, " now"], { start: 0, end: 5 }, "bold").content).toEqual([
    "**",
    "Ask ",
    ada,
    "**",
  ]);
  expect(apply(["Ask ", ada, " now"], 5, 5, "quote")).toBe("> Ask @ now[]");
});
