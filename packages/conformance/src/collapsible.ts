import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/collapsible";
import { propCases, type SpecProps } from "@culmen/core";
import axe from "axe-core";
import { goTo, requiredIn } from "./closed-section.ts";
import { heightsAfter } from "./heights.ts";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export const collapsibleFixture = {
  trigger: "Shipping details",
  panel: "Orders ship within two business days.",
};

export interface CollapsibleContract extends SpecProps<typeof spec> {
  class?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export type Render = (props: CollapsibleContract, container: HTMLElement) => () => void;

const kept = new Set(["class", "type", "id", "data-open", "data-closed", "data-disabled"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => kept.has(name) || name.startsWith("aria-")),
  ),
  children: node.children.map(contract),
});

const trigger = (root: HTMLElement) =>
  root.querySelector<HTMLButtonElement>(".culmen-collapsible__trigger")!;
const panel = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-collapsible__panel");

export function describeCollapsible(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: CollapsibleContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(scripted ? { defaultOpen: true, ...props } : props, host));
    return host.querySelector<HTMLElement>(".culmen-collapsible")!;
  };

  const cases = [{}, ...propCases(spec)].map((props) => [JSON.stringify(props), props] as const);

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Collapsible in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Collapsible spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)(props, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("links the trigger to the panel it controls", () => {
      const root = mount();
      expect(trigger(root).getAttribute("aria-expanded")).toBe("true");
      expect(trigger(root).getAttribute("aria-controls")).toBe(panel(root)!.id);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe.runIf(scripted)("Collapsible behavior", () => {
    test("starts closed with its panel out of sight and marks every part closed", () => {
      const root = mount({ defaultOpen: false });
      expect(trigger(root).getAttribute("aria-expanded")).toBe("false");
      expect(panel(root)).not.toBeVisible();
      expect(root.getBoundingClientRect().height).toBe(
        trigger(root).getBoundingClientRect().height,
      );
      expect(root.hasAttribute("data-closed")).toBe(true);
      expect(trigger(root).hasAttribute("data-closed")).toBe(true);
    });

    test("opens and closes on click and reports each change", async () => {
      const onOpenChange = vi.fn();
      const root = mount({ defaultOpen: false, onOpenChange });
      await userEvent.click(trigger(root));
      expect(panel(root)!.textContent).toBe(collapsibleFixture.panel);
      expect(root.hasAttribute("data-open")).toBe(true);
      await userEvent.click(trigger(root));
      await expect.poll(() => panel(root)!.hidden).toBe("until-found");
      expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
    });

    test.runIf("onbeforematch" in document.body)(
      "opens when the browser finds something in its closed panel",
      async () => {
        const onOpenChange = vi.fn();
        const root = mount({ defaultOpen: false, onOpenChange });
        await goTo(panel(root)!);
        await expect.poll(() => trigger(root).getAttribute("aria-expanded")).toBe("true");
        expect(panel(root)).toBeVisible();
        expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true]);
      },
    );

    test.runIf("onbeforematch" in document.body)(
      "opens for a field that holds its form back",
      async () => {
        const root = mount({ defaultOpen: false });
        const field = requiredIn(root, panel(root)!);
        await expect.poll(() => trigger(root).getAttribute("aria-expanded")).toBe("true");
        expect(document.activeElement).toBe(field);
      },
    );

    test("opens and closes through the heights in between", async () => {
      const root = mount({ defaultOpen: false });
      const press = () => userEvent.click(trigger(root));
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
          const root = mount({ defaultOpen: false });
          const press = () => userEvent.click(trigger(root));
          expect(await heightsAfter(root, press)).toHaveLength(2);
          expect(await heightsAfter(root, press)).toHaveLength(2);
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("toggles with Enter and Space", async () => {
      const root = mount({ defaultOpen: false });
      trigger(root).focus();
      await userEvent.keyboard("{Enter}");
      expect(trigger(root).getAttribute("aria-expanded")).toBe("true");
      await userEvent.keyboard(" ");
      expect(trigger(root).getAttribute("aria-expanded")).toBe("false");
    });

    test("stays put when disabled, with its panel out of the page", async () => {
      const root = mount({ defaultOpen: false, disabled: true });
      expect(panel(root)).toBeNull();
      await userEvent.click(trigger(root), { force: true });
      expect(trigger(root).getAttribute("aria-expanded")).toBe("false");
    });

    test("follows the open prop when controlled", async () => {
      const onOpenChange = vi.fn();
      const root = mount({ open: false, onOpenChange });
      await userEvent.click(trigger(root));
      expect(onOpenChange).toHaveBeenCalledWith(true, expect.anything());
      expect(trigger(root).getAttribute("aria-expanded")).toBe("false");
    });
  });

  describe("Collapsible layout", () => {
    test("meets the 24 by 24 CSS pixel target size", () => {
      const { width, height } = trigger(mount()).getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });

    test("turns the trigger's indicator when open", () => {
      const open = getComputedStyle(trigger(mount()), "::after").transform;
      const markup = document.createElement("div");
      document.body.append(markup);
      disposers.push(renderMarkup(spec)({}, markup));
      const closed = markup.querySelector<HTMLElement>(".culmen-collapsible__trigger")!;
      closed.removeAttribute("data-open");
      expect(getComputedStyle(closed, "::after").transform).not.toBe(open);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-shipping" });
      expect(root.classList.contains("culmen-collapsible")).toBe(true);
      expect(root.classList.contains("app-shipping")).toBe(true);
    });
  });

  describe("Collapsible in forced colors", () => {
    test.runIf(server.browser === "chromium")("shows a disabled trigger in GrayText", async () => {
      await commands.emulateForcedColors(true);
      try {
        const color = getComputedStyle(trigger(mount({ disabled: true }))).color;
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
