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
});
