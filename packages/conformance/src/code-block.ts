import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/code-block";
import { highlightCode, propCases, type SpecProps } from "@culmen/core";
import { addLines, foldLabel, type LinedContract } from "./lines.ts";
import axe from "axe-core";
import { drawnIcon, renderMarkup, structure } from "./markup.ts";
import { scrollPast } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface CodeBlockContract extends SpecProps<typeof spec>, LinedContract {
  language?: string;
  fileName?: string;
  copyLabel: string;
  children: string;
  class?: string;
}

export type Render = (props: CodeBlockContract, container: HTMLElement) => () => void;

export const renderCodeBlockMarkup: Render = ({ copyLabel, ...lined }, container) => {
  const { startLine: _, markedLines: __, foldAfter: ___, ...props } = lined;
  const fold = foldLabel(lined, props.children);
  const dispose = renderMarkup(spec)({ ...props, ...fold }, container);
  if (!("foldLabel" in fold)) container.querySelector(".culmen-code-block__fold")!.remove();
  container.querySelector(".culmen-code-block__copy")!.setAttribute("aria-label", copyLabel);
  const target = container.querySelector<HTMLElement>(".culmen-code-block__code")!;
  const tokens = (props.language && highlightCode(props.children, props.language)) || [
    { text: props.children, kind: null },
  ];
  addLines(target, lined, tokens, ({ text, kind }) => {
    if (!kind) return text;
    const span = document.createElement("span");
    span.dataset["token"] = kind;
    span.textContent = text;
    return span;
  });
  return dispose;
};

const code =
  "const stream = createMarkdownStream();\nfor await (const chunk of response) render(stream(text += chunk));\nrender(stream(text, true));";

const commented = "/* retries\n   the upload */\nconst url = `a\nb`;\nawait retry(url);\n";

const lined: Partial<CodeBlockContract>[] = [
  { fileName: "retry.ts" },
  { lineNumbers: true, startLine: 98, markedLines: [99] },
  { markedLines: [2] },
  { foldAfter: 2 },
  { lineNumbers: true, foldAfter: 2, markedLines: [1], fileName: "retry.ts" },
];

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 20rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

export function describeCodeBlock(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<CodeBlockContract> = {}) => {
    const element = host();
    disposers.push(
      render({ language: "ts", copyLabel: "Copy", children: code, ...overrides }, element),
    );
    const root = element.querySelector<HTMLElement>(".culmen-code-block")!;
    const part = (name: string) => root.querySelector<HTMLElement>(`.culmen-code-block__${name}`)!;
    return { root, copy: part("copy"), pre: part("pre"), status: part("status") };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
    vi.restoreAllMocks();
  });

  const cases: Partial<CodeBlockContract>[] = [...propCases(spec), ...lined];

  describe.each(["light", "dark"])("CodeBlock in %s mode", (mode) => {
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

  describe("CodeBlock spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderCodeBlockMarkup(
            { language: "ts", copyLabel: "Copy", children: code, ...props },
            expected,
          ),
        );
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("keeps long lines on one scrolling line, which the keyboard can reach", () => {
      const { pre } = mount();
      expect(pre.scrollWidth).toBeGreaterThan(pre.clientWidth);
      expect(pre.tabIndex).toBe(0);
    });

    test("wraps long lines when wrap is set", () => {
      const { pre } = mount({ wrap: true });
      expect(pre.scrollWidth).toBe(pre.clientWidth);
    });

    test("colors each kind of token apart from plain code", () => {
      const { pre } = mount();
      const color = (selector: string) => getComputedStyle(pre.querySelector(selector)!).color;
      const colors = new Set(
        ["keyword", "function"].map((kind) => color(`[data-token="${kind}"]`)),
      );
      expect(colors.size).toBe(2);
      expect(colors.has(getComputedStyle(pre).color)).toBe(false);
      expect(pre.textContent).toBe(code);
    });

    test("keeps the header in view while the page scrolls past it", () => {
      const root = mount().root;
      const header = root.querySelector(".culmen-code-block__header")!;
      const body = root.querySelector<HTMLElement>(".culmen-code-block__pre")!;
      expect(scrollPast(header, root.parentElement!, body)).toBe(true);
    });

    test("draws no empty bar over code without a file name or a language", () => {
      const { root, pre } = mount({ language: "" });
      const copy = root.querySelector(".culmen-code-block__copy")!.getBoundingClientRect();
      const { top, bottom, right } = pre.getBoundingClientRect();
      expect(top - root.getBoundingClientRect().top).toBeLessThan(2);
      expect(copy.top).toBeGreaterThan(top);
      expect(copy.bottom).toBeLessThan(bottom);
      expect(copy.left).toBeGreaterThanOrEqual(right);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("numbers lines from the start line without putting numbers in the text", () => {
      const { pre } = mount({ children: commented, lineNumbers: true, startLine: 8 });
      const lines = [...pre.querySelectorAll<HTMLElement>(".culmen-code-block__line")];
      expect(lines.map((line) => line.dataset["line"])).toEqual(["8", "9", "10", "11", "12"]);
      expect(getComputedStyle(lines[0]!, "::before").content).toContain('"8"');
      expect(pre.textContent).toBe(commented);
      const selection = getSelection()!;
      selection.selectAllChildren(pre.firstElementChild!);
      expect(selection.toString().trimEnd()).toBe(commented.trimEnd());
      selection.removeAllRanges();
    });

    test("keeps the color of a token that spans lines", () => {
      const { pre } = mount({ children: commented, lineNumbers: true });
      const colors = (kind: string) =>
        [...pre.querySelectorAll(`[data-token="${kind}"]`)].map((token) => [
          token.textContent,
          getComputedStyle(token).color,
        ]);
      const [first, second] = colors("comment");
      expect([first![0], second![0]]).toEqual(["/* retries\n", "   the upload */"]);
      expect(second![1]).toBe(first![1]);
      expect(colors("string").map(([text]) => text)).toEqual(["`a\n", "b`"]);
    });

    test("lines up the numbers of marked and unmarked lines", () => {
      const { pre } = mount({ lineNumbers: true, markedLines: [2] });
      const starts = [...pre.querySelectorAll<HTMLElement>(".culmen-code-block__line")].map(
        (line) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          return range.getClientRects()[0]!.left;
        },
      );
      expect(new Set(starts).size).toBe(1);
    });

    test("marks a line with a bar, as well as a tint", () => {
      const { pre } = mount({ markedLines: [2] });
      const lines = [...pre.querySelectorAll<HTMLElement>(".culmen-code-block__line")];
      expect(lines.map((line) => line.localName)).toEqual(["span", "mark", "span"]);
      expect(
        lines.map((line) => parseFloat(getComputedStyle(line).borderInlineStartWidth) > 0),
      ).toEqual([false, true, false]);
    });

    test("stretches a marked line across the whole scrolling width", () => {
      const { pre } = mount({ markedLines: [1] });
      const mark = pre.querySelector("mark")!;
      expect(mark.getBoundingClientRect().width).toBeGreaterThanOrEqual(pre.scrollWidth - 1);
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-code" });
      expect(root.classList.contains("culmen-code-block")).toBe(true);
      expect(root.classList.contains("app-code")).toBe(true);
    });

    test("names the copy button by its label and shows it as an icon", () => {
      const { copy } = mount({ copyLabel: "Copy code" });
      expect(copy.getAttribute("aria-label")).toBe("Copy code");
      expect(drawnIcon(copy)).toBe("copy");
      expect(copy.textContent).toBe("");
    });

    test("meets the 24 by 24 CSS pixel target size on the copy button", () => {
      const { width, height } = mount().copy.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("CodeBlock behavior", () => {
    test("copies the code and announces it", async () => {
      const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      const { copy, status } = mount();
      await userEvent.click(copy);
      await vi.waitFor(() => expect(status.textContent).toBe("Copied"));
      expect(write).toHaveBeenCalledWith(code);
      expect(drawnIcon(copy)).toBe("copied");
    });

    test("folds long code behind a button, and still copies all of it", async () => {
      const write = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
      const { root, pre, copy } = mount({ children: commented, foldAfter: 2 });
      const fold = root.querySelector<HTMLElement>(".culmen-code-block__fold")!;
      expect(fold.textContent).toBe("Show all 5 lines");
      expect(fold.getAttribute("aria-expanded")).toBe("false");
      expect(pre.textContent).toBe("/* retries\n   the upload */\n");
      await userEvent.click(copy);
      expect(write).toHaveBeenCalledWith(commented);
      fold.focus();
      await userEvent.keyboard("{Enter}");
      await vi.waitFor(() => expect(pre.textContent).toBe(commented));
      expect(fold.textContent).toBe("Show fewer lines");
      expect(fold.getAttribute("aria-expanded")).toBe("true");
      await userEvent.keyboard(" ");
      await vi.waitFor(() => expect(fold.getAttribute("aria-expanded")).toBe("false"));
    });

    test("offers no button for code within the limit", () => {
      const { root } = mount({ foldAfter: 3 });
      expect(root.querySelector(".culmen-code-block__fold")).toBeNull();
    });
  });

  describe("CodeBlock in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps the bar of a marked line", async () => {
      await commands.emulateForcedColors(true);
      try {
        const mark = mount({ markedLines: [2] }).pre.querySelector("mark")!;
        const style = getComputedStyle(mark);
        expect(style.borderInlineStartStyle).toBe("solid");
        expect(style.borderInlineStartColor).not.toBe(style.backgroundColor);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });

    test.runIf(server.browser === "chromium")("keeps a visible boundary", async () => {
      await commands.emulateForcedColors(true);
      try {
        expect(getComputedStyle(mount().root).borderTopStyle).toBe("solid");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
