import { describe, expect, it } from "vitest";
import { createMarkdownStream, parseMarkdown } from "./markdown.ts";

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
