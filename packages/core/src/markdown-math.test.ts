import { describe, expect, it } from "vitest";
import {
  createMarkdownStream,
  parseMarkdown,
  type MarkdownBlock,
  type MarkdownInline,
} from "./markdown.ts";

const drawing = { math: true, diagrams: true };

const inlines = (source: string): MarkdownInline[] =>
  parseMarkdown(source, drawing).flatMap(
    (block) => ("children" in block ? block.children : []) as MarkdownInline[],
  );

const formulas = (source: string) =>
  inlines(source).flatMap((node) => (node.type === "math" ? [node.text] : []));

const plainText = (source: string) => [
  { type: "paragraph", children: [{ type: "text", text: source }] },
];

const math = (text: string, source: string) => ({ type: "math", text, source, display: true });

describe("inline math", () => {
  it.each([
    ["The area is $\\pi r^2$.", ["\\pi r^2"]],
    ["The area is \\(\\pi r^2\\).", ["\\pi r^2"]],
    ["For $n$ items, the $n$th costs $O(1)$", ["n", "n", "O(1)"]],
    ["Pick $k$-means with $x$, $y$ or ($z$)", ["k", "x", "y", "z"]],
    [
      "It is $5$ or $2x$ or $2\\pi rh$ or $5 \\text{ km}$",
      ["5", "2x", "2\\pi rh", "5 \\text{ km}"],
    ],
    ["It costs \\$5 and $x$", ["x"]],
    ["It costs $5 and $x$ is free", ["x"]],
    ["A price in math: $p = \\$5$", ["p = \\$5"]],
    ["Then $$x = 1$$ holds", ["x = 1"]],
    [
      "Take $f(x)$, $f'$, $f' + g'$, $(a, b)$ and $\\{1, 2\\}$",
      ["f(x)", "f'", "f' + g'", "(a, b)", "\\{1, 2\\}"],
    ],
    ["From $[0, 1)$ to $(0, 1]$ or $[0,1[$", ["[0, 1)", "(0, 1]", "[0,1["]],
    ["From $]0, 1]$ to $]a,b[$ or $]-\\infty, 0[$", ["]0, 1]", "]a,b[", "]-\\infty, 0["]],
    ['The $\\text{"a" (b}$ mark', ['\\text{"a" (b}']],
    ["Then \\[x = 1\\] holds", ["x = 1"]],
    ["Over\ntwo $a +\nb$ lines", ["a +\nb"]],
  ])("reads %j", (source, expected) => {
    expect(formulas(source)).toEqual(expected);
  });

  it.each([
    "It costs $5 and $10 today",
    "Between $5-$10 a month",
    "Pay $5/month, or US$ 6 and A$7",
    "It is $20 per seat, then 20$ more",
    "Set $HOME and $PATH first",
    "A lone $ and another $ sign",
    "Never $ x$ or $x $ or $$",
    "$$$ is expensive, $$$$ more so",
    "a$b$c",
    "Prices are in dollars ($), euros (€) or pesos ($).",
    'Set "$HOME" and "$"',
    'Set "$HOME_DIR" and "$"',
    "Set '$HOME' and '$'",
    "Set “$HOME” and “$”",
    "US dollars ($) and Canadian dollars (C$)",
    "Pay in $, € or A$",
    "Write [$] or [$], then ($HOME) or ($)",
    "Cheap ($$), fair ($$)",
    "Cheap is $$ and fancy is $$$",
  ])("leaves %j as text", (source) => {
    expect(formulas(source)).toEqual([]);
    expect(
      inlines(source)
        .map((node) => ("text" in node ? node.text : "?"))
        .join(""),
    ).toBe(source);
  });

  it("leaves escaped brackets of a link, code and bold dollar signs alone", () => {
    expect(formulas("Write **$** or **$**")).toEqual([]);
    expect(formulas("\\[docs\\](https://example.com) \\[ \\] `$x$` ``\\(y\\)``")).toEqual([]);
  });

  it("does not read emphasis or links in a formula", () => {
    expect(inlines("*a $x*y$ b* and $a_1 + b_1$ and $[1](x)$")).toEqual([
      {
        type: "emphasis",
        children: [
          { type: "text", text: "a " },
          { type: "math", text: "x*y", source: "$x*y$", display: false },
          { type: "text", text: " b" },
        ],
      },
      { type: "text", text: " and " },
      { type: "math", text: "a_1 + b_1", source: "$a_1 + b_1$", display: false },
      { type: "text", text: " and " },
      { type: "math", text: "[1](x)", source: "$[1](x)$", display: false },
    ]);
  });

  it("reads math in headings, lists and tables", () => {
    const found = JSON.stringify(
      parseMarkdown("# $a$\n\n- **$b$**\n\n| $c$ |\n|---|\n| \\(d\\) |", drawing),
    );
    expect([...found.matchAll(/"math","text":"(.)"/g)].map(([, text]) => text)).toEqual([
      ..."abcd",
    ]);
  });
});

describe("block math", () => {
  it.each([
    ["$$\nx = 1\n$$", "x = 1"],
    ["$$x = 1$$", "x = 1"],
    ["\\[\nx = 1\n\\]", "x = 1"],
    ["\\[ x = 1 \\]", "x = 1"],
    ["$$\na = 1\n\nb = 2\n$$", "a = 1\n\nb = 2"],
  ])("reads %j", (source, text) => {
    expect(parseMarkdown(source, drawing)).toEqual([math(text, source)]);
  });

  it("ends the paragraph before it, and keeps the one after it", () => {
    expect(parseMarkdown("So:\n$$\nx\n$$\nThen done.", drawing)).toEqual([
      { type: "paragraph", children: [{ type: "text", text: "So:" }] },
      math("x", "$$\nx\n$$"),
      { type: "paragraph", children: [{ type: "text", text: "Then done." }] },
    ]);
  });

  it("reads lines of signs in a formula, not a heading or a list", () => {
    expect(parseMarkdown("So:\n$$\na\n=\n- b\n$$", drawing)).toEqual([
      plainText("So:")[0],
      math("a\n=\n- b", "$$\na\n=\n- b\n$$"),
    ]);
  });

  it("reads a math fence, and one in a list item", () => {
    expect(parseMarkdown("```math\nx\n```", drawing)).toEqual([math("x", "x")]);
    expect(parseMarkdown("1. So\n\n   $$\n   x\n   $$", drawing)).toMatchObject([
      { items: [{ children: [{ type: "paragraph" }, { type: "math", text: "x" }] }] },
    ]);
  });

  it("leaves marks that never close as text", () => {
    expect(parseMarkdown("$$\nx = 1", drawing)).toEqual(plainText("$$\nx = 1"));
  });
});

describe("diagrams", () => {
  it("reads a mermaid fence, and keeps other languages as code", () => {
    expect(parseMarkdown("```mermaid\ngraph TD\n```\n\n```ts\nx\n```", drawing)).toEqual([
      { type: "diagram", text: "graph TD" },
      { type: "code", language: "ts", text: "x" },
    ]);
  });
});

const quotedFence = (language: string) =>
  parseMarkdown(`> \`\`\`${language}\n> a\n> \`\`\`\nafter`, drawing);

describe("quotes that end with a fence", () => {
  it("leaves the line after a drawn fence out of the quote, as after code", () => {
    const after = { type: "paragraph", children: [{ type: "text", text: "after" }] };
    expect(quotedFence("ts")).toMatchObject([{ children: [{ type: "code" }] }, after]);
    expect(quotedFence("mermaid")).toEqual([
      { type: "quote", children: [{ type: "diagram", text: "a" }] },
      after,
    ]);
  });
});

describe("without the options", () => {
  it("reads math and diagrams as it did before", () => {
    expect(parseMarkdown("```mermaid\na\n```\n\n```math\nb\n```\n\n$x*y*z$")).toEqual([
      { type: "code", language: "mermaid", text: "a" },
      { type: "code", language: "math", text: "b" },
      {
        type: "paragraph",
        children: [
          { type: "text", text: "$x" },
          { type: "emphasis", children: [{ type: "text", text: "y" }] },
          { type: "text", text: "z$" },
        ],
      },
    ]);
  });
});

const last = (source: string): MarkdownBlock => {
  const { settled, pending } = createMarkdownStream(drawing)(source);
  return [...settled, ...pending].at(-1)!;
};

describe("streaming math and diagrams", () => {
  it.each([
    ["$$\nx_1 = \\fr", "x_1 = \\fr"],
    ["\\[\nx = 1\n\ny", "x = 1\n\ny"],
    ["So:\n\\[ x", "x"],
    ["```math\nx", "x"],
  ])("marks the unfinished %j as open", (source, text) => {
    expect(last(source)).toMatchObject({ type: "math", text, open: true });
  });

  it("marks an unfinished diagram as open, also in a list", () => {
    expect(last("```mermaid\ngraph")).toEqual({ type: "diagram", text: "graph", open: true });
    expect(last("- See\n  ```mermaid\n  graph")).toMatchObject({
      items: [{ children: [{ type: "text" }, { type: "diagram", text: "graph", open: true }] }],
    });
    expect(last("- See\n  ```mermaid\n  graph\n  ```")).not.toHaveProperty(
      "items.0.children.1.open",
    );
  });

  it("keeps the source of an unfinished inline formula as written", () => {
    expect(last("So **the $x_1 + \\alpha")).toEqual({
      type: "paragraph",
      children: [
        { type: "text", text: "So " },
        {
          type: "strong",
          children: [
            { type: "text", text: "the " },
            {
              type: "math",
              text: "x_1 + \\alpha",
              source: "$x_1 + \\alpha",
              display: false,
              open: true,
            },
          ],
        },
      ],
    });
  });

  it.each(["It costs $5", "It costs $5 for each", "Set $HOME", "A $"])(
    "does not take %j for a formula",
    (source) => expect(last(source)).toEqual(plainText(source)[0]),
  );

  const answer =
    "Take $x_1$ and \\(y\\), at $5 each.\n\n$$\n\\frac{a}{b}\n\nc\n$$\n\n- One $a*b$\n- ```mermaid\n  graph TD\n  ```\n\n```mermaid\ngraph LR\n```\n\n\\[\nz\n\\]\n\nDone **now**.";

  it.each([
    answer,
    "$$\nx^2\n$$, where x is y.",
    "$$\nx^2\n$$.\n\nMore",
    "$$\nx^2\n$$ (1)\n\nMore",
    "So:\n$$\nx^2\n$$, where x is y.\n\nMore",
    "Text\n$$ is slang\n\nMore",
    "A\n\\[x\\] and more",
    "**A\n$$\nx\n$$\n\nMore",
    "So:\n$$\na\n=\nb\n$$\n\nMore",
    "> ```mermaid\n> graph TD\n\nafter",
    "> ```math\n> x\n\nafter",
    "- a\n  ```mermaid\n  graph TD\n\nafter",
    "- a\n  ```mermaid\n  graph TD\n- b\n\nafter",
    "- x\n\n  $$\n  a\n  $$, more\n\nend",
    "> $$\n> a\n\nend",
  ])("ends with what the whole text gives, and keeps what has settled, for %j", (whole) => {
    const write = createMarkdownStream(drawing);
    let settled: readonly MarkdownBlock[] = [];
    for (let end = 1; end <= whole.length; end += 1) {
      const next = write(whole.slice(0, end)).settled;
      settled.forEach((block, index) => expect(next[index]).toBe(block));
      settled = next;
    }
    expect(write(whole, true).settled).toEqual(parseMarkdown(whole, drawing));
  });
});

describe("hostile text", () => {
  const codeRuns = Array.from({ length: 300 }, (_, index) => `a${"`".repeat(index + 1)}`).join("");

  it.each([
    ["$"],
    ["\\("],
    ["\\["],
    ["$$"],
    ["\n$$ a"],
    ["\n\\[a"],
    ["`$"],
    ["$a "],
    ["**$a"],
    [`a${"`".repeat(50_000)}`],
    ["\\[ a\n\n", "\\]"],
    ["\\[ a\n", "\n\n\\]"],
    ["\\[\na\n\n", "\\]"],
    ["\\[\na\n\n", "\\] a"],
    ["\\[\na\n\n", `\\]${" ".repeat(20_000)}a`],
    ["$$ a\n\n"],
    ["a\n$$ a\n\n", "$$"],
    ["a\n$$\na\n\n", "$$ a"],
    ["\\[ a\n\n$$ a\n\n", "$$ a \\]"],
    ["a\n\\[ a\n# a\n", "\n\\]"],
    ["\\( a\n\n", "\\)"],
    ["- \\[ a\n\n", "\\]"],
    ["> \\[ a\n>\n", "> \\]"],
    [codeRuns],
  ])(
    "reads very many %j before %j in good time",
    (marks, end = "") => {
      const source = marks.repeat(Math.ceil(50_000 / marks.length)) + end;
      const start = performance.now();
      parseMarkdown(source, drawing);
      createMarkdownStream(drawing)(source);
      expect(performance.now() - start).toBeLessThan(2000);
    },
    20_000,
  );

  it("reads a long open formula that streams in small chunks in good time", () => {
    const source = `So:\n\\[\n${"a\n\n\\[ b\n".repeat(600)}\\], c`;
    const write = createMarkdownStream(drawing);
    const start = performance.now();
    for (let end = 10; end < source.length; end += 10) write(source.slice(0, end));
    expect(performance.now() - start).toBeLessThan(4000);
    expect(write(source, true).settled).toEqual(parseMarkdown(source, drawing));
  }, 20_000);
});
