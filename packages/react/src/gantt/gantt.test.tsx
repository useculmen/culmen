import "@culmen/css/gantt.css";
import { describeGantt, ganttFixture } from "@culmen/conformance/gantt";
import type { GanttTask } from "@culmen/core/engines/time";
import { Activity, StrictMode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount as render, mountWith } from "../story-support/mount.tsx";
import { GanttBar } from "./gantt-bar.tsx";
import { GanttGrid } from "./gantt-grid.tsx";
import { FreeDays, LinkPath } from "./gantt-marks.tsx";
import { GanttRow } from "./gantt-row.tsx";
import { TickMarks } from "./gantt-ticks.tsx";
import { Gantt } from "./gantt.tsx";
import type { GanttProps } from "./types.ts";

vi.mock(import("./gantt-bar.tsx"), { spy: true });
vi.mock(import("./gantt-grid.tsx"), { spy: true });
vi.mock(import("./gantt-marks.tsx"), { spy: true });
vi.mock(import("./gantt-row.tsx"), { spy: true });
vi.mock(import("./gantt-ticks.tsx"), { spy: true });

describeGantt(({ class: className, ...props }, container) =>
  render(<Gantt {...ganttFixture} {...props} className={className} />, container),
);

const { defaultTasks } = ganttFixture;

const note = () => document.querySelector<HTMLInputElement>('[aria-label="Note"]');

const dialog = () => document.querySelector('[role="dialog"]');

const mount = (initial: readonly GanttTask[]) => {
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const { dispose, set } = mountWith(
    initial,
    (tasks) => (
      <Gantt {...ganttFixture} tasks={tasks}>
        {() => <input aria-label="Note" />}
      </Gantt>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const cell = (task: string, column: string) =>
    host.querySelector<HTMLElement>(`[data-task="${task}"] > [data-column="${column}"]`);
  return { host, setTasks: set, cell };
};

test("text typed in an open task stays while its dates change", async () => {
  const { cell, setTasks } = mount(defaultTasks);
  await userEvent.click(cell("build", "task")!.querySelector("span")!);
  await expect.poll(note).not.toBeNull();
  await userEvent.fill(note()!, "Ask Ana");
  setTasks(defaultTasks.map((task) => (task.id === "build" ? { ...task, progress: 50 } : task)));
  expect(note()!.value).toBe("Ask Ana");
});

test("the last task can go while it is picked up or open", async () => {
  const { host, cell, setTasks } = mount([defaultTasks[0]!]);
  cell("design", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight}");
  setTasks([]);
  expect(host.querySelector("[data-task]")).toBeNull();
  setTasks([defaultTasks[0]!]);
  cell("design", "task")!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector('[role="dialog"]')).not.toBeNull();
  setTasks([]);
  await expect.poll(() => document.querySelector('[role="dialog"]')).toBeNull();
});

test("a change to one task leaves the other rows alone", async () => {
  const { cell, setTasks } = mount(defaultTasks);
  const watcher = vi.fn<MutationCallback>();
  const observer = new MutationObserver(watcher);
  observer.observe(cell("design", "task")!.parentElement!, {
    attributes: true,
    childList: true,
    subtree: true,
  });
  onTestFinished(() => observer.disconnect());
  setTasks(defaultTasks.map((task) => (task.id === "build" ? { ...task, progress: 50 } : task)));
  await Promise.resolve();
  expect(cell("build", "timeline")!.textContent).toContain("50% done");
  expect(watcher).not.toHaveBeenCalled();
});

test("a question goes away when new dates leave nothing to ask", async () => {
  const { host, cell, setTasks } = mount(defaultTasks);
  cell("build", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await expect.poll(() => host.querySelector(".culmen-gantt__status button")).not.toBeNull();
  setTasks(
    defaultTasks.map((task) =>
      task.id === "test" ? { ...task, start: "2027-05-03", end: "2027-05-07" } : task,
    ),
  );
  await expect.poll(() => host.querySelector(".culmen-gantt__status")).toBeNull();
  expect(cell("build", "dates")!.textContent).toBe("Mar 8 – 19");
  await expect.poll(() => document.activeElement).toBe(cell("build", "timeline"));
});

test("a confirmed move stays in place while the app saves it", async () => {
  const { host, cell } = mount(defaultTasks);
  cell("build", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await expect.poll(() => host.querySelector(".culmen-gantt__status button")).not.toBeNull();
  await userEvent.keyboard("{Enter}");
  expect(host.querySelector(".culmen-gantt__status")).toBeNull();
  expect(cell("build", "dates")!.textContent).toBe("Mar 9 – 22");
});

test("focus goes to the next row when its task is removed", async () => {
  const many = Array.from({ length: 300 }, (_, index) => ({
    id: `t${index}`,
    label: `Task ${index}`,
    start: "2027-03-01",
  }));
  const { host, cell, setTasks } = mount(many);
  const viewport = host.querySelector<HTMLElement>(".culmen-gantt__viewport")!;
  viewport.scrollTop = 4600;
  await expect.poll(() => cell("t120", "task")).not.toBeNull();
  cell("t120", "task")!.focus({ preventScroll: true });
  setTasks(many.filter(({ id }) => id !== "t120"));
  await expect.poll(() => document.activeElement).toBe(cell("t121", "task"));
  expect(viewport.scrollTop).toBe(4600);
});

test("a question that goes away leaves focus where the person types", async () => {
  const { host, cell, setTasks } = mount(defaultTasks);
  const field = document.body.appendChild(document.createElement("input"));
  onTestFinished(() => field.remove());
  cell("build", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await expect.poll(() => host.querySelector(".culmen-gantt__status button")).not.toBeNull();
  await userEvent.type(field, "hel");
  setTasks(defaultTasks.filter(({ id }) => id !== "test"));
  await expect.poll(() => host.querySelector(".culmen-gantt__status")).toBeNull();
  await userEvent.keyboard("lo");
  expect(field.value).toBe("hello");
});

test("a task moved to the left by keyboard stays in view as the timeline grows", async () => {
  const { host, cell } = mount([
    { id: "one", label: "One", start: "2027-03-01", end: "2027-03-01" },
  ]);
  const viewport = host.querySelector<HTMLElement>(".culmen-gantt__viewport")!;
  cell("one", "timeline")!.focus();
  await userEvent.keyboard(" ");
  for (let step = 0; step < 15; step += 1) {
    await userEvent.keyboard("{ArrowLeft}");
    const bar = cell("one", "timeline")!.querySelector(".culmen-gantt__bar")!;
    const edge = cell("one", "task")!.getBoundingClientRect().right;
    expect(bar.getBoundingClientRect().right).toBeGreaterThan(edge);
    expect(bar.getBoundingClientRect().left).toBeLessThan(viewport.getBoundingClientRect().right);
  }
});

test("a move that the app does not store goes back", async () => {
  const { cell } = mount(defaultTasks);
  cell("launch", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight} ");
  expect(cell("launch", "dates")!.textContent).toBe("Mar 30");
  await expect.poll(() => cell("launch", "dates")!.textContent, { timeout: 4000 }).toBe("Mar 29");
});

test("a move that is hidden before it is dropped goes back", async () => {
  const quiet = new AbortController();
  onTestFinished(() => quiet.abort());
  addEventListener("focusout", (event) => event.stopPropagation(), {
    capture: true,
    signal: quiet.signal,
  });
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith(
    false,
    (isHidden) => (
      <Activity mode={isHidden ? "hidden" : "visible"}>
        <Gantt {...ganttFixture} />
      </Activity>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const cell = (column: string) =>
    host.querySelector<HTMLElement>(`[data-task="launch"] > [data-column="${column}"]`)!;
  cell("timeline").focus();
  await userEvent.keyboard(" {ArrowRight}");
  expect(cell("dates").textContent).toBe("Mar 30");
  set(true);
  await new Promise((resolve) => setTimeout(resolve, 100));
  set(false);
  await expect.poll(() => cell("dates").textContent, { timeout: 500 }).toBe("Mar 29");
});

test("a confirmed move that the app takes back shows the old dates at once", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const { dispose, set } = mountWith<readonly GanttTask[]>(
    defaultTasks,
    (tasks) => <Gantt {...ganttFixture} tasks={tasks} onTasksChange={(next) => set(next)} />,
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  const dates = () =>
    host.querySelector('[data-task="build"] > [data-column="dates"]')!.textContent;
  const before = dates();
  host.querySelector<HTMLElement>('[data-task="build"] > [data-column="timeline"]')!.focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await userEvent.click(host.querySelector(".culmen-gantt__status button")!);
  expect(dates()).not.toBe(before);
  await new Promise((resolve) => setTimeout(resolve, 100));
  set(defaultTasks);
  await expect.poll(dates, { timeout: 500 }).toBe(before);
});

test("a task that comes back after it was removed does not open again", async () => {
  const { cell, setTasks } = mount(defaultTasks);
  cell("launch", "task")!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(dialog).not.toBeNull();
  setTasks(defaultTasks.slice(0, 3));
  await expect.poll(dialog).toBeNull();
  setTasks(defaultTasks);
  await new Promise(requestAnimationFrame);
  expect(dialog()).toBeNull();
});

const settle = async () => {
  for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
  vi.clearAllMocks();
};

const drawn = () => ({
  rows: vi.mocked(GanttRow).mock.calls.map(([{ id }]) => id),
  bars: vi.mocked(GanttBar).mock.calls.map(([{ task }]) => task),
  links: vi.mocked(LinkPath).mock.calls.length,
  still: [GanttGrid, TickMarks, FreeDays].reduce(
    (count, part) => count + vi.mocked<(...args: never[]) => unknown>(part).mock.calls.length,
    0,
  ),
});

const point = (target: HTMLElement, type: string, x: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerType: "mouse",
      pointerId: 1,
      isPrimary: true,
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: target.getBoundingClientRect().y + 4,
      bubbles: true,
      cancelable: true,
    }),
  );

test("each step of a move draws only the tasks that move and their links", async () => {
  const tasks = [
    ...defaultTasks,
    { id: "print", label: "Print", start: "2027-03-01", end: "2027-03-02" },
    { id: "post", label: "Post", start: "2027-03-08", waitsFor: ["print"] },
    { id: "review", label: "Review", start: "2027-05-31" },
  ];
  const { cell } = mount(tasks);
  const bar = cell("test", "timeline")!.querySelector<HTMLElement>(".culmen-gantt__bar")!;
  const { x, width } = bar.getBoundingClientRect();
  const day = width / 5;
  await settle();
  point(bar, "pointerdown", x + 5);
  point(bar, "pointermove", x + 5 + 2 * day);
  await expect.poll(() => cell("test", "dates")!.textContent).toBe("Mar 24 – 30");
  const first = drawn();
  expect(new Set(first.rows)).toEqual(new Set(["test", "launch"]));
  expect(new Set(first.bars)).toEqual(new Set(["test", "launch"]));
  expect(first.still).toBe(0);
  await settle();
  point(bar, "pointermove", x + 5 + 3 * day);
  await expect.poll(() => cell("test", "dates")!.textContent).toBe("Mar 25 – 31");
  expect(drawn()).toEqual({
    rows: ["test", "launch"],
    bars: ["test", "launch"],
    links: 2,
    still: 0,
  });
  await settle();
  point(bar, "pointermove", x + 6 + 3 * day);
  await new Promise(requestAnimationFrame);
  expect(drawn()).toEqual({ rows: [], bars: [], links: 0, still: 0 });
  bar.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  await expect.poll(() => cell("test", "dates")!.textContent).toBe("Mar 22 – 26");

  cell("test", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight}");
  await settle();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(() => cell("test", "dates")!.textContent).toBe("Mar 24 – 30");
  expect(drawn()).toEqual({
    rows: ["test", "launch"],
    bars: ["test", "launch"],
    links: 2,
    still: 0,
  });
});

test("focus draws two rows, and new objects with the same tasks draw none", async () => {
  const { cell, setTasks } = mount(defaultTasks);
  cell("design", "task")!.focus();
  await settle();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(() => document.activeElement).toBe(cell("build", "task"));
  expect(drawn()).toEqual({ rows: ["design", "build"], bars: [], links: 0, still: 0 });
  vi.clearAllMocks();
  setTasks(defaultTasks.map((task) => ({ ...task })));
  expect(drawn()).toMatchObject({ rows: [], bars: [], links: 0 });
  setTasks(defaultTasks.map((task) => (task.id === "build" ? { ...task, progress: 50 } : task)));
  expect(drawn()).toMatchObject({ rows: ["build"], bars: ["build"], links: 0 });
  expect(vi.mocked(TickMarks)).not.toHaveBeenCalled();
});

test("a scroll draws nothing until other rows come into view", async () => {
  const many = Array.from({ length: 300 }, (_, index) => ({
    id: `t${index}`,
    label: `Task ${index}`,
    start: "2027-03-01",
  }));
  const { host, cell } = mount(many);
  const viewport = host.querySelector<HTMLElement>(".culmen-gantt__viewport")!;
  await settle();
  viewport.scrollTop = 200;
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
  expect(drawn()).toEqual({ rows: [], bars: [], links: 0, still: 0 });
  viewport.scrollTop = 1000;
  await expect.poll(() => cell("t45", "task")).not.toBeNull();
  const { rows, still } = drawn();
  expect(rows).not.toContain("t20");
  expect(still).toBe(0);
});

test("a task moves and opens in strict mode", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => host.remove());
  onTestFinished(
    render(
      <StrictMode>
        <Gantt {...ganttFixture} />
      </StrictMode>,
      host,
    ),
  );
  const cell = (column: string) =>
    host.querySelector<HTMLElement>(`[data-task="launch"] > [data-column="${column}"]`)!;
  cell("timeline").focus();
  await userEvent.keyboard(" {ArrowRight} ");
  await expect.poll(() => cell("dates").textContent).toBe("Mar 30");
  await userEvent.keyboard("{Enter}");
  await expect.poll(dialog).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await expect.poll(dialog).toBeNull();
  await expect.poll(() => document.activeElement).toBe(cell("timeline"));
});

const show = (props: Partial<GanttProps<GanttTask>>) => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  const dispose = render(<Gantt {...ganttFixture} {...props} />, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
};

test("the app can show a task in its own way, or close what it added", async () => {
  const pressed = vi.fn<(id: string, source: string) => void>();
  const host = show({
    onTaskPress: (task, details) => {
      pressed(task.id, details.source);
      if (task.id === "design") details.cancel();
    },
    children: (task, { close }) => <button onClick={close}>Leave {task.label}</button>,
  });
  const cell = (task: string) =>
    host.querySelector<HTMLElement>(`[data-task="${task}"] > [data-column="task"]`)!;
  const leave = () =>
    [...(dialog()?.querySelectorAll("button") ?? [])].find(
      ({ textContent }) => textContent === "Leave Build",
    );
  await userEvent.click(cell("build").querySelector("span")!);
  await expect.poll(leave).toBeDefined();
  await userEvent.click(leave()!);
  await expect.poll(dialog).toBeNull();
  cell("design").focus();
  await userEvent.keyboard("{Enter}");
  expect(dialog()).toBeNull();
  expect(pressed.mock.calls).toEqual([
    ["build", "mouse"],
    ["design", "keyboard"],
  ]);
});

test("a month name that does not fit is not drawn over the next", () => {
  const host = show({
    defaultTasks: [{ id: "a", label: "A", start: "2026-12-08", end: "2027-01-20" }],
    defaultScale: "week",
  });
  for (const tick of host.querySelectorAll<HTMLElement>(".culmen-gantt__tick[data-major]")) {
    const name = tick.querySelector(".culmen-gantt__period")!.getBoundingClientRect();
    const box = tick.getBoundingClientRect();
    expect(name.right <= box.right + 1 || name.top >= box.bottom - 1).toBe(true);
  }
});
