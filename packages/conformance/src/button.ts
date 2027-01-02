import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/button";
import { propCases, type SpecProps } from "@culmen/core";
import type { IconName } from "@culmen/icons";
import axe from "axe-core";
import { renderMarkup, structure } from "./markup.ts";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";

export interface ButtonContract extends SpecProps<typeof spec> {
  class?: string;
  name?: string;
  onClick?: (event: MouseEvent) => void;
  startIcon?: IconName;
  endIcon?: IconName;
  children: string;
}

export type Render = (props: ButtonContract, container: HTMLElement) => () => void;

export function describeButton(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ButtonContract, parent: HTMLElement = document.body) => {
    const host = document.createElement("div");
    host.style.background = "var(--culmen-color-bg-canvas)";
    parent.append(host);
    disposers.push(render(props, host));
    return host.querySelector("button")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Button in %s mode", (mode) => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "%s passes axe",
      async (_, props) => {
        document.body.dataset.mode = mode;
        mount({ ...props, children: "Save" });
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      },
    );
  });

  describe("Button spec conformance", () => {
    test.each(propCases(spec).map((props) => [JSON.stringify(props), props] as const))(
      "renders the markup in the spec with %s",
      (_, props) => {
        const rendered = mount({ ...props, children: "Save" });
        const expected = document.createElement("div");
        disposers.push(renderMarkup(spec)({ ...props, children: "Save" }, expected));
        expect(structure(rendered)).toEqual(structure(expected.firstElementChild!));
      },
    );

    test("renders the root part with its role and defaults", () => {
      const root = mount({ children: "Save" });
      expect(root.localName).toBe(spec.parts.root.element);
      expect(root.getAttribute("type")).toBe(spec.props.type.default);
      expect(root.dataset.variant).toBe(spec.props.variant.default);
      expect(root.dataset.size).toBe(spec.props.size.default);
    });

    test("exposes every documented data attribute", () => {
      const root = mount({ loading: true, danger: true, children: "Save" });
      for (const attribute of spec.dataAttributes) expect(root.hasAttribute(attribute)).toBe(true);
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount({ children: "Save" }));
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Button behavior", () => {
    test.each(["{Enter}", " "])("activates with %s", async (key) => {
      const onClick = vi.fn();
      mount({ onClick, children: "Save" }).focus();
      await userEvent.keyboard(key);
      expect(onClick).toHaveBeenCalledOnce();
    });

    test.runIf(scripted)(
      "ignores activation while loading and keeps focus and its name",
      async () => {
        const onClick = vi.fn();
        const root = mount({ loading: true, onClick, children: "Save" });
        root.focus();
        await userEvent.click(root, { force: true });
        await userEvent.keyboard("{Enter}");
        expect(onClick).not.toHaveBeenCalled();
        expect(document.activeElement).toBe(root);
        expect(root.getAttribute("aria-disabled")).toBe("true");
        expect(root.textContent).toBe("Save");
      },
    );

    test.runIf(scripted)("does not submit its form while loading", async () => {
      const form = document.createElement("form");
      const onSubmit = vi.fn((event: SubmitEvent) => event.preventDefault());
      form.addEventListener("submit", onSubmit);
      document.body.append(form);
      await userEvent.click(mount({ type: "submit", loading: true, children: "Send" }, form), {
        force: true,
      });
      expect(onSubmit).not.toHaveBeenCalled();
    });

    test.runIf(scripted)(
      "draws decorative icons on either side of the label and hides them while loading",
      () => {
        const root = mount({ startIcon: "add", endIcon: "chevron-down", children: "New" });
        const [start, label, end] = root.children;
        expect(start?.classList.contains("culmen-button__icon")).toBe(true);
        expect(start?.getAttribute("aria-hidden")).toBe("true");
        expect(label?.classList.contains("culmen-button__label")).toBe(true);
        expect(end?.classList.contains("culmen-button__icon")).toBe(true);
        expect(root.textContent).toBe("New");
        const loading = mount({ startIcon: "add", loading: true, children: "New" });
        expect(getComputedStyle(loading.firstElementChild!).opacity).toBe("0");
      },
    );

    test.runIf(server.browser === "chromium")(
      "shows that it is loading in forced colors and with less motion",
      async () => {
        await commands.emulateForcedColors(true);
        await commands.emulateReducedMotion(true);
        try {
          const ring = getComputedStyle(mount({ loading: true, children: "Save" }), "::after");
          expect(ring.borderInlineEndColor).not.toBe(ring.borderInlineStartColor);
          expect(ring.animationName).toBe("culmen-button-spin");
        } finally {
          await commands.emulateForcedColors(false);
          await commands.emulateReducedMotion(false);
        }
      },
    );

    test("keeps its label inside its padding in a row that is too narrow", () => {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.inlineSize = "6rem";
      document.body.append(row);
      const roots = ["Save changes", "Delete project"].map((children) => mount({ children }, row));
      for (const root of roots) {
        root.parentElement!.style.display = "contents";
      }
      for (const root of roots) {
        const { left, right } = root.getBoundingClientRect();
        const label = root.querySelector(".culmen-button__label")!.getBoundingClientRect();
        const { paddingInlineStart, paddingInlineEnd } = getComputedStyle(root);
        expect(label.left - left).toBeGreaterThanOrEqual(Number.parseFloat(paddingInlineStart));
        expect(right - label.right).toBeGreaterThanOrEqual(Number.parseFloat(paddingInlineEnd));
      }
    });

    test("forwards class and native attributes to the root", () => {
      const root = mount({ class: "app-save", name: "intent", children: "Save" });
      expect(root.classList.contains("culmen-button")).toBe(true);
      expect(root.classList.contains("app-save")).toBe(true);
      expect(root.name).toBe("intent");
    });

    test("meets the 24 by 24 CSS pixel target size at the smallest size", () => {
      const { width, height } = mount({ size: "sm", children: "Go" }).getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });
  });

  describe("Button in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "keeps a visible boundary on every variant and shows disabled in GrayText",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const buttons = [
            ...spec.props.variant.type.flatMap((variant) =>
              [false, true].map((danger) => mount({ variant, danger, children: "Save" })),
            ),
            mount({ disabled: true, children: "Unavailable" }),
          ];
          const probe = document.createElement("span");
          probe.style.color = "GrayText";
          document.body.append(probe);
          const grayText = getComputedStyle(probe).color;
          for (const button of buttons) {
            const style = getComputedStyle(button);
            expect(style.borderTopStyle).toBe("solid");
            expect(Number.parseFloat(style.borderTopWidth)).toBeGreaterThanOrEqual(1);
            expect(style.borderTopColor).not.toBe("rgba(0, 0, 0, 0)");
          }
          expect(getComputedStyle(buttons.at(-1)!).color).toBe(grayText);
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
