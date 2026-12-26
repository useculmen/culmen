import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/sources";
import { propCases, type Source, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

export interface SourcesContract extends SpecProps<typeof spec> {
  summary: string;
  sources: readonly Source[];
  class?: string;
}

export type Render = (props: SourcesContract, container: HTMLElement) => () => void;

export const sourcesFixture: readonly Source[] = [
  {
    id: "source-1",
    title: "The Details disclosure element",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element/details",
  },
  {
    id: "source-2",
    title: "Disclosure pattern",
    url: "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/",
    quote: "Enter activates the disclosure control and toggles the content.",
    score: 0.82,
  },
];

export const withoutSources = (props: Partial<SourcesContract>) =>
  Object.fromEntries(Object.entries(props).filter(([name]) => name !== "sources"));

const host = () => {
  const element = document.createElement("main");
  element.style.cssText =
    "inline-size: 22rem; padding: 1rem; background: var(--culmen-color-bg-canvas)";
  document.body.append(element);
  return element;
};

export function describeSources(render: Render, { sourcesFromProps = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<SourcesContract> = {}) => {
    const element = host();
    disposers.push(
      render({ summary: "Used 2 sources", sources: sourcesFixture, ...overrides }, element),
    );
    const root = element.querySelector<HTMLDetailsElement>(".culmen-sources")!;
    return {
      root,
      summary: root.querySelector<HTMLElement>(".culmen-sources__summary")!,
      links: [...root.querySelectorAll<HTMLAnchorElement>(".culmen-sources__link")],
    };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const cases = propCases(spec);

  describe.each(["light", "dark"])("Sources in %s mode", (mode) => {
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

  describe("Sources spec conformance", () => {
    test.each(cases.map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const { root } = mount(props);
        const expected = document.createElement("div");
        disposers.push(
          renderMarkup(spec)(withoutSources({ summary: "Used 2 sources", ...props }), expected),
        );
        expect(structure(root)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("numbers the sources and names each link by its title and site", () => {
      const { root, links } = mount({ open: true });
      expect(root.querySelector("ol")).not.toBeNull();
      expect(links.map((link) => link.textContent)).toEqual([
        "The Details disclosure elementdeveloper.mozilla.org",
        "Disclosure patternw3.org82% match",
      ]);
      const ids = links.map((link) => link.closest("li")!.id);
      expect(ids[0]).toMatch(/source-1$/);
      expect(ids[1]).toMatch(/source-2$/);
    });

    test.runIf(sourcesFromProps)("leaves a source with an unsafe URL as text", () => {
      const { root } = mount({
        open: true,
        sources: [{ title: "Run me", url: "javascript:alert(1)" }],
      });
      expect(root.querySelector(".culmen-sources__link")!.hasAttribute("href")).toBe(false);
    });

    test.runIf(sourcesFromProps)("says how well each source matches, in the order given", () => {
      const scores = [0.614, 1, 0, 0.999, 1.0000001, -0.001, 82, -0.5, Number.NaN, undefined];
      const { root } = mount({
        sources: scores.map((score, index) => ({
          title: `Page ${index}`,
          url: "https://example.com",
          ...(score === undefined ? {} : { score }),
        })),
      });
      const items = [...root.querySelectorAll("li")];
      expect(
        items.map((item) => item.querySelector(".culmen-sources__title")!.textContent),
      ).toEqual(scores.map((_, index) => `Page ${index}`));
      expect(
        items.map((item) => item.querySelector(".culmen-sources__score")?.textContent),
      ).toEqual([
        "61% match",
        "100% match",
        "0% match",
        "100% match",
        "100% match",
        "0% match",
        undefined,
        undefined,
        undefined,
        undefined,
      ]);
    });

    test("shows the passage that supports the answer under its source", () => {
      const quotes = [...mount().root.querySelectorAll("li")].map(
        (item) => item.querySelector("q")?.textContent,
      );
      expect(quotes).toEqual([
        undefined,
        "Enter activates the disclosure control and toggles the content.",
      ]);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      const { root } = mount({ class: "app-sources" });
      expect(root.classList.contains("culmen-sources")).toBe(true);
      expect(root.classList.contains("app-sources")).toBe(true);
    });

    test("meets the 24 by 24 CSS pixel target size on the summary and links", () => {
      const { summary, links } = mount({ open: true });
      for (const target of [summary, ...links])
        expect(target.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test("starts open, and closes and opens from the keyboard", async () => {
      const { root, summary } = mount();
      expect(root.open).toBe(true);
      summary.focus();
      await userEvent.keyboard("{Enter}");
      expect(root.open).toBe(false);
      await userEvent.keyboard(" ");
      expect(root.open).toBe(true);
    });
  });
}
