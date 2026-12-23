import "@culmen/tokens/theme.css";
import spec from "@culmen/core/specs/run-timeline";
import type { ChangeDetails, RunTimelineRow } from "@culmen/core";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const runTimelineFixture: readonly RunTimelineRow[] = [
  {
    id: "release",
    title: "Prepare release 2.4",
    agent: "Release agent",
    status: "waiting",
    start: 0,
    spans: [
      { status: "running", start: 0, end: 240_000 },
      { status: "failed", start: 240_000, end: 300_000 },
      { status: "waiting", start: 300_000 },
    ],
    children: [
      {
        id: "tests",
        title: "Fix the upload test",
        status: "done",
        start: 60_000,
        spans: [{ status: "running", start: 60_000, end: 180_000 }],
        children: [
          {
            id: "run",
            title: "run_tests",
            kind: "tool-call",
            status: "done",
            start: 90_000,
            spans: [{ status: "running", start: 90_000, end: 120_000 }],
          },
        ],
      },
    ],
  },
];

export interface RunTimelineContract {
  class?: string;
  onTimeChange?: (time: number, details: ChangeDetails) => void;
  onValueChange?: (value: string | null, details: ChangeDetails) => void;
  onExpandedChange?: (expanded: string[], details: ChangeDetails) => void;
}

export type Render = (props: RunTimelineContract, container: HTMLElement) => () => void;

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(
      ([name]) => !["style", "data-slot", "id", "value"].includes(name),
    ),
  ),
  children: node.children.map(contract),
});

const box = (element: Element) => element.getBoundingClientRect();

export function describeRunTimeline(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: RunTimelineContract = {}, inlineSize = "56rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${inlineSize}; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-run-timeline")!;
    const row = (title: string) =>
      [...root.querySelectorAll<HTMLElement>(".culmen-run-timeline__row")].find(
        (entry) => entry.querySelector(".culmen-run-timeline__title")!.textContent === title,
      )!;
    const handle = root.querySelector<HTMLInputElement>(".culmen-run-timeline__seek")!;
    return { root, row, handle };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  const lead = "Prepare release 2.4";
  const branch = "Fix the upload test";
  const leaf = "run_tests";

  describe.each(["light", "dark"])("RunTimeline in %s mode", (mode) => {
    test("passes axe", async () => {
      document.body.dataset.mode = mode;
      mount();
      const { violations } = await axe.run(document.body);
      expect(violations.map((violation) => violation.id)).toEqual([]);
    });
  });

  describe("RunTimeline spec conformance", () => {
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

    test("says when each row started and what it did", () => {
      const bar = mount().row(lead).querySelector(".culmen-run-timeline__bar")!;
      expect(bar.getAttribute("aria-label")).toBe(
        "Starts 0 seconds into the run, lasts 10 minutes. Working: 4 minutes. Stopped on an error: 1 minute. Waiting for you: 5 minutes",
      );
    });

    test.each(["56rem", "20rem"])("lines the handle up with the bars at %s", (inlineSize) => {
      const { root, row } = mount({}, inlineSize);
      const bar = box(row(lead).querySelector(".culmen-run-timeline__bar")!);
      const line = box(root.querySelector(".culmen-run-timeline__line")!);
      const seek = box(root.querySelector(".culmen-run-timeline__seek")!);
      const thumb = 16;
      expect(line.x + line.width / 2).toBeCloseTo(bar.x + bar.width / 4, 0);
      expect(seek.x + thumb / 2).toBeCloseTo(bar.x, 0);
      expect(seek.width - thumb).toBeCloseTo(bar.width, 0);
      expect(root.scrollWidth).toBe(root.clientWidth);
    });

    test("puts a name above its bar when it is narrow", () => {
      const wide = mount().row(lead);
      const narrow = mount({}, "20rem").row(lead);
      const [name, bar] = [".culmen-run-timeline__name", ".culmen-run-timeline__bar"] as const;
      expect(box(wide.querySelector(bar)!).x).toBeGreaterThan(box(wide.querySelector(name)!).right);
      expect(box(narrow.querySelector(bar)!).y).toBeGreaterThanOrEqual(
        box(narrow.querySelector(name)!).bottom,
      );
    });

    test("gives the arrow and the handle a target of at least 24 by 24 pixels", () => {
      const { root, handle } = mount();
      const area = getComputedStyle(
        root.querySelector(".culmen-run-timeline__indicator")!,
        "::after",
      );
      expect(parseFloat(area.inlineSize)).toBeGreaterThanOrEqual(24);
      expect(parseFloat(area.blockSize)).toBeGreaterThanOrEqual(24);
      expect(handle.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icons still when the user prefers reduced motion",
      async () => {
        const { row } = mount();
        const svg = row(lead).querySelector<SVGElement>("svg")!;
        svg.dataset.status = "running";
        const icon = getComputedStyle(svg);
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

  describe.runIf(scripted)("RunTimeline behavior", () => {
    test("arrow keys move the handle and say the moment", async () => {
      const onTimeChange = vi.fn();
      const { handle } = mount({ onTimeChange });
      handle.focus();
      await userEvent.keyboard("{ArrowRight}");
      expect(onTimeChange.mock.calls[0]![0]).toBeGreaterThan(150_000);
      expect(onTimeChange.mock.calls[0]![1]).toMatchObject({ source: "keyboard" });
      await userEvent.keyboard("{End}");
      expect(handle.getAttribute("aria-valuetext")).toBe("10 minutes into the run");
      await userEvent.keyboard("{Home}");
      expect(handle.getAttribute("aria-valuetext")).toBe("0 seconds into the run");
    });

    test("puts the handle back when the move is refused", async () => {
      const { handle } = mount({ onTimeChange: (_time, details) => details.cancel() });
      handle.focus();
      await userEvent.keyboard("{End}");
      expect(handle.valueAsNumber).toBe(150_000);
    });

    test("pressing a row selects it and leaves its branch as it was", async () => {
      const onValueChange = vi.fn();
      const onExpandedChange = vi.fn();
      const { row } = mount({ onValueChange, onExpandedChange });
      await userEvent.click(row(branch).querySelector(".culmen-run-timeline__title")!);
      expect(onValueChange.mock.calls[0]![0]).toBe("tests");
      expect(row(branch).getAttribute("aria-selected")).toBe("true");
      expect(onExpandedChange).not.toHaveBeenCalled();
    });

    test("the arrow opens a branch without selecting the row", async () => {
      const onValueChange = vi.fn();
      const onExpandedChange = vi.fn();
      const { row } = mount({ onValueChange, onExpandedChange });
      expect(row(leaf)).toBeUndefined();
      await userEvent.click(row(branch).querySelector(".culmen-run-timeline__indicator")!);
      expect(onExpandedChange.mock.calls[0]![0]).toEqual(["release", "tests"]);
      expect(onValueChange).not.toHaveBeenCalled();
      expect(row(leaf).getAttribute("aria-level")).toBe("3");
    });

    test("arrow keys walk the rows, open a branch and reach its bar", async () => {
      const { row } = mount();
      row(lead).focus();
      await userEvent.keyboard("{ArrowDown}");
      expect(document.activeElement).toBe(row(branch));
      await userEvent.keyboard("{ArrowRight}{ArrowDown}");
      expect(document.activeElement).toBe(row(leaf));
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(document.activeElement).toBe(row(leaf).querySelector(".culmen-run-timeline__bar"));
    });
  });
}
