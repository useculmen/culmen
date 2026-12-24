import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Node } from "prosemirror-model";
import { Transform } from "prosemirror-transform";
import { describe, expect, test } from "vitest";
import { compareBlocks, placeChange } from "./changes.ts";
import { createDocumentFormat } from "./format.ts";
import { documentSchema as schema, safeAddress } from "./schema.ts";

const positionOf = (doc: Node, word: string) => {
  let found = -1;
  doc.descendants((node, at) => {
    if (found === -1 && node.isText && node.text!.includes(word))
      found = at + node.text!.indexOf(word);
  });
  return found;
};

const replaceWord = (source: string, word: string, next: string) => {
  const format = createDocumentFormat();
  const doc = format.read(source);
  const at = positionOf(doc, word);
  const marks = doc.nodeAt(at)!.marks;
  const { doc: edited } = new Transform(doc).replaceWith(
    at,
    at + word.length,
    schema.text(next, marks),
  );
  format.follow(doc, edited);
  return format.write(edited);
};

const documents = {
  "setext headings and star lists": "Title\n=====\n\n*  one\n*  two\n\n\nLast line  \nof WORD\n",
  "windows line ends": "# A\r\n\r\nSome WORD\r\n\r\n- x\r\n- y\r\n",
  "front matter": "---\ntitle: x\n---\n\n# WORD\n\ntext\n",
  "a loose list with code inside": "1) one\n\n   ```js\n   let a;\n   ```\n\n2) WORD\n",
  "repeated numbers": "1. a\n1. WORD\n1. c\n",
  "a table with its own widths": "| a   |  b |\n|:----|---:|\n| WORD | 2  |\n| 3 | 4 |\n",
  "link definitions":
    "See [the docs][docs] or WORD.\n\n[docs]: https://a.co\n[two]: https://b.co\n",
  "html and an indented block": "<details>\n<b>x</b>\n</details>\n\n    code here\n\nWORD\n",
  "nested quotes": "> a\n> > b\n>\n> WORD\n",
  "tight headings": "# a\n## b\ntext WORD\n### c\n",
  "underscores and stars": "_a_ *b* __c__ **d** WORD `e` ~~f~~\n",
};

describe("reading and writing Markdown", () => {
  test.each(Object.entries(documents))("gives back %s as it was", (_, source) => {
    const format = createDocumentFormat();
    expect(format.write(format.read(source))).toBe(source);
  });

  test.each(Object.entries(documents))("changes only the edited word in %s", (_, source) => {
    expect(replaceWord(source, "WORD", "Zebra")).toBe(source.replace("WORD", "Zebra"));
  });

  test("escapes typed text that would read as formatting, and nothing else", () => {
    expect(replaceWord("Say WORD now", "WORD", "*this*")).toBe("Say \\*this\\* now");
    expect(replaceWord("Say WORD now", "WORD", "2 * 3 and a_b")).toBe("Say 2 * 3 and a_b now");
  });

  test.each([
    ["a code block", "```js\nlet a;\nrun();\n```\n", "```js\nlet a;\n  run();\n```\n"],
    ["a list", "- x\n\n  ```\n  run();\n  ```\n", "- x\n\n  ```\n    run();\n  ```\n"],
    ["an indented fence", "  ```\n  run();\n  ```\n", "  ```\n    run();\n  ```\n"],
  ])("keeps the spaces a person adds to code in %s", (_, source, expected) => {
    expect(replaceWord(source, "run", "  run")).toBe(expected);
  });

  test.each([
    ["Para one with **bold** text", 7, 17, "emphasis"],
    ["Say this.", 9, 10, "strong"],
    ["| a |\n| --- |\n| x\\|y |", 9, 12, "codeSpan"],
  ] as const)(
    "never changes the words when Markdown cannot format %s",
    (source, from, to, style) => {
      const format = createDocumentFormat();
      const doc = format.read(source);
      const { doc: edited } = new Transform(doc).addMark(from, to, schema.marks[style].create());
      format.follow(doc, edited);
      expect(format.read(format.write(edited)).textContent).toBe(doc.textContent);
    },
  );

  test("keeps a list that starts after an edited one apart from it", () => {
    const format = createDocumentFormat();
    const lists = format.read("- a\n\n* b\n");
    expect(format.read(format.write(lists)).childCount).toBe(2);
  });

  test.each(["javascript:alert(1)", " JavaScript:x", "data:text/html,x", "vbscript:x"])(
    "refuses the address %s",
    (address) => expect(safeAddress(address)).toBeNull(),
  );
});

const place = (source: string, before: string, after: string) => {
  const format = createDocumentFormat();
  const doc = format.read(source);
  const placed = placeChange(
    doc,
    format.text(doc),
    { id: "a", before, after, by: { kind: "agent", id: "planner" } },
    format.readBlocks,
  );
  if (!placed) return null;
  const old = doc.slice(placed.from, placed.to).content.content;
  return compareBlocks(old, placed.nodes, placed.from).map((mark) =>
    mark.kind === "removed"
      ? `-${doc.textBetween(mark.from, mark.to)}`
      : `+${mark.nodes.map((node) => node.textContent).join("")}`,
  );
};

describe("placing changes", () => {
  test("marks only the words that differ", () => {
    expect(place("Go on Tuesday.\n\nThen stop.", "on Tuesday", "on Friday")).toEqual([
      "-Tuesday",
      "+Friday",
    ]);
    expect(place("Pay 31,000 now", "31,000", "16,000")).toEqual(["-31,000", "+16,000"]);
  });

  test("adds a paragraph after the text it repeats", () => {
    expect(place("One.\n\nTwo.", "One.", "One.\n\nMore.")).toEqual(["+More."]);
  });

  test("compares a table cell by cell", () => {
    const table = "| a | b |\n| --- | --- |\n| 1 | x |\n";
    expect(place(table, "| 1 | x |", "| 2 | x |\n| 3 | y |")).toEqual(["-1", "+2", "+3y"]);
  });

  test("counts from the same place when lines end as on Windows", () => {
    const source = "# A\r\n\r\nOne two.\r\n\r\nFive six.\r\n\r\nSeven eight.\r\n";
    expect(place(source, "Seven", "7")).toEqual(["-Seven", "+7"]);
    expect(place(source, "six.\n\nSeven", "6.\n\n7")).toEqual(["-six", "+6", "-Seven", "+7"]);
    expect(place(source, "six.\r\n\r\nSeven", "six.\r\n\r\n7")).toEqual(["-Seven", "+7"]);
  });

  test("finds no place for text that is missing or occurs twice", () => {
    expect(place("a b a", "c", "d")).toBeNull();
    expect(place("a b a", "a", "d")).toBeNull();
    expect(place("a", "", "d")).toBeNull();
  });
});

test("nothing outside this folder imports ProseMirror or loads this engine at once", () => {
  const packages = join(import.meta.dirname, "../../../..");
  const eager = globSync("{core,solid,react}/src/**/*.{ts,tsx}", { cwd: packages })
    .filter((file) => !file.startsWith("core/src/engines/document/"))
    .filter((file) => !/\.(?:test|test-d|stories)\.tsx?$/.test(file))
    .filter((file) => {
      const code = readFileSync(join(packages, file), "utf8");
      return (
        code.includes("prosemirror-") ||
        /^(?:import|export) (?!type )[^;]*from "[^"]*(?:engines|\.\.)\/document(?:\/[^"]*)?"/m.test(
          code,
        )
      );
    });
  expect(eager).toEqual([]);
});
