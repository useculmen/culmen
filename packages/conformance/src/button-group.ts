import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/button-group";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";

export const buttonGroupFixture = {
  label: "Text alignment",
  buttons: ["Left", "Center", "Right"],
} as const;

export interface ButtonGroupContract extends SpecProps<typeof spec> {
  class?: string;
}

export type Render = (props: ButtonGroupContract, container: HTMLElement) => () => void;

const buttons = (root: HTMLElement) => [...root.children].map((child) => child as HTMLElement);

export function describeButtonGroup(render: Render) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ButtonGroupContract = {}) => {
    const host = document.createElement("div");
    host.style.background = "var(--culmen-color-bg-canvas)";
    (
      document.querySelector("main") ?? document.body.appendChild(document.createElement("main"))
    ).append(host);
    disposers.push(render(props, host));
    return host.querySelector<HTMLElement>(".culmen-button-group")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("ButtonGroup in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("ButtonGroup spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });
  });

  describe("ButtonGroup layout", () => {
    test("joins the buttons side by side, sharing their borders", () => {
      const [first, second] = buttons(mount()).map((button) => button.getBoundingClientRect());
      expect(second!.left).toBe(first!.right - 1);
      expect(second!.top).toBe(first!.top);
    });

    test("stacks the buttons when vertical", () => {
      const [first, second] = buttons(mount({ orientation: "vertical" })).map((button) =>
        button.getBoundingClientRect(),
      );
      expect(second!.top).toBe(first!.bottom - 1);
      expect(second!.left).toBe(first!.left);
    });

    test("rounds only the outer corners", () => {
      const [first, middle, last] = buttons(mount()).map((button) => getComputedStyle(button));
      expect(first!.borderTopLeftRadius).not.toBe("0px");
      expect(first!.borderTopRightRadius).toBe("0px");
      expect(middle!.borderTopLeftRadius).toBe("0px");
      expect(last!.borderTopRightRadius).not.toBe("0px");
      expect(last!.borderTopLeftRadius).toBe("0px");
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-align" });
      expect(root.classList.contains("culmen-button-group")).toBe(true);
      expect(root.classList.contains("app-align")).toBe(true);
    });
  });
}
