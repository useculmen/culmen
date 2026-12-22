import { describe, expect, it } from "vitest";
import { createMarkdownStream, parseMarkdown } from "./markdown.ts";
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
});
