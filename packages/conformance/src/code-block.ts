import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/code-block";
import { highlightCode, propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { scrollPast } from "./overlay.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface CodeBlockContract extends SpecProps<typeof spec> {
  language: string;
  copyLabel: string;
  children: string;
  class?: string;
}

export type Render = (props: CodeBlockContract, container: HTMLElement) => () => void;

export const renderCodeBlockMarkup: Render = ({ copyLabel, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  container.querySelector(".culmen-code-block__copy")!.setAttribute("aria-label", copyLabel);
  const target = container.querySelector(".culmen-code-block__code")!;
  const tokens = highlightCode(props.children, props.language);
  if (tokens)
    target.replaceChildren(
      ...tokens.map(({ text, kind }) => {
        if (!kind) return text;
        const span = document.createElement("span");
        span.dataset["token"] = kind;
        span.textContent = text;
        return span;
      }),
    );
  return dispose;
};

const code =
  "const stream = createMarkdownStream();\nfor await (const chunk of response) render(stream(text += chunk));\nrender(stream(text, true));";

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

  const cases = propCases(spec);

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

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-code" });
      expect(root.classList.contains("culmen-code-block")).toBe(true);
      expect(root.classList.contains("app-code")).toBe(true);
    });

    test("names the copy button by its label and shows it as an icon", () => {
      const { copy } = mount({ copyLabel: "Copy code" });
      expect(copy.getAttribute("aria-label")).toBe("Copy code");
      expect(copy.querySelector("use")?.getAttribute("href")?.split("#")[1]).toBe("copy");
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
      expect(copy.querySelector("use")?.getAttribute("href")?.split("#")[1]).toBe("copied");
    });
  });

  describe("CodeBlock in forced colors", () => {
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
