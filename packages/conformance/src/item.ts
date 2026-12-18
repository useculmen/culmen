import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/item";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const itemFixture = {
  media: "AR",
  title: "Ada Reyes",
  description: "ada@example.com",
  actions: "Owner",
};

export interface ItemContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: ItemContract, container: HTMLElement) => () => void;

const box = (root: HTMLElement, part: string) =>
  root.querySelector(`.culmen-item__${part}`)!.getBoundingClientRect();

const middle = (rect: DOMRect) => Math.round(rect.top + rect.height / 2);

export function describeItem(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ItemContract = {}) => {
    const host = document.createElement("div");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    (
      document.querySelector("main") ?? document.body.appendChild(document.createElement("main"))
    ).append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-item")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Item in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Item spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Item layout", () => {
    test("lays out media, content and actions in one row", () => {
      const root = mount();
      const [media, content, actions] = ["media", "content", "actions"].map((part) =>
        box(root, part),
      );
      expect(content!.left).toBeGreaterThan(media!.right);
      expect(actions!.left).toBeGreaterThan(content!.right);
      expect(Math.round(actions!.right)).toBe(
        Math.round(root.getBoundingClientRect().right) -
          parseFloat(getComputedStyle(root).paddingRight) -
          parseFloat(getComputedStyle(root).borderRightWidth),
      );
    });

    test("truncates a long title on one line instead of pushing the actions out", () => {
      const root = mount();
      const title = root.querySelector<HTMLElement>(".culmen-item__title")!;
      const height = title.getBoundingClientRect().height;
      title.textContent = "A very long name that cannot fit beside the actions at all";
      expect(title.scrollWidth).toBeGreaterThan(title.clientWidth);
      expect(title.getBoundingClientRect().height).toBe(height);
      expect(box(root, "actions").right).toBeLessThanOrEqual(root.getBoundingClientRect().right);
    });

    test("clips a long title with an ellipsis", () => {
      const style = getComputedStyle(mount().querySelector(".culmen-item__title")!);
      expect(style.overflowX).toBe("hidden");
      expect(style.textOverflow).toBe("ellipsis");
    });

    test("centers the media and actions on the text block", () => {
      const root = mount();
      const content = middle(box(root, "content"));
      for (const part of ["media", "actions"]) {
        const range = document.createRange();
        range.selectNodeContents(root.querySelector(`.culmen-item__${part}`)!);
        expect(Math.abs(middle(range.getBoundingClientRect()) - content)).toBeLessThanOrEqual(1);
      }
    });

    test("stacks the description right under the title", () => {
      const root = mount();
      expect(box(root, "description").top).toBe(box(root, "title").bottom);
    });

    test("spaces several actions apart", () => {
      const actions = mount().querySelector<HTMLElement>(".culmen-item__actions")!;
      const [first, second] = [document.createElement("span"), document.createElement("span")];
      first!.textContent = "Edit";
      second!.textContent = "Remove";
      actions.replaceChildren(first!, second!);
      expect(second!.getBoundingClientRect().left).toBeGreaterThan(
        first!.getBoundingClientRect().right,
      );
    });

    test("mutes the description against the title", () => {
      const root = mount();
      const title = getComputedStyle(root.querySelector(".culmen-item__title")!);
      const description = getComputedStyle(root.querySelector(".culmen-item__description")!);
      expect(parseFloat(title.fontSize)).toBeGreaterThan(parseFloat(description.fontSize));
      expect(description.color).not.toBe(title.color);
    });

    test("draws a border only when outline", () => {
      expect(getComputedStyle(mount()).borderTopColor).toBe("rgba(0, 0, 0, 0)");
      expect(getComputedStyle(mount({ variant: "outline" })).borderTopColor).not.toBe(
        "rgba(0, 0, 0, 0)",
      );
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-member" });
      expect(root.classList.contains("culmen-item")).toBe(true);
      expect(root.classList.contains("app-member")).toBe(true);
    });
  });

  describe("Item in forced colors", () => {
    test.runIf(server.browser === "chromium")("keeps the outline border visible", async () => {
      await commands.emulateForcedColors(true);
      try {
        const style = getComputedStyle(mount({ variant: "outline" }));
        expect(style.borderTopStyle).toBe("solid");
        expect(style.borderTopWidth).toBe("1px");
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
