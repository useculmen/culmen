import "@culmen/tokens/theme.css";
import checkboxSpec from "@culmen/core/specs/checkbox";
import { propCases, type ComponentSpec, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface CheckboxContract extends SpecProps<typeof checkboxSpec> {
  class?: string;
  name?: string;
  value?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  description?: string;
  error?: string;
  onCheckedChange?: (checked: boolean) => void;
  children: string;
}

export type Render = (props: CheckboxContract, container: HTMLElement) => () => void;

export function describeCheckbox(
  render: Render,
  { scripted = true, spec = checkboxSpec as ComponentSpec } = {},
) {
  const block = `culmen-${spec.name.toLowerCase()}`;
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: CheckboxContract) => {
    const host = document.createElement("div");
    host.style.background = "var(--culmen-color-bg-canvas)";
    (
      document.querySelector("main") ?? document.body.appendChild(document.createElement("main"))
    ).append(host);
    disposers.push(render(props, host));
    const root = host.firstElementChild as HTMLLabelElement;
    return { root, input: root.querySelector("input")! };
  };

  const cases = [{}, ...propCases(spec)].map(
    (props) => [JSON.stringify(props), { ...props, children: "Email me updates" }] as const,
  );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])(`${spec.name} in %s mode`, (mode) => {
    test.each(cases)("%s passes axe, unchecked and checked", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      mount(props).input.click();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe(`${spec.name} spec conformance`, () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const { root } = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(structure(root)).toEqual(structure(expected.firstElementChild!));
    });

    test("exposes every documented data attribute", () => {
      const { root } = mount({ card: true, disabled: true, invalid: true, children: "Agree" });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({ children: "Agree" }).root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe(`${spec.name} behavior`, () => {
    test("is named by its label and toggles with Space and by clicking the label", async () => {
      const { root, input } = mount({ children: "Agree" });
      expect([...input.labels!].map((label) => label.textContent)).toEqual(["Agree"]);
      await userEvent.click(root.querySelector(`.${block}__label`)!);
      expect(input.checked).toBe(true);
      input.focus();
      await userEvent.keyboard(" ");
      expect(input.checked).toBe(false);
    });

    test.runIf(scripted)("reports each change", async () => {
      const onCheckedChange = vi.fn();
      const { input } = mount({ onCheckedChange, children: "Agree" });
      await userEvent.click(input);
      await userEvent.click(input);
      expect(onCheckedChange.mock.calls.map(([value]) => value)).toEqual([true, false]);
    });

    test.runIf(scripted)("stays as given while controlled", async () => {
      const onCheckedChange = vi.fn();
      const { input } = mount({ checked: false, onCheckedChange, children: "Agree" });
      await userEvent.click(input);
      expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
      expect(input.checked).toBe(false);
    });

    test.runIf(scripted)("starts checked from defaultChecked", () => {
      expect(mount({ defaultChecked: true, children: "Agree" }).input.checked).toBe(true);
    });

    test.runIf(scripted && spec.name === "Checkbox")(
      "stays mixed until the app changes it",
      async () => {
        const onCheckedChange = vi.fn();
        const { input } = mount({ indeterminate: true, onCheckedChange, children: "All" });
        expect(input.matches(":indeterminate")).toBe(true);
        await userEvent.click(input);
        expect(onCheckedChange).toHaveBeenCalledWith(true, expect.anything());
        expect(input.matches(":indeterminate")).toBe(true);
      },
    );

    test.runIf(scripted && spec.name === "Checkbox")(
      "keeps its label as its name and reads the description and the error after it",
      async () => {
        const { root, input } = mount({
          children: "I accept the terms",
          description: "You can read them first.",
          error: "Accept the terms to go on.",
          invalid: true,
        });
        const text = (name: string) =>
          input
            .getAttribute(name)!
            .split(" ")
            .map((id) => document.getElementById(id)!.textContent);
        expect(text("aria-labelledby")).toEqual(["I accept the terms"]);
        expect(text("aria-describedby")).toEqual([
          "You can read them first.",
          "Accept the terms to go on.",
        ]);
        expect(root.querySelector(".culmen-checkbox__error")!.getBoundingClientRect().left).toBe(
          root.querySelector(".culmen-checkbox__label")!.getBoundingClientRect().left,
        );
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );

    test("forwards class to the root and native attributes to the input", () => {
      const { root, input } = mount({
        class: "app-terms",
        name: "terms",
        value: "accepted",
        children: "Agree",
      });
      expect(root.classList.contains(block)).toBe(true);
      expect(root.classList.contains("app-terms")).toBe(true);
      expect(input.name).toBe("terms");
      expect(input.value).toBe("accepted");
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = mount({ children: "A" }).root.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe(`${spec.name} in forced colors`, () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary and tells checked from unchecked",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const unchecked = mount({ children: "Off" }).input;
          const checked = mount({ children: "On" }).input;
          checked.click();
          const style = getComputedStyle(unchecked);
          expect(style.borderTopStyle).toBe("solid");
          expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
          expect(style.borderTopColor).not.toBe(style.backgroundColor);
          expect(getComputedStyle(checked).backgroundColor).not.toBe(style.backgroundColor);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
