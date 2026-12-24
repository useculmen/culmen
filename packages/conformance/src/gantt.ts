import "@culmen/tokens/theme.css";
import { changedBy, type ComponentSpec } from "@culmen/core";
import type { GanttChangeDetails, GanttTask } from "@culmen/core/engines/time";
import spec from "@culmen/core/specs/gantt";
import axe from "axe-core";
import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { renderMarkup, structure, type Structure } from "./markup.ts";

export const ganttFixture = {
  "aria-label": "Launch plan",
  calendar: { workdays: [1, 2, 3, 4, 5] as const },
  now: "2027-03-18",
  defaultTasks: [
    { id: "design", label: "Design", start: "2027-03-01", end: "2027-03-05", progress: 100 },
    { id: "build", label: "Build", start: "2027-03-08", end: "2027-03-19", waitsFor: ["design"] },
    { id: "test", label: "Test", start: "2027-03-22", end: "2027-03-26", waitsFor: ["build"] },
    { id: "launch", label: "Launch", start: "2027-03-29", waitsFor: ["test"] },
  ] as GanttTask[],
};

const phases: GanttTask[] = [
  { id: "phase", label: "Phase" },
  { id: "one", label: "One", parent: "phase", start: "2027-03-01", end: "2027-03-02" },
  { id: "two", label: "Two", parent: "phase", start: "2027-03-03", end: "2027-03-04" },
  { id: "after", label: "After", start: "2027-03-10", end: "2027-03-11", waitsFor: ["two"] },
];

export interface GanttContract {
  class?: string;
  defaultTasks?: GanttTask[];
  editable?: boolean;
  onTasksChange?: (tasks: GanttTask[], details: GanttChangeDetails) => void;
}

export type Render = (props: GanttContract, container: HTMLElement) => () => void;

const ignored = new Set(["data-slot", "style"]);

const contract = (node: Structure): Structure => ({
  ...node,
  attributes: Object.fromEntries(
    Object.entries(node.attributes).filter(([name]) => !ignored.has(name)),
  ),
  children: node.children.map(contract),
});

const watch = () => vi.fn<NonNullable<GanttContract["onTasksChange"]>>();

const heard = () =>
  [
    ...document.querySelectorAll(
      '[aria-live="assertive"], [role="alert"], [data-ui-sdk-announcer="assertive"]',
    ),
  ]
    .map((region) => region.textContent)
    .join(" ");

const focused = () => {
  const cell = document.activeElement as HTMLElement | null;
  return [cell?.closest<HTMLElement>("[data-task]")?.dataset["task"], cell?.dataset["column"]];
};

const dragBy = (target: HTMLElement, x: number, pointerType = "mouse") => {
  const box = target.getBoundingClientRect();
  const send = (type: string, part: number) =>
    target.dispatchEvent(
      new PointerEvent(type, {
        pointerType,
        pointerId: 1,
        isPrimary: true,
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        clientX: box.x + 5 + x * part,
        clientY: box.y + box.height / 2,
        bubbles: true,
        cancelable: true,
      }),
    );
  send("pointerdown", 0);
  for (const part of [0.25, 0.5, 1]) send("pointermove", part);
  send("pointerup", 1);
};

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');

export function describeGantt(render: Render, { scripted = true } = {}) {
  const disposers: (() => void)[] = [];
  document.body.classList.add("culmen");

  const mount = (props: GanttContract = {}, width = "64rem") => {
    const host = document.createElement("main");
    host.style.cssText = `inline-size: ${width}; block-size: 40rem; background: var(--culmen-color-bg-canvas)`;
    document.body.append(host);
    disposers.push(render(props, host));
    const root = host.querySelector<HTMLElement>(".culmen-gantt")!;
    const cell = (task: string, column: string) =>
      root.querySelector<HTMLElement>(`[data-task="${task}"] > [data-column="${column}"]`)!;
    const bar = (task: string) => cell(task, "timeline").querySelector<HTMLElement>("div")!;
    const dates = () =>
      [...root.querySelectorAll('[role="gridcell"][data-column="dates"]')].map(
        (entry) => entry.textContent,
      );
    const status = () => root.querySelector<HTMLElement>(".culmen-gantt__status");
    const answer = (index: number) => status()!.querySelectorAll("button")[index]!;
    return { root, cell, bar, dates, status, answer };
  };

  afterEach(() => {
    for (const dispose of disposers.splice(0)) dispose();
    document.body.replaceChildren();
    delete document.body.dataset.mode;
  });

  test.each(["light", "dark"])("Gantt passes axe in %s mode", async (mode) => {
    document.body.dataset.mode = mode;
    mount();
    const { violations } = await axe.run(document.body);
    expect(violations.map((violation) => violation.id)).toEqual([]);
  });

  describe("Gantt spec conformance", () => {
    test("renders the markup in the spec", () => {
      const expected = document.createElement("div");
      disposers.push(renderMarkup(spec as ComponentSpec)({}, expected));
      expect(contract(structure(mount().root))).toEqual(
        contract(structure(expected.firstElementChild!)),
      );
    });

    test("the chart is one tab stop", () => {
      const { root } = mount();
      const grid = root.querySelector('[role="treegrid"]')!;
      expect(
        [...grid.querySelectorAll<HTMLElement>("*")].filter((entry) => entry.tabIndex === 0),
      ).toHaveLength(1);
    });

    test("the timeline says what the other columns do not", () => {
      const { cell } = mount();
      expect(cell("design", "timeline").querySelector(".culmen-gantt__note")!.textContent).toBe(
        "100% done, 1 day to spare",
      );
      expect(cell("build", "waitsFor").textContent).toBe("Design");
    });

    test("defines every documented CSS variable and forwards class", () => {
      const { root } = mount({ class: "app-plan" });
      const style = getComputedStyle(root);
      for (const name of spec.cssVars) expect(style.getPropertyValue(name)).not.toBe("");
      expect(root.classList.contains("app-plan")).toBe(true);
    });
  });

  describe.runIf(scripted)("Gantt behavior", () => {
    test("moving a linked task shows which others move before anything changes", async () => {
      const onTasksChange = watch();
      const { cell, dates, status, answer } = mount({ onTasksChange });
      const before = dates();
      cell("build", "timeline").focus();
      await userEvent.keyboard(" ");
      await expect.poll(heard).toContain("Picked up Build, Mar 8 – 19.");
      await userEvent.keyboard("{ArrowRight>2/}");
      await expect.poll(heard).toContain("Mar 10 – 23. Also moves Test and Launch.");
      expect(dates()).toEqual(["Mar 1 – 5", "Mar 10 – 23", "Mar 24 – 30", "Mar 30"]);
      expect(status()!.textContent).toBe("Also moves Test and Launch.");
      await userEvent.keyboard(" ");
      expect(status()!.getAttribute("aria-label")).toBe(
        "Moving Build to Mar 10 – 23 also moves Test and Launch.",
      );
      expect(onTasksChange).not.toHaveBeenCalled();
      await expect.poll(() => document.activeElement).toBe(answer(0));
      await userEvent.click(answer(1));
      expect(dates()).toEqual(before);
      expect(onTasksChange).not.toHaveBeenCalled();
      await expect.poll(focused).toEqual(["build", "timeline"]);
    });

    test("confirming makes one change with every task that moved", async () => {
      const onTasksChange = watch();
      const { cell, answer, status } = mount({ onTasksChange });
      cell("build", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight>2/} ");
      await expect.poll(() => document.activeElement).toBe(answer(0));
      expect(answer(0).textContent).toBe("Move 3 tasks");
      await userEvent.keyboard("{Enter}");
      expect(onTasksChange).toHaveBeenCalledOnce();
      const [tasks, details] = onTasksChange.mock.calls[0]!;
      expect(tasks[1]).toMatchObject({ start: "2027-03-10", end: "2027-03-23" });
      expect(details.reason).toBe("confirm-press");
      expect(details.move.task).toBe("build");
      expect(details.move.changes.map(({ task }) => task)).toEqual(["build", "test", "launch"]);
      expect(changedBy(details)).toBe("person");
      expect(status()).toBeNull();
      await expect.poll(focused).toEqual(["build", "timeline"]);
    });

    test("a task that no other waits for moves at once, over a weekend", async () => {
      const onTasksChange = watch();
      const { cell } = mount({ onTasksChange });
      cell("launch", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight>5/} ");
      expect(onTasksChange.mock.calls[0]![1]).toMatchObject({
        reason: "move-key",
        source: "keyboard",
        move: { changes: [{ task: "launch", to: { start: "2027-04-05" } }] },
      });
      await userEvent.keyboard(" {ArrowLeft} ");
      expect(onTasksChange.mock.calls[1]![1].move.changes[0]!.to.start).toBe("2027-04-02");
    });

    test("a task cannot start before the one it waits for ends", async () => {
      const onTasksChange = watch();
      const { cell, status } = mount({ onTasksChange });
      cell("build", "timeline").focus();
      await userEvent.keyboard(" {ArrowLeft}");
      await expect.poll(heard).toContain("Build has to wait until Design ends.");
      expect(status()!.textContent).toBe("Build has to wait until Design ends.");
      await userEvent.keyboard("{Escape}");
      expect(status()).toBeNull();
      expect(onTasksChange).not.toHaveBeenCalled();
    });

    test("Shift with an arrow key and the edge of a bar change when a task ends", async () => {
      const onTasksChange = watch();
      const { cell, bar } = mount({ onTasksChange, defaultTasks: phases });
      cell("after", "timeline").focus();
      await userEvent.keyboard(" {Shift>}{ArrowRight}{/Shift} ");
      expect(onTasksChange.mock.calls[0]![1].move.changes[0]!.to).toEqual({
        start: "2027-03-10",
        end: "2027-03-12",
      });
      const day = bar("after").getBoundingClientRect().width / 3;
      dragBy(bar("after").querySelector('[data-span-edge="end"]')!, -day);
      await expect.poll(() => onTasksChange.mock.calls.length).toBe(2);
      expect(onTasksChange.mock.calls[1]![1]).toMatchObject({
        reason: "drag",
        move: { changes: [{ to: { end: "2027-03-11" } }] },
      });
    });

    test("dragging asks first when others move, and a finger does not drag", async () => {
      const onTasksChange = watch();
      const { bar, status, answer } = mount({ onTasksChange });
      const day = bar("build").getBoundingClientRect().width / 12;
      dragBy(bar("build"), day * 2, "touch");
      expect(status()).toBeNull();
      dragBy(bar("build"), day * 2);
      await expect.poll(() => status()?.textContent).toContain("Moving Build to Mar 10 – 23");
      expect(onTasksChange).not.toHaveBeenCalled();
      await userEvent.click(answer(0));
      expect(onTasksChange).toHaveBeenCalledOnce();
    });

    test("a phase opens and closes, and moves the tasks under it", async () => {
      const onTasksChange = watch();
      const { root, cell } = mount({ onTasksChange, defaultTasks: phases });
      const row = () => root.querySelector('[data-task="phase"]')!;
      cell("phase", "task").focus();
      await userEvent.keyboard("{ArrowLeft}");
      expect(row().getAttribute("aria-expanded")).toBe("false");
      expect(cell("one", "task")).toBeNull();
      await userEvent.keyboard("{ArrowRight}{ArrowRight}");
      expect(cell("one", "task")).not.toBeNull();
      expect(focused()).toEqual(["phase", "dates"]);
      cell("phase", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight} ");
      expect(onTasksChange.mock.calls[0]![1].move.changes.map(({ task }) => task)).toEqual([
        "one",
        "two",
      ]);
    });

    test("one key goes to the task it waits for, and one comes back", async () => {
      const { cell } = mount();
      cell("test", "waitsFor").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(focused).toEqual(["build", "task"]);
      await userEvent.keyboard("{Backspace}");
      await expect.poll(focused).toEqual(["test", "waitsFor"]);
      await userEvent.keyboard("{Home}l");
      await expect.poll(focused).toEqual(["launch", "task"]);
      await userEvent.keyboard("{Control>}{Home}{/Control}");
      await expect.poll(focused).toEqual(["design", "task"]);
    });

    test("a task opens with its dates, and the form asks before others move", async () => {
      const onTasksChange = watch();
      const { cell, status, answer } = mount({ onTasksChange });
      cell("build", "task").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(dialog).not.toBeNull();
      expect(dialog()!.textContent).toContain("Mar 8 – 19");
      const [start, end] = dialog()!.querySelectorAll<HTMLInputElement>(
        ".culmen-date-picker__input",
      );
      const save = () => [...dialog()!.querySelectorAll("button")].at(-1)!;
      await userEvent.fill(start!, "3/3/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click(save());
      await expect.poll(() => dialog()?.textContent).toContain("wait until Design ends");
      expect(end!.value).toBe("03/16/2027");
      await userEvent.fill(start!, "3/8/2027");
      await userEvent.keyboard("{Tab}");
      await expect.poll(() => end!.value).toBe("03/19/2027");
      await userEvent.fill(end!, "3/23/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click(save());
      await expect.poll(dialog).toBeNull();
      expect(status()!.textContent).toContain("also moves Test and Launch");
      await expect.poll(() => document.activeElement).toBe(answer(0));
      await userEvent.keyboard("{Escape}");
      expect(status()).toBeNull();
      expect(onTasksChange).not.toHaveBeenCalled();
    });

    test("the form shows the workdays that it saves", async () => {
      const onTasksChange = watch();
      const { cell } = mount({
        onTasksChange,
        defaultTasks: ganttFixture.defaultTasks.slice(0, 2),
      });
      cell("build", "task").focus();
      await userEvent.keyboard("{Enter}");
      await expect.poll(dialog).not.toBeNull();
      const [start, end] = dialog()!.querySelectorAll<HTMLInputElement>(
        ".culmen-date-picker__input",
      );
      await userEvent.fill(start!, "3/13/2027");
      await userEvent.keyboard("{Tab}");
      await expect.poll(() => start!.value).toBe("03/15/2027");
      await userEvent.fill(end!, "3/28/2027");
      await userEvent.keyboard("{Tab}");
      await expect.poll(() => end!.value).toBe("03/26/2027");
      await userEvent.fill(start!, "3/10/2027");
      await userEvent.keyboard("{Tab}");
      await userEvent.click([...dialog()!.querySelectorAll("button")].at(-1)!);
      expect(onTasksChange.mock.calls[0]![0][1]).toMatchObject({
        start: "2027-03-10",
        end: "2027-03-26",
      });
    });

    test("a new move takes the place of an open question", async () => {
      const onTasksChange = watch();
      const { cell, status } = mount({ onTasksChange });
      cell("build", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight>2/} ");
      await expect.poll(() => status()?.textContent).toContain("Moving Build to Mar 10 – 23");
      cell("test", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight>2/}");
      expect(status()!.textContent).toBe("Also moves Launch.");
      await userEvent.keyboard(" ");
      expect(status()!.textContent).toContain("Moving Test to Mar 24 – 30");
      expect(onTasksChange).not.toHaveBeenCalled();
    });

    test("a held key that drops a task does not answer the question too", async () => {
      const onTasksChange = watch();
      const { cell, status, answer } = mount({ onTasksChange });
      cell("build", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight}{Enter>10/}");
      await expect.poll(() => document.activeElement).toBe(answer(0));
      expect(status()).not.toBeNull();
      expect(onTasksChange).not.toHaveBeenCalled();
    });

    test("the question lists every task, and a closed phase shows that it moves", async () => {
      const chain = ["b", "c", "d", "e", "f"].map((id, index, all) => ({
        id,
        label: id.toUpperCase(),
        parent: "phase",
        start: `2027-03-0${index + 2}`,
        end: `2027-03-0${index + 2}`,
        waitsFor: [all[index - 1] ?? "a"],
      }));
      const { cell, status } = mount({
        defaultTasks: [
          { id: "a", label: "A", start: "2027-03-01", end: "2027-03-01" },
          { id: "phase", label: "Phase" },
          ...chain,
        ],
      });
      cell("phase", "task").focus();
      await userEvent.keyboard("{ArrowLeft}");
      cell("a", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight}");
      expect(cell("phase", "timeline").querySelector(".culmen-gantt__ghost")).not.toBeNull();
      expect(cell("phase", "timeline").textContent).toContain("Was Mar 2 – 6");
      await userEvent.keyboard(" ");
      await userEvent.click(status()!.querySelector("summary")!);
      await expect.poll(() => status()!.querySelectorAll("li").length).toBe(6);
    });

    test("a task keeps a new length when it moves on over a weekend", async () => {
      const onTasksChange = watch();
      const { cell } = mount({
        onTasksChange,
        defaultTasks: [{ id: "one", label: "One", start: "2027-03-02", end: "2027-03-03" }],
      });
      cell("one", "timeline").focus();
      await userEvent.keyboard(" {Shift>}{ArrowRight}{/Shift}{ArrowRight>3/} ");
      expect(onTasksChange.mock.calls[0]![0][0]).toMatchObject({
        start: "2027-03-05",
        end: "2027-03-09",
      });
    });

    test("a refused move leaves every task where it was", async () => {
      const onTasksChange = watch().mockImplementation((_tasks, details) => details.cancel());
      const { cell, dates, answer } = mount({ onTasksChange });
      const before = dates();
      cell("build", "timeline").focus();
      await userEvent.keyboard(" {ArrowRight} ");
      await userEvent.click(answer(0));
      expect(onTasksChange).toHaveBeenCalledOnce();
      expect(dates()).toEqual(before);
    });

    test("a plan that is only read does not pick up tasks", async () => {
      const { root, cell } = mount({ editable: false });
      cell("build", "timeline").focus();
      await userEvent.keyboard(" ");
      expect(root.querySelector("[data-moving], [data-span-edge]")).toBeNull();
    });

    test("only the rows in view are drawn, and the keyboard still reaches the last", async () => {
      const { root } = mount({
        defaultTasks: Array.from({ length: 1000 }, (_, index) => ({
          id: `t${index}`,
          label: `Task ${index}`,
          start: "2027-03-01",
          end: "2027-03-02",
        })),
      });
      expect(root.querySelectorAll("[data-task]").length).toBeLessThan(60);
      expect(root.querySelector('[role="treegrid"]')!.getAttribute("aria-rowcount")).toBe("1001");
      root.querySelector<HTMLElement>('[tabindex="0"][data-column]')!.focus();
      await userEvent.keyboard("{Control>}{End}{/Control}");
      await expect.poll(focused).toEqual(["t999", "timeline"]);
      await userEvent.keyboard("{ArrowUp}");
      await expect.poll(focused).toEqual(["t998", "timeline"]);
      const viewport = root.querySelector<HTMLElement>(".culmen-gantt__viewport")!;
      for (const top of [20_000, 19_600, 19_200, 30_000, 38_000]) {
        viewport.scrollTop = top;
        await expect
          .poll(() => root.querySelector(`[data-task="t${Math.floor(top / 40) + 5}"]`))
          .not.toBeNull();
        expect(viewport.scrollTop).toBe(top);
        expect(focused()).toEqual(["t998", "timeline"]);
      }
    });

    test("a narrow chart hides columns, and the arrow keys skip them", async () => {
      const { cell } = mount({}, "22rem");
      cell("build", "task").focus();
      await userEvent.keyboard("{ArrowRight}");
      await expect.poll(focused).toEqual(["build", "timeline"]);
      expect(cell("build", "timeline").querySelector(".culmen-gantt__brief")!.textContent).toBe(
        "Mar 8 – 19, Waits for Design, ",
      );
      await userEvent.keyboard("{Enter}");
      await expect.poll(dialog).not.toBeNull();
      const design = [...dialog()!.querySelectorAll("button")].find(
        (button) => button.textContent === "Design",
      )!;
      await userEvent.click(design);
      await expect.poll(focused).toEqual(["design", "task"]);
    });
  });
}
