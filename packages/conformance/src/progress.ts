import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/progress";
import axe from "axe-core";
import { renderMarkup, structure, type Structure } from "./markup.ts";
import { afterEach, describe, expect, test } from "vitest";
import { commands, server } from "vitest/browser";

export const progressFixture = { label: "Uploading report", value: 40 };

export interface ProgressContract {
  class?: string;
  value?: number | null;
}

export type Render = (props: ProgressContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

const indicator = (root: HTMLElement) =>
  root.querySelector<HTMLElement>(".culmen-progress__indicator")!;
const track = (root: HTMLElement) => root.querySelector<HTMLElement>(".culmen-progress__track")!;

export function describeProgress(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: ProgressContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(scripted ? { value: progressFixture.value, ...props } : props, host));
    return host.querySelector<HTMLElement>(".culmen-progress")!;
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  describe.each(["light", "dark"])("Progress in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("Progress spec conformance", () => {
    test("renders the markup in the spec", () => {
      const rendered = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(rendered))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount());
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });
  });

  describe("Progress layout", () => {
    test("fills the track in proportion to the value", () => {
      const root = mount();
      const ratio =
        indicator(root).getBoundingClientRect().width / track(root).getBoundingClientRect().width;
      expect(ratio).toBeCloseTo(progressFixture.value / 100, 2);
    });

    test("forwards class to the root", () => {
      const root = mount({ class: "app-upload" });
      expect(root.classList.contains("culmen-progress")).toBe(true);
      expect(root.classList.contains("app-upload")).toBe(true);
    });
  });

  describe.runIf(scripted)("Progress behavior", () => {
    test("marks every part complete at the maximum", () => {
      const root = mount({ value: 100 });
      expect(root.hasAttribute("data-complete")).toBe(true);
      expect(indicator(root).hasAttribute("data-complete")).toBe(true);
    });

    test("drops its value and sweeps while indeterminate", () => {
      const root = mount({ value: null });
      expect(root.hasAttribute("aria-valuenow")).toBe(false);
      expect(root.hasAttribute("data-indeterminate")).toBe(true);
      expect(getComputedStyle(indicator(root)).animationName).toBe("culmen-progress-sweep");
    });
  });

  describe("Progress in forced colors", () => {
    test.runIf(server.browser === "chromium")(
      "outlines the track and fills in Highlight",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const root = mount();
          const probe = document.createElement("span");
          probe.style.color = "Highlight";
          document.body.append(probe);
          expect(getComputedStyle(indicator(root)).backgroundColor).toBe(
            getComputedStyle(probe).color,
          );
          expect(getComputedStyle(track(root)).borderTopStyle).toBe("solid");
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );
  });
}
