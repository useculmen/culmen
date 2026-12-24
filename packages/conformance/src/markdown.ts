import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/markdown";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export const markdownFixture = {
  source: [
    "## Streaming answer",
    "",
    "Culmen re-parses **only** the _last_ block, with `code` and a [link](https://example.com/docs).",
    "",
    "- First step",
    "- [x] Done step",
    "",
    "1. One",
    "2. Two",
    "",
    "```ts",
    "const settled = blocks.slice(0, -1);",
    "```",
    "",
    "| Package | Size |",
    "|:--------|-----:|",
    "| core    | 1 kB |",
    "",
    "> Quoted ~~old~~ note",
    "",
    "Ask [@Ada](mention:ada) in [#launch](mention:launch).",
    "",
    "---",
    "",
    "Unsafe [link](javascript:alert(1)) and <b>markup</b>.",
  ].join("\n"),
  html: [
    "<h2>Streaming answer</h2>",
    '<p>Culmen re-parses <strong>only</strong> the <em>last</em> block, with <code>code</code> and a <a href="https://example.com/docs">link</a>.</p>',
    '<ul><li>First step</li><li><input type="checkbox" disabled checked aria-label="Done">Done step</li></ul>',
    "<ol><li>One</li><li>Two</li></ol>",
    '<pre tabindex="0"><code data-language="ts"><span data-token="keyword">const</span> settled = blocks.<span data-token="function">slice</span>(<span data-token="number">0</span>, -<span data-token="number">1</span>);</code></pre>',
    '<table><thead><tr><th data-align="start">Package</th><th data-align="end">Size</th></tr></thead><tbody><tr><td data-align="start">core</td><td data-align="end">1 kB</td></tr></tbody></table>',
    "<blockquote><p>Quoted <del>old</del> note</p></blockquote>",
    '<p>Ask <span class="culmen-markdown__mention">@Ada</span> in <span class="culmen-markdown__mention">#launch</span>.</p>',
    "<hr>",
    "<p>Unsafe link and &lt;b&gt;markup&lt;/b&gt;.</p>",
  ].join(""),
};

export interface MarkdownContract extends SpecProps<typeof spec> {
  class?: string;
  title?: string;
  children: string;
}

export type Render = (props: MarkdownContract, container: HTMLElement) => () => void;

export type RenderStream = (container: HTMLElement) => {
  write: (source: string, done: boolean) => Promise<void>;
  dispose: () => void;
};

export const renderMarkdownMarkup: Render = (props, container) => {
  const dispose = renderMarkup(spec)(props, container);
  container.querySelector(".culmen-markdown")!.innerHTML = markdownFixture.html;
  return dispose;
};

const host = () => {
  const element = document.createElement("main");
  element.style.cssText = "inline-size: 30rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

export function describeMarkdown(render: Render, renderStream?: RenderStream) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<MarkdownContract> = {}) => {
    const element = host();
    disposers.push(render({ children: markdownFixture.source, ...overrides }, element));
    return element.querySelector<HTMLElement>(".culmen-markdown")!;
  };

  const layout = (html: string) => {
    const root = mount();
    root.innerHTML = html;
    return root;
  };

  const expected = (props: Partial<MarkdownContract> = {}) => {
    const element = document.createElement("div");
    disposers.push(renderMarkdownMarkup({ ...props, children: markdownFixture.source }, element));
    return element.firstElementChild!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const stream = (renderer: RenderStream) => {
    const element = host();
    const handle = renderer(element);
    disposers.push(handle.dispose);
    return { element, write: handle.write };
  };

  const cases = [{}, ...propCases(spec)];

  describe.each(["light", "dark"])("Markdown in %s mode", (mode) => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount(props);
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("Markdown spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        expect(structure(mount(props))).toEqual(structure(expected(props)));
      },
    );

    test("exposes every documented data attribute", () => {
      const root = mount({ streaming: true });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
      expect(root.getAttribute("aria-busy")).toBe("true");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class and native attributes to the root", () => {
      const root = mount({ class: "app-answer", title: "Answer" });
      expect(root.classList.contains("culmen-markdown")).toBe(true);
      expect(root.classList.contains("app-answer")).toBe(true);
      expect(root.title).toBe("Answer");
    });
  });

  describe("Markdown layout", () => {
    test("scrolls a wide table instead of breaking its words", () => {
      const cells = ["Afternoon", "Wednesday", "Presentation", "Understanding"];
      const row = cells.map((word) => `<td>${word}</td>`).join("");
      const root = layout(`<table><tbody><tr>${row}</tr></tbody></table>`);
      root.parentElement!.style.inlineSize = "12rem";
      const table = root.querySelector("table")!;
      expect(table.scrollWidth).toBeGreaterThan(table.clientWidth);
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      const heights = [...table.querySelectorAll("td")].map((cell) => cell.clientHeight);
      expect(Math.max(...heights)).toBeLessThan(2 * parseFloat(getComputedStyle(table).lineHeight));
    });

    test("keeps bullets and numbers in an app that resets lists", () => {
      const reset = document.createElement("style");
      reset.textContent = "@layer base { ul, ol { list-style: none; } }";
      document.head.prepend(reset);
      disposers.push(() => reset.remove());
      const root = layout("<ul><li>One<ul><li>Two</li></ul></li></ul><ol><li>One</li></ol>");
      expect(
        [...root.querySelectorAll("ul, ol")].map((list) => getComputedStyle(list).listStyleType),
      ).toEqual(["disc", "circle", "decimal"]);
    });

    test.each([
      ["paragraph", "<p>One</p><p>Two</p>", "p:last-child"],
      ["heading", "<h2>One</h2>", "h2"],
      ["list", "<ul><li>One</li><li>Two</li></ul>", "li:last-child"],
      ["nested list", "<ul><li>One<ul><li>Two</li></ul></li></ul>", "li li"],
      ["heading in a list", "<ul><li><h2>One</h2></li></ul>", "h2"],
      ["quote", "<blockquote><p>One</p><p>Two</p></blockquote>", "p:last-child"],
      ["code block", "<pre><code>One</code></pre>", "pre"],
      [
        "table",
        "<table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>",
        "td:last-child",
      ],
    ])("shows one caret at the end of a %s, on its last line", (_name, html, selector) => {
      const root = layout(html);
      const { height } = root.getBoundingClientRect();
      root.dataset.streaming = "";
      expect(
        [root, ...root.querySelectorAll("*")].filter(
          (element) => getComputedStyle(element, "::after").content !== "none",
        ),
      ).toEqual([root.querySelector(selector)]);
      expect(root.getBoundingClientRect().height).toBeCloseTo(height, 0);
    });

    test("spaces the blocks in a quote like the blocks around it", () => {
      const root = layout("<p>A</p><blockquote><p>B</p><p>C</p></blockquote><p>D</p>");
      const boxes = [...root.querySelectorAll("p")].map((block) => block.getBoundingClientRect());
      expect(
        boxes.slice(1).map((box, index) => Math.round(box.top - boxes[index]!.bottom)),
      ).toEqual([12, 12, 12]);
    });
  });

  describe("Markdown safety", () => {
    test("renders raw HTML as text and links only to http and https", () => {
      const root = mount();
      expect(root.querySelector("b, script")).toBeNull();
      for (const link of root.querySelectorAll("a"))
        expect(new URL(link.href).protocol).toMatch(/^https?:$/);
    });
  });

  describe.runIf(renderStream !== undefined)("Markdown streaming", () => {
    test("ends with the same DOM as rendering the whole message at once", async () => {
      const { element, write } = stream(renderStream!);
      const { source } = markdownFixture;
      for (let end = 3; end < source.length; end += 7) await write(source.slice(0, end), false);
      await write(source, true);
      expect(structure(element.firstElementChild!)).toEqual(structure(expected()));
    });

    test("keeps settled blocks in place while the last block grows", async () => {
      const { element, write } = stream(renderStream!);
      await write("First paragraph.\n\nSecond", false);
      const first = element.querySelector("p")!;
      await write("First paragraph.\n\nSecond paragraph grows", false);
      expect(element.querySelector("p")).toBe(first);
      expect(element.querySelectorAll("p")[1]!.textContent).toBe("Second paragraph grows");
    });

    test.each([
      ["list", "- **One**\n- Two", " and more\n- Three", "li"],
      ["table", "| A | B |\n|---|---|\n| 1 | 2 |\n| 3", " | 4 |", "tr"],
      ["code block", "```ts\nconst one = 1;\nconst two", " = 2;\nconst three = 3;", "[data-token]"],
    ])("keeps what a growing %s already shows", async (_name, start, more, selector) => {
      const { element, write } = stream(renderStream!);
      await write(start, false);
      const shown = [...element.querySelectorAll(selector)];
      expect(shown.length).toBeGreaterThan(1);
      await write(start + more, false);
      expect([...element.querySelectorAll(selector)].slice(0, shown.length)).toEqual(shown);
      expect(shown.every((item) => item.isConnected)).toBe(true);
    });

    test("keeps a mention in place while the text around it streams", async () => {
      const { element, write } = stream(renderStream!);
      await write("Ask [@Ada](mention:a", false);
      expect(element.querySelector(".culmen-markdown__mention, a")).toBeNull();
      await write("Ask [@Ada](mention:ada)", false);
      const mention = element.querySelector(".culmen-markdown__mention")!;
      expect(mention.textContent).toBe("@Ada");
      await write("Ask [@Ada](mention:ada) to look.\n\nThen ship", false);
      await write("Ask [@Ada](mention:ada) to look.\n\nThen ship.", true);
      expect(element.querySelector(".culmen-markdown__mention")).toBe(mention);
    });

    test("closes unfinished inline syntax and code fences in the last block", async () => {
      const { element, write } = stream(renderStream!);
      await write("Some **bold", false);
      expect(element.querySelector("strong")!.textContent).toBe("bold");
      await write("Some **bold**\n\n```js\nlet x", false);
      expect(element.querySelector("pre code")!.textContent).toBe("let x");
    });
  });
}
