import { describe, expect, it } from "vitest";
import {
  createMarkdownStream,
  parseMarkdown,
  repairMarkdown,
  type MarkdownBlock,
} from "./markdown.ts";
import { promptToText } from "./prompt.ts";

const source =
  "See [the guide][docs] first.\n\nThen ship it.\n\n[docs]: https://example.com/guide\n";

describe("createMarkdownStream", () => {
  it("resolves a reference link whose definition arrives after the link has settled", () => {
    const write = createMarkdownStream();
    let snapshot = write("");
    for (let end = 1; end <= source.length; end += 5) snapshot = write(source.slice(0, end));
    snapshot = write(source, true);
    expect([...snapshot.settled, ...snapshot.pending]).toEqual(parseMarkdown(source));
    expect(snapshot.settled[0]).toMatchObject({
      children: [
        { text: "See " },
        { type: "link", href: "https://example.com/guide" },
        { text: " first." },
      ],
    });
  });

  it.each([
    ["Total: 1", "Total: 10"],
    ["- Soup\n- Ste", "- Soup\n- Stew"],
    ["Total: 10 **bo", "Total: 10 **bold**"],
  ])("reads finished text again when more is added to it", (before, after) => {
    const write = createMarkdownStream();
    write(before, true);
    expect(write(after, true)).toEqual({ settled: parseMarkdown(after), pending: [] });
  });

  it("keeps the blocks of finished text that did not change", () => {
    const write = createMarkdownStream();
    const [title] = write("# Menu\n\nSoup", true).settled;
    expect(write("# Menu\n\nSoup and stew", true).settled[0]).toBe(title);
  });
});

describe("Markdown with a code block in a list", () => {
  it("adds nothing to code that is still arriving", () => {
    const { pending } = createMarkdownStream()("- Run\n  ```sh\n  pnpm check");
    expect(pending).toMatchObject([
      { items: [{ children: [{ type: "text" }, { type: "code", text: "pnpm check" }] }] },
    ]);
  });
});

describe("Markdown that nests deeply", () => {
  it.each([">".repeat(3000), "- ".repeat(2000), "> ".repeat(60)])(
    "shows it as the text it is",
    (marks) => {
      const deep = `${marks}a`;
      const text = [{ type: "paragraph", children: [{ type: "text", text: deep }] }];
      expect(parseMarkdown(deep)).toEqual(text);
      expect(createMarkdownStream()(deep, true).settled).toEqual(text);
    },
  );

  it("keeps the rest of the source, and what nests a little", () => {
    const types = parseMarkdown(`# Title\n\n${"> ".repeat(60)}a\n\n${"> ".repeat(8)}b`).map(
      ({ type }) => type,
    );
    expect(types).toEqual(["heading", "paragraph", "quote"]);
  });
});

describe("Markdown with very many emphasis marks", () => {
  it("shows the block as the text it is and keeps the rest", () => {
    const marks = "a **b** ".repeat(300).trim();
    expect(parseMarkdown(`*One*\n\n${marks}`)).toEqual([
      {
        type: "paragraph",
        children: [{ type: "emphasis", children: [{ type: "text", text: "One" }] }],
      },
      { type: "paragraph", children: [{ type: "text", text: marks }] },
    ]);
  });

  it("formats a long block with many", () => {
    const [paragraph] = parseMarkdown("a **b** ".repeat(200));
    expect(paragraph).toMatchObject({ type: "paragraph" });
    expect(JSON.stringify(paragraph).match(/strong/g)).toHaveLength(200);
  });
});

const inline = (written: string) => {
  const [paragraph] = parseMarkdown(written);
  return paragraph?.type === "paragraph" ? paragraph.children : [];
};

describe("Markdown mentions", () => {
  it("reads a link to the mention scheme, whatever its label starts with", () => {
    expect(inline("[@Ada](mention:ada) [#launch](mention:launch)")).toEqual([
      { type: "mention", id: "ada", label: "@Ada" },
      { type: "text", text: " " },
      { type: "mention", id: "launch", label: "#launch" },
    ]);
  });

  it.each([
    { label: "Ada Lovelace", value: "ada" },
    { label: "[draft] a\\b", value: "notes (old)\\a(1).ts" },
    { label: "snake_case **name** `x`", value: "release notes" },
    { label: "", value: "a|b__c" },
  ])("reads what PromptEditor writes for $label", ({ label, value }) => {
    const written = promptToText([
      "Ask ",
      { type: "mention", value, label },
      " about [@x](mention:y) and C:\\",
      { type: "mention", value: "c", label: "C" },
    ]);
    expect(inline(written)).toEqual([
      { type: "text", text: "Ask " },
      { type: "mention", id: value, label: `@${label}` },
      { type: "text", text: " about " },
      { type: "text", text: "[" },
      { type: "text", text: "@x](mention:y) and C:" },
      { type: "text", text: "\\" },
      { type: "mention", id: "c", label: "@C" },
    ]);
  });

  it("leaves other schemes, links and code as they were", () => {
    expect(inline(promptToText([{ type: "command", value: "sum", label: "sum" }]))).toEqual([
      { type: "link", href: null, children: [{ type: "text", text: "@sum" }] },
    ]);
    expect(inline("[@Ada](https://example.com/ada)")).toEqual([
      {
        type: "link",
        href: "https://example.com/ada",
        children: [{ type: "text", text: "@Ada" }],
      },
    ]);
    expect(inline("`[@Ada](mention:ada)`")).toEqual([
      { type: "code", text: "[@Ada](mention:ada)" },
    ]);
  });

  it("shows a mention that is still arriving as its text", () => {
    const write = createMarkdownStream();
    const written = "[@Ada](mention:ada)";
    for (let end = 1; end < written.length; end += 1)
      expect(JSON.stringify(write(written.slice(0, end)))).not.toContain('"mention"');
  });

  it("reads a long text full of backslashes and brackets without a pause", () => {
    const hard = [
      `[#](mention:${"\\".repeat(50_000)}\n x`,
      `[#${"\\[#".repeat(50_000)}\n x`,
      `${"[@a](mention:b ".repeat(20_000)}\n x`,
    ];
    const start = performance.now();
    for (const text of hard) repairMarkdown(text);
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it("leaves an escaped bracket and an ordinary link that is arriving alone", () => {
    expect(repairMarkdown("Ask \\[@Ada")).toBe("Ask \\[@Ada");
    expect(repairMarkdown("Ask [@Ada](https://exa")).toBe("Ask [@Ada](https://exa");
    expect(repairMarkdown("- []")).toBe("- []");
    expect(repairMarkdown("Write `[@Ada](men")).toBe("Write `[@Ada](men`");
    expect(repairMarkdown("Ask [@Ada](men")).toBe("Ask @Ada");
  });

  it("reads a citation and hides one that is still arriving", () => {
    const written = "Waits grow [2](cite:retry-guide).";
    expect(inline(written)).toEqual([
      { type: "text", text: "Waits grow " },
      { type: "citation", id: "retry-guide", label: "2" },
      { type: "text", text: "." },
    ]);
    for (const start of ["[2", "[2]"])
      expect(repairMarkdown(`Waits grow ${start}`)).toBe("Waits grow ");
    for (const end of ["(", "(ci", "(cite:", "(cite:retry-gu"])
      expect(repairMarkdown(`Waits grow [2]${end}`)).toBe("Waits grow ");
    expect(repairMarkdown("Waits grow [2](https://a.te")).toBe("Waits grow [2](https://a.te");
    expect(repairMarkdown("See [the guide](ci")).toBe("See [the guide](ci");
  });

  it("never shows the brackets of a mention that is still arriving", () => {
    const write = createMarkdownStream();
    const start = "Ask [@Ada Lovelace](mention:people/ada) or [#launch](mention:launch) first, ";
    const written = `${start}not \`[@x](mention:x)\`.`;
    for (let end = 1; end <= written.length; end += 1) {
      const { settled, pending } = write(written.slice(0, end));
      const shown = JSON.stringify(
        [...settled, ...pending].flatMap((block) =>
          block.type === "paragraph"
            ? block.children.map((node) =>
                node.type === "mention" ? node.label : "text" in node ? node.text : "",
              )
            : [],
        ),
      ).slice(1, -1);
      if (end <= start.length) expect(shown).not.toMatch(/[[\]()]/);
      else expect(shown).toContain("Ask ");
    }
  });
});

const headingIds = (nodes: readonly MarkdownBlock[]): (string | undefined)[] =>
  nodes.flatMap((node) => {
    if (node.type === "heading") return [node.id];
    if (node.type === "quote") return headingIds(node.children);
    if (node.type === "list") return node.items.flatMap(({ children }) => headingIds(children));
    return [];
  });

describe("heading ids", () => {
  it.each([
    [
      "the words in any script",
      ["Übersicht & Ziele", "はじめに", "v2.0 (beta)"],
      ["übersicht-ziele", "はじめに", "v2-0-beta"],
    ],
    ["one of each when headings repeat", ["A", "A", "A 2", "A"], ["a", "a-2", "a-2-2", "a-3"]],
    [
      "the text and no marks",
      ["**Set** `up` [it](https://a.te) [1](cite:x)", "Ask [@Ada](mention:ada)"],
      ["set-up-it", "ask-ada"],
    ],
    ["a word when there is no text", ["???", "", "!"], ["section", "section-2", "section-3"]],
  ])("holds %s", (_, headings, ids) => {
    const nodes = parseMarkdown(headings.map((text) => `## ${text}`).join("\n\n"), {
      headingIds: "a",
    });
    expect(headingIds(nodes)).toEqual(ids.map((id) => `a-${id}`));
  });

  it("gives none unless asked", () => {
    expect(parseMarkdown("# One")[0]).not.toHaveProperty("id");
  });

  it("keeps settled headings while text streams, with the ids of the whole text", () => {
    const text = "# One\n\nText\n\n## Two\n\n> ## Two\n\n- ### Two\n\n## One\n\nEnd\n";
    const write = createMarkdownStream({ headingIds: "a" });
    let first: MarkdownBlock | undefined;
    for (let end = 1; end < text.length; end += 1) {
      const { settled } = write(text.slice(0, end));
      first ??= settled[0];
      if (first) expect(settled[0]).toBe(first);
    }
    const { settled } = write(text, true);
    expect(settled[0]).toBe(first);
    expect(headingIds(settled)).toEqual(["a-one", "a-two", "a-two-2", "a-two-3", "a-one-2"]);
    expect(settled).toEqual(parseMarkdown(text, { headingIds: "a" }));
  });
});
