import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/pagination";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const paginationFixture = { pageCount: 9, href: (page: number) => `?page=${page}` };

export interface PaginationContract {
  class?: string;
  onPageChange?: (page: number) => void;
}

export type Render = (props: PaginationContract, container: HTMLElement) => () => void;

const kept = new Set([
  "class",
  "href",
  "role",
  "tabindex",
  "data-step",
  "data-current",
  "data-disabled",
]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) =>
        (kept.has(name) && !(name === "role" && ["nav", "ul", "li"].includes(node.tag))) ||
        name.startsWith("aria-"),
    ),
  ),
  children: node.children.map(contract),
});

const current = (root: HTMLElement) => root.querySelector<HTMLElement>('[aria-current="page"]')!;

const step = (root: HTMLElement, name: string) =>
  root.querySelector<HTMLElement>(`[data-step="${name}"]`)!;

const stay = (event: Event) => event.preventDefault();

const systemColor = (color: string) => {
  const span = document.createElement("span");
  span.style.color = color;
  document.body.append(span);
  return getComputedStyle(span).color;
};

export function describePagination(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: PaginationContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 32rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-pagination")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Pagination in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Pagination spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("names each page and marks the first as current", () => {
      const root = mount();
      expect(root.getAttribute("aria-label")).toBe("Pagination");
      expect(current(root).getAttribute("aria-label")).toBe("Page 1");
      expect(step(root, "previous").getAttribute("aria-disabled")).toBe("true");
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("Pagination behavior", () => {
    test("moves the current page with Next and reports it", async () => {
      const onPageChange = vi.fn();
      const root = mount({ onPageChange });
      window.addEventListener("click", stay);
      disposers.push(() => window.removeEventListener("click", stay));
      await userEvent.click(step(root, "next"));
      expect(onPageChange.mock.calls[0]![0]).toBe(2);
      expect(current(root).getAttribute("aria-label")).toBe("Page 2");
    });
  });

  describe("Pagination layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const target of mount().querySelectorAll("a")) {
        const { width, height } = target.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("outlines the current page and no other", () => {
      const root = mount();
      const other = root.querySelector(".culmen-pagination__link:not([aria-current])")!;
      expect(getComputedStyle(current(root)).borderColor).not.toBe(
        getComputedStyle(other).borderColor,
      );
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-pages" });
      expect(root.classList.contains("culmen-pagination")).toBe(true);
      expect(root.classList.contains("app-pages")).toBe(true);
    });
  });

  describe("Pagination in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "outlines the current page in Highlight and shows disabled steps in GrayText",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount();
          expect(getComputedStyle(current(root)).borderColor).toBe(systemColor("Highlight"));
          expect(getComputedStyle(step(root, "previous")).color).toBe(systemColor("GrayText"));
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
