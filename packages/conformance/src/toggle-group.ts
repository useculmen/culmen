import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/toggle-group";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export const toggleGroupFixture = {
  label: "Text alignment",
  toggles: [
    { value: "start", label: "Start" },
    { value: "center", label: "Center" },
    { value: "end", label: "End", disabled: true },
  ],
} as const;

export interface ToggleGroupContract extends SpecProps<typeof spec> {
  class?: string;
  multiple?: boolean;
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type Render = (props: ToggleGroupContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const toggles = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>(".culmen-toggle")];
const pressed = (root: HTMLElement) =>
  toggles(root).map((toggle) => toggle.getAttribute("aria-pressed"));

export function describeToggleGroup(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ToggleGroupContract = {}) => {
    const host = document.createElement("div");
    host.style.background = "var(--culmen-color-bg-canvas)";
    (
      document.querySelector("main") ?? document.body.appendChild(document.createElement("main"))
    ).append(host);
    disposers.push(render(scripted ? { defaultValue: ["start"], ...props } : props, host));
    return host.querySelector<HTMLElement>(".culmen-toggle-group")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("ToggleGroup in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("ToggleGroup spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("ToggleGroup behavior", () => {
    test("presses one toggle at a time and reports each change", async () => {
      const onValueChange = vi.fn();
      const root = mount({ onValueChange });
      await userEvent.click(toggles(root)[1]!);
      expect(pressed(root)).toEqual(["false", "true", "false"]);
      expect(onValueChange.mock.calls.at(-1)![0]).toEqual(["center"]);
    });

    test("keeps several toggles pressed when multiple", async () => {
      const root = mount({ multiple: true });
      await userEvent.click(toggles(root)[1]!);
      expect(pressed(root)).toEqual(["true", "true", "false"]);
    });

    test("moves focus with the arrow keys without pressing", async () => {
      const root = mount();
      toggles(root)[0]!.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(document.activeElement).toBe(toggles(root)[1]);
      expect(pressed(root)).toEqual(["true", "false", "false"]);
    });

    test("never presses a disabled toggle", async () => {
      const root = mount();
      await userEvent.click(toggles(root)[2]!, { force: true });
      expect(pressed(root)[2]).toBe("false");
    });
  });

  describe("ToggleGroup layout", () => {
    test("joins outlined toggles side by side", () => {
      const [first, second] = toggles(mount()).map((toggle) => toggle.getBoundingClientRect());
      expect(first!.right - second!.left).toBeCloseTo(1);
      expect(second!.top).toBe(first!.top);
    });

    test("stacks the toggles when vertical", () => {
      const [first, second] = toggles(mount({ orientation: "vertical" })).map((toggle) =>
        toggle.getBoundingClientRect(),
      );
      expect(first!.bottom - second!.top).toBeCloseTo(1);
      expect(second!.left).toBe(first!.left);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-align" });
      expect(root.classList.contains("culmen-toggle-group")).toBe(true);
      expect(root.classList.contains("app-align")).toBe(true);
    });
  });
}
