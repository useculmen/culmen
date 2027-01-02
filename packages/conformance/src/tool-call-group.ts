import {
  toolCallIcons,
  toolCallOutcomes,
  toolCallStatuses,
  type GroupedToolCall,
} from "@culmen/core";
import spec from "@culmen/core/specs/tool-call-group";
import axe from "axe-core";
import { describe, expect, test } from "vitest";
import { commands, server, userEvent } from "vitest/browser";
import { drawnIcon, renderMarkup } from "./markup.ts";
import { groupedCalls, toolCallGroupFixture } from "./samples/tool-call-group.ts";
import { describeStatic } from "./static.ts";

export interface ToolCallGroupContract {
  calls: readonly GroupedToolCall[];
  duration?: number;
  open?: boolean;
  defaultOpen?: boolean;
  class?: string;
}

export type Render = (props: ToolCallGroupContract, container: HTMLElement) => () => void;

export const renderToolCallGroupMarkup: Render = (props, container) =>
  renderMarkup(spec)(props.class === undefined ? {} : { class: props.class }, container);

const lineOf = (root: Element) =>
  root.querySelector<HTMLButtonElement>(".culmen-tool-call-group__line")!;

const shownCalls = (root: Element) =>
  [...root.querySelectorAll(".culmen-tool-call-group__call")].flatMap((call, index) =>
    call.checkVisibility() ? [index] : [],
  );

const words = (root: Element) =>
  [...lineOf(root).querySelectorAll("span")].map((part) => part.textContent);

const motionOf = (root: Element) =>
  getComputedStyle(root.querySelector(".culmen-tool-call-group__icon")!).animationName;

export function describeToolCallGroup(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, ToolCallGroupContract>(
    spec,
    render,
    toolCallGroupFixture,
    renderToolCallGroupMarkup,
  );
  describe("ToolCallGroup", () => {
    test("says the steps and the time, with a check in place of the word", () => {
      const root = mount();
      expect(words(root)).toEqual(["2 steps, 12s", "Done"]);
      expect(drawnIcon(lineOf(root))).toBe(toolCallIcons.done.name);
      const word = root.querySelector(".culmen-tool-call-group__done")!;
      expect(word.checkVisibility()).toBe(true);
      expect(word.getBoundingClientRect().width).toBeLessThanOrEqual(1);
    });

    test("meets the 24 by 24 CSS pixel target size", () => {
      expect(lineOf(mount()).getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    });
  });

  describe.runIf(scripted)("ToolCallGroup behavior", () => {
    describe.each(["light", "dark"])("in %s mode", (mode) => {
      test.each(toolCallStatuses)("passes axe with a call that is %s", async (status) => {
        document.body.dataset.mode = mode;
        mount({ calls: groupedCalls("done", status) });
        const { violations } = await axe.run(document.body);
        expect(violations.map((violation) => violation.id)).toEqual([]);
      });
    });

    test("folds the calls until a person opens the line", () => {
      const root = mount();
      expect(shownCalls(root)).toEqual([]);
      lineOf(root).click();
      return expect.poll(() => shownCalls(root)).toEqual([0, 1]);
    });

    test.each(["{Enter}", " "])("shows and folds the calls with %s", async (key) => {
      const root = mount();
      const line = lineOf(root);
      line.focus();
      await userEvent.keyboard(key);
      expect(line.getAttribute("aria-expanded")).toBe("true");
      await userEvent.keyboard(key);
      expect(line.getAttribute("aria-expanded")).toBe("false");
      expect(shownCalls(root)).toEqual([]);
      expect(document.activeElement).toBe(line);
    });

    test("names the tool that runs, and gives no time until every call is over", () => {
      const running = mount({ calls: groupedCalls("done", "running"), duration: 3 });
      expect(words(running)).toEqual(["2 steps", "Running search_docs"]);
      expect(running.dataset["status"]).toBe("running");
      const several = mount({ calls: groupedCalls("running", "running", "running") });
      expect(words(several)).toEqual(["3 steps", "Running edit_file and 2 more"]);
      expect(words(mount({ calls: groupedCalls("done", "preparing") }))).toEqual([
        "2 steps",
        "Preparing search_docs",
      ]);
    });

    test.each(toolCallOutcomes)("says in words on the line that a call is %s", (status) => {
      const root = mount({ calls: groupedCalls("done", status, "done") });
      expect(root.querySelector(`[data-status="${status}"]`)).not.toBeNull();
      const [steps, outcome] = words(root);
      expect(steps).toMatch(/^3 steps/);
      expect(outcome).toMatch(/^1 (waiting for you|failed|denied|canceled)$/);
      expect(drawnIcon(lineOf(root))).toBe(toolCallIcons[status].name);
    });

    test("keeps a call that waits for a person in view", () => {
      expect(shownCalls(mount({ calls: groupedCalls("done", "waiting", "done") }))).toEqual([1]);
    });

    test("shows one call alone, without a line", () => {
      const root = mount({ calls: groupedCalls("done") });
      expect(lineOf(root)).toBeNull();
      expect(shownCalls(root)).toEqual([0]);
    });

    test.runIf(server.browser === "chromium")(
      "keeps its icon still when the user prefers reduced motion",
      async () => {
        const calls = groupedCalls("done", "running");
        expect(motionOf(mount({ calls }))).not.toBe("none");
        await commands.emulateReducedMotion(true);
        try {
          expect(motionOf(mount({ calls }))).toBe("none");
        } finally {
          await commands.emulateReducedMotion(false);
        }
      },
    );
  });
}
