import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/run-tree";
import { agentStatusIcons, type ChangeDetails, type RunRow } from "@culmen/core";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const runFixture: readonly RunRow[] = [
  {
    id: "release",
    title: "Prepare release 2.4",
    agent: "Release agent",
    status: "waiting",
    waiting: 3,
    children: [
      {
        id: "tests",
        title: "Fix the flaky upload test",
        agent: "Test agent",
        status: "running",
        waiting: 2,
        children: [{ id: "patch", title: "Patch the retry loop", status: "waiting", waiting: 2 }],
      },
    ],
  },
  { id: "deps", title: "Update dependencies", agent: "Upkeep agent", status: "canceled" },
];

export interface RunTreeContract {
  class?: string;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

export type Render = (props: RunTreeContract, container: HTMLElement) => () => void;

const nestedItemsShareText = { rules: { "label-content-name-mismatch": { enabled: false } } };

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => name !== "style" && name !== "data-slot"),
  ),
  children: node.children.map(contract),
});

export function describeRunTree(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: RunTreeContract = {}) => {
    const host = document.createElement("main");
    host.style.cssText = "inline-size: 20rem; background: var(--culmen-color-bg-canvas)";
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-run-tree")!;
    const item = (title: string) =>
      [...root.querySelectorAll<HTMLElement>(".culmen-tree__item")].find(
        (entry) => entry.querySelector(".culmen-run-tree__title")!.textContent === title,
      )!;
    const row = (title: string) => item(title).querySelector<HTMLElement>(".culmen-tree__label")!;
    const waiting = (title: string) =>
      row(title).querySelector(".culmen-run-tree__waiting")?.textContent;
    return { root, item, row, waiting };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const lead = "Prepare release 2.4";
  const branch = "Fix the flaky upload test";
  const leaf = "Update dependencies";

  describe.each(["light", "dark"])("RunTree in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body, nestedItemsShareText);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("RunTree spec conformance", () => {
    test("renders the markup in the spec", () => {
      const { root } = mount();
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec)({}, expected));
      expect(contract(structure(root))).toEqual(contract(structure(expected.firstElementChild!)));
    });

    test("defines every documented CSS variable", () => {
      const style = getComputedStyle(mount().root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
    });

    test("forwards class to the root", () => {
      expect(mount({ class: "app-runs" }).root.classList.contains("app-runs")).toBe(true);
    });

    test("shows each status as an icon and as a word for screen readers", () => {
      const { row } = mount();
      const shown = [lead, branch, leaf].map((title) => [
        structure(row(title).querySelector(".culmen-run-tree__icon")!).children[0]!.attributes.href,
        row(title).querySelector(".culmen-run-tree__status")!.textContent,
      ]);
      expect(shown).toEqual([
        [`#${agentStatusIcons.waiting.name}`, "Waiting for you"],
        [`#${agentStatusIcons.running.name}`, "Working"],
        [`#${agentStatusIcons.canceled.name}`, "Canceled"],
      ]);
    });

    test("counts all requests of a closed branch, and only its own once it is open", () => {
      const { waiting } = mount();
      expect(waiting(branch)).toBe("2 to answer");
      expect(waiting(lead)).toBe("1 to answer");
      expect(waiting(leaf)).toBeUndefined();
    });

    test("gives the arrow a target of at least 24 by 24 pixels", () => {
      const { root } = mount();
      const area = getComputedStyle(root.querySelector(".culmen-tree__indicator")!, "::after");
      expect(parseFloat(area.inlineSize)).toBeGreaterThanOrEqual(24);
      expect(parseFloat(area.blockSize)).toBeGreaterThanOrEqual(24);
    });

    test("wraps a long title inside the row", () => {
      const { root, row } = mount();
      row(branch).querySelector(".culmen-run-tree__title")!.textContent = "x".repeat(200);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test.runIf(server.browser === "chromium")(
      "draws status icons in the color of their row in forced colors",
      async () => {
        await commands.emulateForcedColors(true);
        try {
          const { row } = mount();
          for (const title of [lead, branch])
            expect(getComputedStyle(row(title).querySelector("svg")!).color).toBe(
              getComputedStyle(row(title)).color,
            );
        } finally {
          await commands.emulateForcedColors(false);
        }
      },
    );

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        const { row } = mount();
        const icon = getComputedStyle(row(branch).querySelector("svg")!);
        expect(icon.animationName).not.toBe("none");
        await commands.emulateReducedMotion(true);
        try {
          expect(icon.animationName).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );
  });

  describe.runIf(scripted)("RunTree behavior", () => {
    test("pressing a run selects it and leaves its branch as it was", async () => {
      const onValueChange = vi.fn();
      const onExpandedChange = vi.fn();
      const { item, row } = mount({ onValueChange, onExpandedChange });
      await userEvent.click(row(branch).querySelector(".culmen-run-tree__title")!);
      expect(onValueChange.mock.calls[0]![0]).toBe("tests");
      expect(onValueChange.mock.calls[0]![1]).toMatchObject({ reason: "item-press" });
      expect(item(branch).getAttribute("aria-selected")).toBe("true");
      expect(onExpandedChange).not.toHaveBeenCalled();
    });

    test("the arrow opens and closes a branch without selecting the run", async () => {
      const onValueChange = vi.fn();
      const onExpandedChange = vi.fn();
      const { item, row, waiting } = mount({ onValueChange, onExpandedChange });
      await userEvent.click(row(branch).querySelector(".culmen-tree__indicator")!);
      expect(item(branch).getAttribute("aria-expanded")).toBe("true");
      expect(onExpandedChange.mock.calls[0]![0]).toEqual(["release", "tests"]);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(waiting(branch)).toBeUndefined();
      expect(waiting("Patch the retry loop")).toBe("2 to answer");
    });

    test("arrow keys open, enter, leave and close a branch", async () => {
      const { item, waiting } = mount();
      item(lead).focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(document.activeElement).toBe(item(branch));
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(document.activeElement).toBe(item("Patch the retry loop"));
      await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
      expect(document.activeElement).toBe(item(lead));
      expect(item(lead).getAttribute("aria-expanded")).toBe("false");
      expect(waiting(lead)).toBe("3 to answer");
      await userEvent.keyboard("{End}");
      expect(document.activeElement).toBe(item(leaf));
    });

    test("typing finds a run by its title", async () => {
      const { item } = mount();
      item(lead).focus();
      await userEvent.keyboard("up");
      expect(document.activeElement).toBe(item(leaf));
    });
  });
}
