import type { ChecklistTaskState } from "@culmen/core";
import spec from "@culmen/core/specs/checklist";
import { describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { drawnIcon, renderMarkup } from "./markup.ts";
import { expectNoAxeViolations } from "./overlay.ts";
import { describeStatic, type StaticContract } from "./static.ts";

export interface ChecklistContract extends Omit<StaticContract<typeof spec>, "children"> {
  title: string;
  description?: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  tasks: readonly (ChecklistTaskState & {
    label: string;
    description?: string;
  })[];
  withActions?: boolean;
  onClose?: () => void;
}

export type Render = (props: ChecklistContract, container: HTMLElement) => () => void;

export const renderChecklistMarkup: Render = ({ class: className }, container) =>
  renderMarkup(spec)(className === undefined ? {} : { class: className }, container);

const fixture: ChecklistContract = {
  title: "Get started",
  description: "Set up your workspace.",
  tasks: [
    { id: "project", label: "Create a project", status: "done" },
    {
      id: "invite",
      label: "Invite your team",
      status: "pending",
      description: "Work on issues together.",
    },
    {
      id: "billing",
      label: "Connect billing",
      status: "pending",
      disabled: true,
      description: "Ask an owner to do this.",
    },
    { id: "theme", label: "Pick a theme", status: "pending", optional: true },
  ],
};

const everyTask = (status: "pending" | "done") =>
  fixture.tasks.map((task) => ({ ...task, status, disabled: false }));

const textOf = (root: Element, part: string) =>
  [...root.querySelectorAll(`.culmen-checklist__${part}`)].map((element) => element.textContent);

export function describeChecklist(render: Render, { scripted = true } = {}) {
  const mount = describeStatic<typeof spec, ChecklistContract>(
    spec,
    render,
    fixture,
    renderChecklistMarkup,
  );

  describe("Checklist content", () => {
    test("is a region named by its title, with the count in text and the bar out of the way", () => {
      const root = mount();
      expect(root).toHaveAccessibleName("Get started");
      expect(textOf(root, "count")).toEqual(["1 of 3 done"]);
      const bar = root.querySelector(".culmen-checklist__bar")!;
      expect(bar.getAttribute("aria-hidden")).toBe("true");
      const track = bar.querySelector(".culmen-progress__track")!.getBoundingClientRect();
      const filled = bar.querySelector(".culmen-progress__indicator")!.getBoundingClientRect();
      expect(filled.width / track.width).toBeCloseTo(0.33, 1);
    });

    test("says the status of each task in text and gives each its own icon", () => {
      const root = mount();
      expect(textOf(root, "status")).toEqual(["Done", "Not done", "Not available yet", "Not done"]);
      expect(textOf(root, "optional")).toEqual(["Optional"]);
      const icons = [...root.querySelectorAll(".culmen-checklist__task")].map((task) =>
        drawnIcon(task),
      );
      expect(new Set(icons.slice(0, 3)).size).toBe(3);
      expect(icons[3]).toBe(icons[1]);
    });

    test("makes the label of only the next task bold", () => {
      const weights = [...mount().querySelectorAll(".culmen-checklist__label")].map((label) =>
        Number(getComputedStyle(label).fontWeight),
      );
      expect(weights[1]).toBeGreaterThan(weights[0]!);
      expect(new Set([weights[0], weights[2], weights[3]]).size).toBe(1);
    });
  });

  describe.runIf(scripted)("Checklist behavior", () => {
    test("marks itself complete when only optional tasks are left", () => {
      const tasks = everyTask("done").map((task) =>
        task.optional ? { ...task, status: "pending" as const } : task,
      );
      const root = mount({ tasks });
      expect(root.hasAttribute("data-complete")).toBe(true);
      expect(textOf(root, "count")).toEqual(["3 of 3 done"]);
      expect(root.querySelector("[data-next]")).toBeNull();
      expect(mount().hasAttribute("data-complete")).toBe(false);
    });

    test("shows no count when every task is optional", () => {
      const root = mount({
        tasks: everyTask("pending").map((task) => ({ ...task, optional: true })),
      });
      expect(textOf(root, "count")).toEqual([]);
      expect(root.querySelector(".culmen-checklist__bar")).toBeNull();
    });

    test("reaches the actions in order, then the close button, and passes axe", async () => {
      const onClose = vi.fn();
      const root = mount({
        headingLevel: 2,
        onClose,
        tasks: everyTask("pending"),
        withActions: true,
      });
      expect(root.querySelector("h2")!.textContent).toBe("Get started");
      await expectNoAxeViolations();
      const reached: (string | null)[] = [];
      for (let presses = 0; presses < 5; presses++) {
        await userEvent.keyboard("{Tab}");
        const active = document.activeElement!;
        reached.push(active.getAttribute("aria-label") ?? active.textContent);
      }
      expect(reached).toEqual([
        "Open project",
        "Open invite",
        "Open billing",
        "Open theme",
        "Dismiss",
      ]);
      await userEvent.keyboard("{Enter}");
      expect(onClose).toHaveBeenCalledOnce();
      expect(mount().querySelector(".culmen-checklist__close")).toBeNull();
    });

    test("names the actions after their task", () => {
      const groups = mount({ withActions: true }).querySelectorAll(".culmen-checklist__actions");
      expect([...groups].map((group) => group.getAttribute("role"))).toEqual(
        Array(4).fill("group"),
      );
      expect(groups[1]).toHaveAccessibleName("Invite your team");
    });

    test("puts the actions under the text where there is no room beside it", () => {
      const host = document.createElement("main");
      const tasks = [fixture.tasks[1]!];
      const below = (width: string) => {
        host.style.inlineSize = width;
        document.body.append(host);
        const root = mount({ tasks, withActions: true }, host);
        const text = root.querySelector(".culmen-checklist__text")!.getBoundingClientRect();
        const actions = root.querySelector(".culmen-checklist__actions")!.getBoundingClientRect();
        return actions.top >= text.bottom;
      };
      expect(below("17rem")).toBe(true);
      expect(below("32rem")).toBe(false);
    });
  });
}
