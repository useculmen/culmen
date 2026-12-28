import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/inline-citation";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface InlineCitationContract {
  href: string;
  "aria-label": string;
  children: string;
  class?: string;
  onClick?: (event: { preventDefault: () => void }) => void;
}

export type Render = (props: InlineCitationContract, container: HTMLElement) => () => void;

const sources = () => {
  const details = document.createElement("details");
  details.innerHTML =
    '<summary>Used 1 source</summary><ol><li id="cite-target"><a href="https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/">Disclosure pattern</a></li></ol>';
  return details;
};

export function describeInlineCitation(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (overrides: Partial<InlineCitationContract> = {}) => {
    const element = document.createElement("main");
    element.style.cssText =
      "padding: 1rem; background: var(--culmen-color-bg-canvas); color: var(--culmen-color-fg-default)";
    const paragraph = document.createElement("p");
    paragraph.append("Disclosures toggle with Enter and Space.");
    element.append(paragraph);
    document.body.append(element);
    disposers.push(
      render(
        {
          href: "#cite-target",
          "aria-label": "Source 1: Disclosure pattern",
          children: "1",
          ...overrides,
        },
        paragraph,
      ),
    );
    const list = sources();
    element.append(list);
    return { root: paragraph.querySelector<HTMLAnchorElement>(".culmen-citation")!, list };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("InlineCitation in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("InlineCitation spec conformance", () => {
    test("renders the markup in the spec", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(
        renderMarkup(spec)(
          { href: "#cite-target", "aria-label": "Source 1: Disclosure pattern", children: "1" },
          expected,
        ),
      );
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("is a link named by its source, not only by its number", () => {
      const { root } = mount();
      expect(root.getAttribute("href")).toBe("#cite-target");
      expect(root.textContent).toBe("1");
      expect(root.getAttribute("aria-label")).toBe("Source 1: Disclosure pattern");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class", () => {
      const { root } = mount({ class: "app-citation" });
      expect(root.classList.contains("culmen-citation")).toBe(true);
      expect(root.classList.contains("app-citation")).toBe(true);
    });
  });

  describe.runIf(scripted)("InlineCitation behavior", () => {
    test("opens a collapsed Sources list and moves focus to the cited source", async () => {
      const { root, list } = mount();
      await userEvent.click(root);
      expect(list.open).toBe(true);
      expect(document.activeElement).toBe(list.querySelector("#cite-target a"));
    });

    test("leaves the list alone when the app opens the source itself", async () => {
      const { root, list } = mount({ onClick: (event) => event.preventDefault() });
      await userEvent.click(root);
      expect(list.open).toBe(false);
      expect(document.activeElement).toBe(root);
    });
  });

  describe("InlineCitation in forced colors", () => {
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
