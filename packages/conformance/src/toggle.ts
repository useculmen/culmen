import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/toggle";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface ToggleContract extends SpecProps<typeof spec> {
  class?: string;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  children: string;
}

export type Render = (props: ToggleContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "data-slot"),
  ),
});

const press = (root: HTMLElement) => {
  root.setAttribute("aria-pressed", "true");
  root.setAttribute("data-pressed", "");
};

export function describeToggle(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<ToggleContract> = {}) => {
    const host = document.createElement("div");
    host.style.background = "var(--culmen-color-bg-canvas)";
    (
      document.querySelector("main") ?? document.body.appendChild(document.createElement("main"))
    ).append(host);
    disposers.push(render({ children: "Bold", ...props }, host));
    return host.querySelector<HTMLButtonElement>(".culmen-toggle")!;
  };

  const pressed = (props: Partial<ToggleContract> = {}) => {
    if (scripted) return mount({ ...props, defaultPressed: true });
    const root = mount(props);
    press(root);
    return root;
  };

  const cases = [{}, ...propCases(spec)].map(
    (props) => [JSON.stringify(props), { ...props, children: "Bold" }] as const,
  );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Toggle in %s mode", (mode) => {
    test.each(cases)("%s passes axe, unpressed and pressed", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      pressed(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Toggle spec conformance", () => {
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

  describe.runIf(scripted)("Toggle behavior", () => {
    test("presses and releases on click and reports each change", async () => {
      const onPressedChange = vi.fn();
      const root = mount({ onPressedChange });
      await userEvent.click(root);
      expect(root.getAttribute("aria-pressed")).toBe("true");
      await userEvent.click(root);
      expect(root.getAttribute("aria-pressed")).toBe("false");
      expect(onPressedChange.mock.calls.map(([value]) => value)).toEqual([true, false]);
    });

    test("presses with Space and Enter", async () => {
      const root = mount();
      root.focus();
      await userEvent.keyboard(" ");
      expect(root.getAttribute("aria-pressed")).toBe("true");
      await userEvent.keyboard("{Enter}");
      expect(root.getAttribute("aria-pressed")).toBe("false");
    });

    test("follows the pressed prop when controlled", async () => {
      const onPressedChange = vi.fn();
      const root = mount({ pressed: false, onPressedChange });
      await userEvent.click(root);
      expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
      expect(root.getAttribute("aria-pressed")).toBe("false");
    });
  });

  describe("Toggle layout", () => {
    test("meets the 24 by 24 CSS pixel target size at every size", () => {
      for (const size of spec.props.size.type) {
        const { width, height } = mount({ size }).getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("fills with the pressed colors when pressed", () => {
      const off = getComputedStyle(mount());
      const on = getComputedStyle(pressed());
      expect(on.backgroundColor).not.toBe(off.backgroundColor);
      expect(on.color).not.toBe(off.color);
    });

    test("draws a border only when outlined", () => {
      expect(getComputedStyle(mount({ variant: "outline" })).borderTopColor).not.toBe(
        getComputedStyle(mount()).borderTopColor,
      );
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-bold" });
      expect(root.classList.contains("culmen-toggle")).toBe(true);
      expect(root.classList.contains("app-bold")).toBe(true);
    });
  });

  describe("Toggle in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "fills a pressed toggle in Highlight and draws no box over its label",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const { backgroundColor: background, forcedColorAdjust } = getComputedStyle(pressed());
          const probe = document.createElement("span");
          probe.style.color = "Highlight";
          document.body.append(probe);
          expect(background).toBe(getComputedStyle(probe).color);
          expect(forcedColorAdjust).toBe("none");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
