import { expect, test } from "vitest";
import { jsonRows, jsonSummary, jsonTree, writeJson, type JsonValue } from "./json-tree.ts";
import { jsonViewMessages } from "./messages/json-view.ts";
import { translateGroup } from "./translate.ts";

const t = translateGroup(jsonViewMessages, "en");

const all = ["/", "/a", "/a~1b", "/~0m", "/a b", "/__proto__"];

const labels = (value: unknown, expanded?: string[]) =>
  jsonRows(jsonTree(value as JsonValue, expanded ? { expanded } : {}), t).map(({ label }) => label);

test("lists the entries of a value and opens only the branches it is told to", () => {
  const value = { name: "Ada", age: 36, tags: ["a", "b"], open: true, none: null, empty: {} };
  expect(labels(value)).toEqual([
    'name: "Ada"',
    "age: 36",
    "tags: 2 items",
    "open: true",
    "none: null",
    "empty: {}",
  ]);
  const [, , closed] = jsonTree(value);
  expect(closed!.children).toEqual([]);
  const [, , open] = jsonTree(value, { expanded: ["/tags"] });
  expect(open!.children).toEqual([
    { value: "/tags/0", key: "0", kind: "string", text: '"a"' },
    { value: "/tags/1", key: "1", kind: "string", text: '"b"' },
  ]);
});

test("names each branch by its JSON Pointer, whatever its key holds", () => {
  const value = JSON.parse(
    '{"": {"x": 1}, "a": {"x": 2}, "a/b": {"x": 3}, "~m": {"x": 4}, "a b": {"x": 5}, "__proto__": {"x": 6}}',
  ) as JsonValue;
  const nodes = jsonTree(value, { expanded: all });
  expect(nodes.map((node) => node.value)).toEqual(all);
  expect(nodes.map(({ children }) => children![0]!.text)).toEqual(["1", "2", "3", "4", "5", "6"]);
  expect(writeJson(value)).toBe(JSON.stringify(value, null, 2));
});

test("shows a key and a text so that nothing in them hides", () => {
  expect(
    labels({
      "": 1,
      " a ": 2,
      'say "hi"': 3,
      "line\nbreak": 4,
      "\u202Eevil": 5,
      [`k${"x".repeat(200)}`]: 6,
      emoji: "👩‍👩‍👧 می‌خواهم",
      hidden: "a\u200Bb\u202Ec\uD800",
      quoted: "1",
    }),
  ).toEqual([
    '"": 1',
    '" a ": 2',
    '"say \\"hi\\"": 3',
    '"line\\nbreak": 4',
    '"\\u202eevil": 5',
    `k${"x".repeat(99)}…: 6`,
    'emoji: "👩‍👩‍👧 می‌خواهم"',
    'hidden: "a\\u200bb\\u202ec\\ud800"',
    'quoted: "1"',
  ]);
});

test("cuts a long text between characters and says how much is left", () => {
  const [row] = jsonRows(jsonTree([`${"x".repeat(499)}😀${"y".repeat(1000)}`]), t);
  expect(row).toMatchObject({ text: `"${"x".repeat(499)}"`, note: "1,002 more characters" });
});

test("shows 200 entries of a branch and counts the rest", () => {
  const rows = labels(Array.from({ length: 1201 }, (_, index) => index));
  expect(rows).toHaveLength(201);
  expect(rows.at(-1)).toBe("1,001 more are not shown");
  expect(jsonTree({ a: [1, 2, 3] }, { expanded: ["/a"], most: 2 })[0]!.children!.at(-1)).toEqual({
    value: "/a/~",
    key: "",
    kind: "rest",
    text: "",
    size: 1,
  });
});

test("writes and shows what JSON cannot hold as it is", () => {
  const loop: Record<string, unknown> = { id: 1 };
  loop["self"] = loop;
  const shared = { x: 1 };
  const value = {
    nan: Number.NaN,
    far: -Infinity,
    zero: -0,
    big: 12345678901234567890n,
    none: undefined,
    call: () => 1,
    mark: Symbol("m"),
    day: new Date(0),
    holes: Object.assign(Array<number>(2), { 1: 1 }),
    loop,
    twice: [shared, shared],
  };
  expect(labels(value)).toEqual([
    "nan: NaN",
    "far: -Infinity",
    "zero: -0",
    "big: 12345678901234567890",
    "none: undefined",
    "call: function",
    "mark: Symbol(m)",
    'day: "1970-01-01T00:00:00.000Z"',
    "holes: 2 items",
    "loop: 2 keys",
    "twice: 2 items",
  ]);
  const nodes = jsonTree(value as unknown as JsonValue, { expanded: ["/loop", "/twice"] });
  expect(nodes[9]!.children!.map(({ text }) => text)).toEqual(["1", "[Circular]"]);
  expect(nodes[10]!.children!.map(({ kind }) => kind)).toEqual(["object", "object"]);
  expect(writeJson(value as unknown as JsonValue).replaceAll(/\s+/g, "")).toBe(
    '{"nan":NaN,"far":-Infinity,"zero":-0,"big":12345678901234567890,"none":undefined,"call":function,"mark":Symbol(m),"day":"1970-01-01T00:00:00.000Z","holes":[undefined,1],"loop":{"id":1,"self":"[Circular]"},"twice":[{"x":1},{"x":1}]}',
  );
});

test("shows an error, a map, a set and a date that is no date for what they are", () => {
  class Refused extends Error {
    override name = "Refused";
  }
  const value = {
    error: new Error("boom"),
    own: new Refused("line\nbreak \u202e"),
    map: new Map([[1, 2]]),
    set: new Set([1, 2]),
    day: new Date("never"),
  };
  expect(labels(value)).toEqual([
    "error: Error: boom",
    "own: Refused: line\\nbreak \\u202e",
    "map: Map(1)",
    "set: Set(2)",
    "day: Invalid Date",
  ]);
  expect(labels(new Error("boom"))).toEqual(["Error: boom"]);
  expect(jsonSummary(new Map() as unknown as JsonValue, t)).toBe("");
  expect(writeJson([new Set(), new Date("never")] as unknown as JsonValue)).toBe(
    "[\n  Set(0),\n  Invalid Date\n]",
  );
  const [long] = jsonRows(jsonTree([new Error("x".repeat(600))] as unknown as JsonValue), t);
  expect(long!.note).toBe("107 more characters");
});

const fail = () => {
  throw new TypeError("gone");
};

test("shows what a getter or a toJSON throws in its place, and reads the rest", () => {
  const value = {
    get got() {
      return fail();
    },
    made: { toJSON: fail },
    said: {
      toJSON: () => {
        throw "no";
      },
    },
    fine: 1,
  };
  expect(labels(value)).toEqual([
    "got: TypeError: gone",
    "made: TypeError: gone",
    "said: Error: no",
    "fine: 1",
  ]);
  expect(labels({ toJSON: fail })).toEqual(["TypeError: gone"]);
  expect(jsonSummary({ toJSON: fail } as unknown as JsonValue, t)).toBe("");
  expect(writeJson(value as unknown as JsonValue)).toContain('"got": TypeError: gone,');
});

test("ends at a toJSON that gives a new object holding itself", () => {
  class Node {
    toJSON(): unknown {
      return { self: this };
    }
  }
  const value = [new Node()] as unknown as JsonValue;
  const [first] = jsonTree(value, { expanded: ["/0", "/0/self", "/0/self/self"] });
  expect(first!.children!.map(({ text }) => text)).toEqual(["[Circular]"]);
  expect(writeJson(value).replaceAll(/\s/g, "")).toBe('[{"self":"[Circular]"}]');
  expect(labels(new Node())).toEqual(["self: [Circular]"]);
});

test.each([
  ["a text", "hi", ['"hi"'], ""],
  ["a number", 0, ["0"], ""],
  ["null", null, ["null"], ""],
  ["an empty object", {}, ["{}"], "0 keys"],
  ["an empty list", [], ["[]"], "0 items"],
  ["one entry", { a: 1 }, ["a: 1"], "1 key"],
])("shows %s", (_, value, rows, summary) => {
  expect(labels(value)).toEqual(rows);
  expect(jsonSummary(value as JsonValue, t)).toBe(summary);
});

const random = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

const anyJson = (next: () => number, depth: number): JsonValue => {
  const pick = Math.floor(next() * (depth > 0 ? 8 : 6));
  const texts = ["", "a", '"\\/', "\n\t\u0000", "\uD83D", "é😀", "\u2028"];
  if (pick === 0) return null;
  if (pick === 1) return next() > 0.5;
  if (pick === 2) return (next() - 0.5) * 10 ** Math.floor(next() * 40);
  if (pick < 6) return texts[Math.floor(next() * texts.length)]!;
  const list = Array.from({ length: Math.floor(next() * 5) }, () => anyJson(next, depth - 1));
  return pick === 6
    ? list
    : Object.fromEntries(list.map((entry, index) => [`${index}${anyJson(next, 0)}`, entry]));
};

test("writes 2000 random values letter for letter as JSON.stringify does", () => {
  const next = random(7);
  for (let round = 0; round < 2000; round += 1) {
    const value = anyJson(next, 5);
    expect(writeJson(value)).toBe(JSON.stringify(value, null, 2));
  }
});

test("reads and writes a value that is nested 20,000 levels deep", () => {
  let deep: JsonValue = 1;
  for (let level = 0; level < 20_000; level += 1) deep = [deep];
  expect(labels(deep)).toEqual(["0: 1 item"]);
  expect(writeJson(deep).replaceAll(/\s/g, "")).toBe(`${"[".repeat(20_000)}1${"]".repeat(20_000)}`);
});
