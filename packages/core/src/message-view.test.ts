import { expect, test } from "vitest";
import type { MessagePart } from "./message-parts.ts";
import { groupToolCalls, readableJson, shownParts, sourcesIn } from "./message-view.ts";

const part = (type: "text" | "reasoning", id: string, text: string, streaming = false) =>
  ({ type, id, text, streaming }) satisfies MessagePart;

test("leaves out parts with nothing to show, but keeps a thought that has begun", () => {
  const parts = [
    part("text", "a", " \n", true),
    part("reasoning", "b", "", true),
    part("reasoning", "c", ""),
    part("text", "d", "Hello"),
  ];
  expect(shownParts(parts).map(({ id }) => id)).toEqual(["b", "d"]);
});

const source = (id: string, url?: string): MessagePart => ({
  type: "source",
  id,
  title: id,
  ...(url === undefined ? {} : { url }),
});

test("gathers the sources and names a page once", () => {
  const parts = [
    source("a", "https://a.example"),
    part("text", "t", "Hello"),
    source("b", "https://a.example"),
    source("c"),
  ];
  expect(sourcesIn(parts)).toEqual([{ title: "a", url: "https://a.example" }, { title: "c" }]);
  expect(shownParts(parts)).toHaveLength(1);
});

test("indents JSON and leaves other text as it is", () => {
  expect(readableJson('{"a":1}')).toEqual({ code: '{\n  "a": 1\n}', language: "json" });
  expect(readableJson('{"a":')).toEqual({ code: '{"a":' });
  expect(readableJson("42 files")).toEqual({ code: "42 files" });
});

const call = (id: string): MessagePart => ({
  type: "tool-call",
  id,
  tool: "read_file",
  status: "done",
  input: "",
});

test("puts tool calls in a row together, and nothing drawn does not part them", () => {
  const parts = [
    call("a"),
    part("text", "blank", " "),
    source("s"),
    call("b"),
    part("text", "t", "Hello"),
    call("c"),
  ];
  const sections = groupToolCalls(shownParts(parts));
  expect(
    sections.map((section) =>
      section.type === "tool-calls" ? section.calls.map(({ id }) => id) : section.id,
    ),
  ).toEqual([["a", "b"], "t", ["c"]]);
  expect(sections.map(({ id }) => id)).toEqual(["a", "t", "c"]);
});
