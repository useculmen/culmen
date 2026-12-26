import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/markdown";
import { headingItems, propCases, type SpecProps } from "@culmen/core";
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
  headingIds?: string;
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
      ["diagram", "<figure><pre><code>One</code></pre></figure>", "pre"],
      [
        "formula",
        '<ul><li>One<span class="culmen-markdown__formula" data-display>$$x</span></li></ul>',
        "span",
      ],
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

  describe.runIf(renderStream !== undefined)("Markdown heading ids", () => {
    test("gives its headings ids only when asked", () => {
      const children =
        "# Report\n\nText.\n\n## Next steps\n\n> ## Next steps\n\n- ### What's `new`?";
      const headings = (props: Partial<MarkdownContract>) =>
        [...mount({ children, ...props }).querySelectorAll("h1, h2, h3")].map((heading) =>
          heading.getAttribute("id"),
        );
      expect(headings({})).toEqual([null, null, null, null]);
      expect(headings({ headingIds: "doc" })).toEqual([
        "doc-report",
        "doc-next-steps",
        "doc-next-steps-2",
        "doc-whats-new",
      ]);
    });

    test("leaves the citations of a heading out of its item", () => {
      const root = mount({
        children: "## Next steps [1](cite:guide)\n\n## Plan **now [2](cite:guide)**",
        headingIds: "doc",
      });
      expect(headingItems(root).map(({ label }) => label)).toEqual(["Next steps", "Plan now"]);
      expect(root.querySelector("h2")!.textContent).toBe("Next steps [1]");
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

const drawnSource = [
  "Take $x^2$ and \\(y_1\\), at $5 each or $10 for two.",
  "",
  "$$",
  "\\frac{a}{b}",
  "$$",
  "",
  "```mermaid",
  "flowchart LR",
  "  accTitle: Two steps",
  "  A --> B",
  "```",
  "",
  "Then <b>done</b>.",
].join("\n");

const address = "https://culmen.invalid/";

const refusedFormulas = [
  "\\href{javascript:alert(1)}{x}",
  `\\url{${address}}`,
  `\\includegraphics{${address}a.png}`,
  "\\htmlData{onclick=alert(1)}{x}",
  "\\class{culmen-button}{x}",
  "\\id{root}{x}",
  `\\style{background: url(${address})}{x}`,
  "\\ref{root}",
  "\\def\\a{\\a\\a}\\a",
];

const longBody = "x".repeat(1000);

const growingFormulas = {
  "a long macro": `\\def\\a{${longBody}}${"\\a".repeat(60)}`,
  "a longer macro": `\\def\\a{${longBody.repeat(5)}}${"\\a".repeat(60)}`,
  "a long command": `\\newcommand{\\longer}{${longBody}}${"\\longer ".repeat(60)}`,
  "a global macro in another": `{\\gdef\\a{${longBody}}}\\def\\b{\\a\\a\\a\\a}${"\\b".repeat(20)}`,
  "a macro with a second name": `\\def\\a{${longBody}}\\let\\b\\a${"\\b".repeat(60)}`,
  "a repeated long argument": `\\def\\a#1{${"#1".repeat(2000)}}\\a{${longBody.repeat(5)}}`,
  "an argument that doubles": "\\def\\a#1{\\a{#1#1}}\\a{x}",
  "an expanded macro that doubles": `\\edef\\a{xx}${"\\edef\\a{\\a\\a}".repeat(8)}${"\\a".repeat(60)}`,
};

const formulasWithMacros = [
  ["\\newcommand{\\size}[1]{\\left\\|#1\\right\\|}\\size{\\size{x}+y}", "‖‖x‖+y‖"],
  ["\\def\\sq#1{#1^2+#1}\\sq{a}+\\sq b", "a2+a+b2+b"],
  ["\\def\\pair#1;#2.{#2#1}\\pair{a}{b};c.", "cab"],
  ["\\def\\f#1{\\def\\g##1{#1##1}}\\f{a}\\g{b}{\\gdef\\h{c}}\\h", "abc"],
  ["\\let\\b\\alpha\\b", "α"],
];

const tamedFormulas = [
  "\\text{<img src=x onerror=alert(1)>}",
  "\\color{white}{x}",
  "\\colorbox{black}{x}",
  "\\rule{9999em}{9999em}",
];

const hostileDiagrams = [
  `flowchart LR\n  A["<img src=${address}a.png onerror=alert(1)><script>alert(1)</script>"] --> B`,
  `flowchart LR\n  A --> B\n  click A "javascript:alert(1)"\n  click B href "${address}"`,
  "flowchart LR\n  A --> B\n  click A call alert(1)",
  `flowchart LR\n  A@{ img: "${address}a.png", label: "x" }`,
  `%%{init: {"securityLevel": "loose", "theme": "forest", "htmlLabels": true, "themeCSS": "@import url(${address})", "themeVariables": {"primaryColor": "#ff0000"}}}%%\nflowchart LR\n  A --> B`,
  "---\nconfig:\n  securityLevel: loose\n  theme: dark\n---\nflowchart LR\n  A --> B",
];

const pictureOf = async (element: Element) => {
  const { src } = element.querySelector("img")!;
  expect(src).toMatch(/^data:image\/svg\+xml,/);
  const markup = await (await fetch(src)).text();
  return new DOMParser().parseFromString(markup, "image/svg+xml");
};

const fills = (picture: Document) =>
  [...picture.querySelectorAll(".node rect")].map((node) => node.getAttribute("fill"));

const shows = (element: Element, selector: string, count = 1) =>
  expect.poll(() => element.querySelectorAll(selector).length, { timeout: 10_000 }).toBe(count);

export function describeDrawnMarkdown(renderer: RenderStream) {
  const disposers: (() => void)[] = [];

  const start = () => {
    document.body.classList.add("culmen");
    const element = host();
    const { write, dispose } = renderer(element);
    disposers.push(dispose);
    return { element, write };
  };

  const draw = async (source: string) => {
    const { element, write } = start();
    await write(source, true);
    return element;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe("Markdown math", () => {
    test("draws formulas as MathML and leaves prices as text", async () => {
      const element = await draw(drawnSource);
      await shows(element, "math", 3);
      expect(element.querySelector("p")!.textContent).toMatch(/at \$5 each or \$10 for two\.$/);
      expect(element.querySelectorAll("msup, msub, mfrac")).toHaveLength(3);
      expect(element.querySelector("math[display=block] mfrac")).not.toBeNull();
      expect(element.querySelector("b")).toBeNull();
      expect(element.textContent).toContain("<b>done</b>");
    });

    test.each(refusedFormulas)("shows %s as its source", async (formula) => {
      const element = await draw(`$1$\n\n$$${formula}$$`);
      await shows(element, "pre");
      expect(element.querySelector("pre")!.textContent).toBe(`$$${formula}$$`);
      expect(element.querySelectorAll("math")).toHaveLength(1);
      expect(element.querySelector("a, img, [id], [class=culmen-button]")).toBeNull();
    });

    test.each(Object.entries(growingFormulas))(
      "shows a formula with %s as its source in good time",
      async (_, formula) => {
        await shows(await draw("$1$"), "math");
        const before = performance.now();
        const element = await draw(`$$${formula}$$`);
        await shows(element, "pre");
        expect(performance.now() - before).toBeLessThan(3000);
        expect(element.textContent).toBe(`$$${formula}$$`);
      },
      60_000,
    );

    test.each(formulasWithMacros)("draws the macros of %s", async (formula, text) => {
      const element = await draw(`$$${formula}$$`);
      await shows(element, "math");
      expect(element.textContent!.replace(/[\s\u2061-\u2064]/g, "")).toBe(text);
    });

    test("strikes out nested terms in good time", async () => {
      await shows(await draw("$1$"), "math");
      const depth = 12;
      const before = performance.now();
      const element = await draw(`$$${"\\cancelto{0}{".repeat(depth)}x${"}".repeat(depth)}$$`);
      await shows(element, "math");
      expect(performance.now() - before).toBeLessThan(3000);
      expect(element.querySelectorAll("[data-math~=upstrike]")).toHaveLength(depth);
    }, 60_000);

    test.each(tamedFormulas)("draws %s with nothing but plain MathML", async (formula) => {
      const element = await draw(`$$${formula}$$`);
      await shows(element, "math");
      const math = element.querySelector("math")!;
      for (const part of [math, ...math.querySelectorAll("*")]) {
        expect(part.namespaceURI).toBe("http://www.w3.org/1998/Math/MathML");
        expect(part.getAttributeNames().join(" ")).not.toMatch(/\bon|class|color|mathb/);
        expect(part.getAttribute("style") ?? "").not.toMatch(/url|(?<!-)color:/i);
      }
      expect(math.parentElement!.getBoundingClientRect().width).toBeLessThanOrEqual(480);
    });

    test("shows a formula that is not valid as its source", async () => {
      const element = await draw("A $\\frac{1}{$ and $1$\n\n$$\n\\nothing\n$$");
      await shows(element, "math");
      expect(element.querySelector("p code")!.textContent).toBe("$\\frac{1}{$");
      expect(element.querySelector("pre")!.textContent).toBe("$$\n\\nothing\n$$");
    });

    test("keeps drawn formulas while an unfinished one shows its source", async () => {
      const { element, write } = start();
      await write("So $x^2$.\n\n$$\n\\frac{a}", false);
      await shows(element, "math");
      const [first] = element.querySelectorAll("math");
      const last = element.querySelector("[data-display]")!;
      expect(last.textContent).toBe("$$\n\\frac{a}");
      expect(element.querySelector("code, merror")).toBeNull();
      await write("So $x^2$.\n\n$$\n\\frac{a}{b}\n$$\n\nThen", false);
      await shows(element, "math", 2);
      const [, second] = element.querySelectorAll("math");
      await write("So $x^2$.\n\n$$\n\\frac{a}{b}\n$$\n\nThen $y$ is", false);
      expect([...element.querySelectorAll("math")].slice(0, 2)).toEqual([first, second]);
      expect(element.querySelector("[data-display]")).toBe(last);
      expect(first!.isConnected && second!.isConnected).toBe(true);
    });

    test("leaves room above and below a formula in a line, which keeps its height", async () => {
      const element = await draw("Retry $n$ and $a$\n\nRetry n and a");
      await shows(element, "math", 2);
      for (const formula of element.querySelectorAll(".culmen-markdown__formula")) {
        const box = formula.getBoundingClientRect();
        const math = formula.querySelector("math")!.getBoundingClientRect();
        expect(math.top - box.top).toBeGreaterThan(1.5);
        expect(box.bottom - math.bottom).toBeGreaterThan(1.5);
      }
      const [drawn, plain] = [...element.querySelectorAll("p")].map((line) => line.offsetHeight);
      expect(drawn! - plain!).toBeLessThanOrEqual(1);
    });

    test("scrolls a wide formula in its own box, which then takes the focus", async () => {
      const wide = Array.from({ length: 60 }, (_, index) => `x_{${index}}`).join(" + ");
      const element = await draw(`So $${wide}$ and $x$\n\n$$${wide}$$`);
      element.style.inlineSize = "18rem";
      await shows(element, ".culmen-markdown__formula[tabindex='0']", 2);
      expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
      element.style.inlineSize = "400rem";
      await shows(element, ".culmen-markdown__formula[tabindex]", 0);
    });
  });

  describe("Markdown diagrams", () => {
    test("draws a named picture and keeps the source at hand", async () => {
      const element = await draw(drawnSource);
      await shows(element, "img");
      const image = element.querySelector("img")!;
      expect(image.alt).toBe("Two steps");
      await expect.poll(() => image.naturalWidth).toBeGreaterThan(0);
      expect(element.querySelector("details:not([open]) code")!.textContent).toContain("A --> B");
      expect(element.querySelector("svg")).toBeNull();
    });

    test.each(hostileDiagrams)("draws only an inert picture for %j", async (diagram) => {
      const plain = await draw("```mermaid\nflowchart LR\n  A --> B\n```");
      await shows(plain, "img");
      const element = await draw(`\`\`\`mermaid\n${diagram}\n\`\`\``);
      await shows(element, "img");
      await new Promise((resolve) => setTimeout(resolve, 100));
      const names = performance.getEntriesByType("resource").map(({ name }) => name);
      expect(names.filter((name) => name.startsWith(address))).toEqual([]);
      expect(element.querySelector("a, svg, script, iframe")).toBeNull();
      const picture = await pictureOf(element);
      expect(picture.querySelector("script, foreignObject, style, iframe")).toBeNull();
      for (const part of picture.querySelectorAll("*")) {
        expect(part.getAttributeNames().filter((name) => name.startsWith("on"))).toEqual([]);
        expect(part.getAttribute("href") ?? "").not.toMatch(/^\s*javascript:/i);
      }
      const [usual] = fills(await pictureOf(plain));
      expect(fills(picture).every((fill) => fill === usual)).toBe(true);
    });

    test("shows a diagram that is unfinished or not valid as its source", async () => {
      const { element, write } = start();
      await write("```mermaid\nflowchart LR\n  A --", false);
      expect(element.querySelector("pre")!.textContent).toBe("flowchart LR\n  A --");
      await write(
        "```mermaid\nflowchart LR\n  A --\n```\n\n```mermaid\nflowchart LR\n  A\n```",
        true,
      );
      await shows(element, "img");
      expect(element.querySelector("figure:first-child > pre")!.textContent).toBe(
        "flowchart LR\n  A --",
      );
    });

    test("draws again for the other mode, and not for more text", async () => {
      document.body.dataset.mode = "light";
      const { element, write } = start();
      await write(drawnSource, false);
      await shows(element, "img");
      const image = element.querySelector("img")!;
      const light = image.src;
      await write(`${drawnSource}\n\nMore`, false);
      expect(element.querySelector("img")).toBe(image);
      document.body.dataset.mode = "dark";
      await expect.poll(() => image.src).not.toBe(light);
      expect(element.querySelector("img")).toBe(image);
    });

    test("scrolls a wide diagram in its own box, which then takes the focus", async () => {
      const element = await draw(
        "```mermaid\nflowchart LR\n  A --> B --> C --> D --> E --> F\n```",
      );
      element.style.inlineSize = "18rem";
      await shows(element, ".culmen-markdown__diagram[tabindex='0']");
      expect(element.scrollWidth).toBeLessThanOrEqual(element.clientWidth);
    });
  });

  test.each(["light", "dark"])("drawn Markdown passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    const element = await draw(drawnSource);
    element.style.inlineSize = "18rem";
    await shows(element, "math, img", 4);
    const { violations } = await axe.run(document.body);
    expect(violations.map(({ id }) => id)).toEqual([]);
  });
}
