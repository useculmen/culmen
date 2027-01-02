import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/accordion";
import axe from "axe-core";
import { goTo, requiredIn } from "./closed-section.ts";
import { heightsAfter } from "./heights.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const accordionFixture = [
  {
    value: "shipping",
    trigger: "When will my order ship?",
    panel: "Orders ship within two business days.",
  },
  { value: "returns", trigger: "Can I return an item?", panel: "Yes, within 30 days." },
  { value: "gifts", trigger: "Do you wrap gifts?", panel: "Not yet.", disabled: true },
] as const;

export interface AccordionContract {
  class?: string;
  multiple?: boolean;
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type Render = (props: AccordionContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const triggers = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLButtonElement>(".culmen-accordion__trigger"),
];
const expanded = (root: HTMLElement) =>
  triggers(root).map((trigger) => trigger.getAttribute("aria-expanded"));

export function describeAccordion(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: AccordionContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 22rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(scripted ? { defaultValue: ["shipping"], ...props } : props, host));
    return host.querySelector<HTMLElement>(".culmen-accordion")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Accordion in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Accordion spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("labels each open panel with its trigger", () => {
      const root = mount();
      const panel = root.querySelector<HTMLElement>(".culmen-accordion__panel")!;
      expect(panel.getAttribute("role")).toBe("region");
      expect(panel.getAttribute("aria-labelledby")).toBe(triggers(root)[0]!.id);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("Accordion behavior", () => {
    test("opens one section at a time and reports each change", async () => {
      const onValueChange = vi.fn();
      const root = mount({ onValueChange });
      await userEvent.click(triggers(root)[1]!);
      expect(expanded(root)).toEqual(["false", "true", "false"]);
      expect(onValueChange.mock.calls.at(-1)![0]).toEqual(["returns"]);
    });

    test("keeps several sections open when multiple", async () => {
      const root = mount({ multiple: true });
      await userEvent.click(triggers(root)[1]!);
      expect(expanded(root)).toEqual(["true", "true", "false"]);
    });

    test("opens and closes through the heights in between", async () => {
      const root = mount({ defaultValue: [] });
      const press = () => userEvent.click(triggers(root)[0]!);
      const opening = await heightsAfter(root, press);
      const closing = await heightsAfter(root, press);
      expect(opening.length).toBeGreaterThan(2);
      expect(opening.every((height, index) => !(height <= opening[index - 1]! - 1))).toBe(true);
      expect(closing.length).toBeGreaterThan(2);
      expect(closing.every((height, index) => !(height >= closing[index - 1]! + 1))).toBe(true);
      expect(closing.at(-1)).toBe(opening[0]);
    });

    test.runIf(server.browser === "chromium")(
      "opens and closes at once with reduced motion",
      async () => {
        await commands.emulateReducedMotion(true);
        try {
          const root = mount({ defaultValue: [] });
          const press = () => userEvent.click(triggers(root)[0]!);
          expect(await heightsAfter(root, press)).toHaveLength(2);
          expect(await heightsAfter(root, press)).toHaveLength(2);
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test.runIf("onbeforematch" in document.body)(
      "opens the section in which the browser finds something",
      async () => {
        const onValueChange = vi.fn();
        const root = mount({ onValueChange });
        const panels = root.querySelectorAll<HTMLElement>(".culmen-accordion__panel");
        expect([...panels].map(({ textContent }) => textContent)).toEqual(
          accordionFixture.filter((item) => !("disabled" in item)).map(({ panel }) => panel),
        );
        expect(panels[1]!.hasAttribute("role")).toBe(false);
        await goTo(panels[1]!);
        await expect.poll(() => expanded(root)).toEqual(["false", "true", "false"]);
        expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([["returns"]]);
        expect(panels[1]).toHaveAccessibleName(accordionFixture[1].trigger);
      },
    );

    test.runIf("onbeforematch" in document.body)(
      "opens the section of a field that holds its form back",
      async () => {
        const root = mount();
        const field = requiredIn(root, root.querySelectorAll(".culmen-accordion__panel")[1]!);
        await expect.poll(() => expanded(root)).toEqual(["false", "true", "false"]);
        expect(document.activeElement).toBe(field);
      },
    );

    test("toggles the focused section with Enter", async () => {
      const root = mount();
      triggers(root)[1]!.focus();
      await userEvent.keyboard("{Enter}");
      expect(expanded(root)[1]).toBe("true");
    });

    test("never opens a disabled section", async () => {
      const root = mount();
      await userEvent.click(triggers(root)[2]!, { force: true });
      expect(expanded(root)[2]).toBe("false");
    });
  });

  describe("Accordion layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      for (const trigger of triggers(mount())) {
        const { width, height } = trigger.getBoundingClientRect();
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
      }
    });

    test("turns the indicator of the open section", () => {
      const [open, closed] = triggers(mount()).map(
        (trigger) => getComputedStyle(trigger, "::after").transform,
      );
      expect(open).not.toBe(closed);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-faq" });
      expect(root.classList.contains("culmen-accordion")).toBe(true);
      expect(root.classList.contains("app-faq")).toBe(true);
    });
  });

  describe("Accordion in forced colors", () => {
    test.runIf(server.browser === "chromium")("shows a disabled trigger in GrayText", async () => {
      await commands.emulateForcedColors(true);
      try {
        const color = getComputedStyle(triggers(mount())[2]!).color;
        const probe = document.createElement("span");
        probe.style.color = "GrayText";
        document.body.append(probe);
        expect(color).toBe(getComputedStyle(probe).color);
      } finally {
        await commands.emulateForcedColors(false);
      }
    });
  });
}
