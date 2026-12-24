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

test("groups calls the same way before and after an empty thought between them ends", () => {
  const ids = (streaming: boolean) =>
    groupToolCalls(shownParts([call("a"), part("reasoning", "r", "", streaming), call("b")])).map(
      (section) => (section.type === "tool-calls" ? section.calls.map(({ id }) => id) : section.id),
    );
  expect(ids(true)).toEqual([["a", "b"]]);
  expect(ids(false)).toEqual(ids(true));
  expect(
    groupToolCalls(shownParts([call("a"), part("reasoning", "r", "", true)])).map(({ id }) => id),
  ).toEqual(["a", "r"]);
});

const codeOf = (text: string) => readableJson(text).code;

test("shows JSON as the agent sent it", () => {
  expect(codeOf('{"id":12345678901234567890,"to":"a","to":"b"}')).toBe(
    '{\n  "id": 12345678901234567890,\n  "to": "a",\n  "to": "b"\n}',
  );
  expect(codeOf("[1.0, 1e400,-0]")).toBe("[\n  1.0,\n  1e400,\n  -0\n]");
  expect(codeOf('{"b":1,"1":2,"__proto__":3}')).toBe(
    '{\n  "b": 1,\n  "1": 2,\n  "__proto__": 3\n}',
  );
  expect(codeOf('{"a":"caf\\u00e9","b":"x\\u202ey"}')).toBe(
    '{\n  "a": "café",\n  "b": "x\\u202ey"\n}',
  );
});

test("indents JSON the way the browser does", () => {
  const value = {
    empty: [{}, [], ""],
    nested: { list: [1, true, null, { deep: 'say "hi", {ok}: [a\\]\n' }] },
  };
  const expected = JSON.stringify(value, null, 2);
  expect(readableJson(JSON.stringify(value)).code).toBe(expected);
  expect(readableJson(JSON.stringify(value, null, "\t")).code).toBe(expected);
});

test("indents a long text in good time", () => {
  const text = JSON.stringify({ text: "!".repeat(200_000), quotes: '"\\'.repeat(50_000) });
  const before = performance.now();
  expect(JSON.parse(codeOf(text))).toEqual(JSON.parse(text));
  expect(performance.now() - before).toBeLessThan(1000);
});
