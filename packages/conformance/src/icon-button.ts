import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/icon-button";
import { propCases, type SpecProps } from "@culmen/core";
import type { IconName } from "@culmen/icons";
import iconSprite from "@culmen/icons/sprite.svg?url";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

export { iconSprite };

export interface IconButtonContract extends SpecProps<typeof spec> {
  class?: string;
  icon: IconName;
  "aria-label": string;
  onClick?: () => void;
}

export type Render = (props: IconButtonContract, container: HTMLElement) => () => void;

export const renderIconButtonMarkup: Render = ({ icon, ...props }, container) => {
  const dispose = renderMarkup(spec)(props, container);
  const root = container.lastElementChild!;
  root.querySelector("use")!.setAttribute("href", `${iconSprite}#${icon}`);
  if (props.size) root.querySelector("svg")!.dataset["size"] = props.size;
  return dispose;
};

const tooltip = () => document.querySelector(".culmen-tooltip:popover-open");

export function describeIconButton(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: Partial<IconButtonContract> = {}) => {
    const host = document.createElement("main");
    host.style.background = "var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render({ icon: "close", "aria-label": "Close", ...props }, host));
    return host.querySelector<HTMLButtonElement>(".culmen-icon-button")!;
  };

  const cases = [{}, ...propCases(spec)].map(
    (props) =>
      [JSON.stringify(props), { icon: "close" as const, "aria-label": "Close", ...props }] as const,
  );

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("IconButton in %s mode", (mode) => {
    test.each(cases)("%s passes axe", async (_, props) => {
      document.body.dataset.mode = mode;
      mount(props);
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("IconButton spec conformance", () => {
    test.each(cases)("renders the markup in the spec with %s", (_, props) => {
      const rendered = mount(props);
      const expected = document.createElement("div");
      disposers.push(renderIconButtonMarkup(props, expected));
      expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
    });

    test("is named by its label and hides the icon from assistive technology", () => {
      const root = mount({ "aria-label": "Search" });
      expect(root.getAttribute("aria-label")).toBe("Search");
      expect(root.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-close" }).classList.contains("app-close")).toBe(true);
    });
  });

  describe("IconButton layout", () => {
    test.each(spec.props.size.type)("is square at size %s", (size) => {
      const rect = mount({ size }).getBoundingClientRect();
      expect(rect.width).toBe(rect.height);
      expect(rect.width).toBeGreaterThanOrEqual(24);
    });

    test("scales its icon with the button size", () => {
      const widths = spec.props.size.type.map(
        (size) => mount({ size }).querySelector("svg")!.getBoundingClientRect().width,
      );
      expect(widths).toEqual(widths.toSorted((a, b) => a - b));
      expect(new Set(widths).size).toBe(widths.length);
    });
  });

  describe("IconButton behavior", () => {
    test("calls onClick when pressed", () => {
      const onClick = vi.fn();
      mount({ onClick }).click();
      expect(onClick).toHaveBeenCalledTimes(1);
    });
  });

  describe.runIf(scripted)("IconButton tooltip", () => {
    test("shows its label on keyboard focus and hides it on Escape", async () => {
      const root = mount({ "aria-label": "Search" });
      expect(document.querySelector(".culmen-tooltip")).toBeNull();
      await userEvent.keyboard("{Tab}");
      expect(document.activeElement).toBe(root);
      await expect.poll(() => tooltip()?.textContent).toBe("Search");
      await userEvent.keyboard("{Escape}");
      await expect.poll(tooltip).toBeNull();
      expect(document.activeElement).toBe(root);
    });

    test("shows its label on hover, hides it on press, and passes axe while open", async () => {
      const root = mount({ "aria-label": "Search" });
      await userEvent.hover(root);
      await expect.poll(() => tooltip()?.textContent).toBe("Search");
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
      await userEvent.click(root);
      await expect.poll(tooltip).toBeNull();
    });

    test("shows the next label at once and without motion after another one", async () => {
      const search = mount({ "aria-label": "Search" });
      const settings = mount({ "aria-label": "Settings" });
      settings.style.marginBlockStart = "6rem";
      await userEvent.hover(search);
      await expect.poll(() => tooltip()?.textContent, { timeout: 3000 }).toBe("Search");
      await userEvent.hover(settings);
      await expect
        .poll(
          () => document.querySelector(".culmen-tooltip:popover-open[data-instant]")?.textContent,
        )
        .toBe("Settings");
      const next = document.querySelector(".culmen-tooltip:popover-open[data-instant]")!;
      expect(getComputedStyle(next).transitionProperty).toBe("none");
    });
  });
}
