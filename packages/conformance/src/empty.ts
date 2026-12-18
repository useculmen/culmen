import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/empty";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export const emptyFixture = {
  icon: "M3 7h18M3 7v12h18V7M3 7l2-4h14l2 4",
  title: "No projects yet",
  description: "Create a project to start tracking work.",
  actions: "Create project",
};

export interface EmptyContract {
  class?: string;
}

export type Render = (props: EmptyContract, container: HTMLElement) => () => void;

const box = (root: HTMLElement, part: string) =>
  root.querySelector(`.culmen-empty__${part}`)!.getBoundingClientRect();

const center = (rect: DOMRect) => Math.round(rect.left + rect.width / 2);

export function describeEmpty(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: EmptyContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 22rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-empty")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Empty in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Empty spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Empty layout", () => {
    test("centers every part on one axis", () => {
      const root = mount();
      const axis = center(root.getBoundingClientRect());
      for (const part of ["media", "title", "description", "actions"])
        expect(Math.abs(center(box(root, part)) - axis)).toBeLessThanOrEqual(1);
    });

    test("stacks media, title, description and actions in order", () => {
      const root = mount();
      const tops = ["media", "title", "description", "actions"].map((part) => box(root, part).top);
      expect(tops).toEqual(tops.toSorted((a, b) => a - b));
    });

    test("centers each wrapped line of the description", () => {
      const root = mount();
      root.style.inlineSize = "12rem";
      const description = root.querySelector(".culmen-empty__description")!;
      const range = document.createRange();
      range.selectNodeContents(description);
      const lines = [...range.getClientRects()];
      const axis = root.getBoundingClientRect().left + root.getBoundingClientRect().width / 2;
      expect(lines.length).toBeGreaterThan(1);
      for (const line of lines)
        expect(Math.abs(line.left + line.width / 2 - axis)).toBeLessThanOrEqual(1);
    });

    test("draws the icon in a square tile", () => {
      const { width, height } = box(mount(), "media");
      expect(width).toBe(height);
      expect(width).toBeGreaterThanOrEqual(40);
    });

    test("mutes the description against the title", () => {
      const root = mount();
      const title = getComputedStyle(root.querySelector(".culmen-empty__title")!);
      const description = getComputedStyle(root.querySelector(".culmen-empty__description")!);
      expect(parseFloat(title.fontSize)).toBeGreaterThan(parseFloat(description.fontSize));
      expect(description.color).not.toBe(title.color);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-projects" });
      expect(root.classList.contains("culmen-empty")).toBe(true);
      expect(root.classList.contains("app-projects")).toBe(true);
    });
  });
}
