import "@culmen/css/gantt.css";
import { describeGantt, ganttFixture } from "@culmen/conformance/gantt";
import type { GanttTask } from "@culmen/core/engines/time";
import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Gantt, type GanttProps } from "./gantt.tsx";

describeGantt((props, container) => {
  const dispose = render(() => <Gantt {...ganttFixture} {...props} />, container);
  flush();
  return dispose;
});

const { defaultTasks } = ganttFixture;

const note = () => document.querySelector<HTMLInputElement>('[aria-label="Note"]');

const mount = (initial: readonly GanttTask[]) => {
  const host = document.createElement("div");
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  document.body.append(host);
  const [tasks, setTasks] = createSignal(initial);
  const dispose = render(
    () => (
      <Gantt {...ganttFixture} tasks={tasks()}>
        {() => <input aria-label="Note" />}
      </Gantt>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const cell = (task: string, column: string) =>
    host.querySelector<HTMLElement>(`[data-task="${task}"] > [data-column="${column}"]`);
  return { host, setTasks, cell };
};

test("text typed in an open task stays while its dates change", async () => {
  const { cell, setTasks } = mount(defaultTasks);
  await userEvent.click(cell("build", "task")!.querySelector("span")!);
  await expect.poll(note).not.toBeNull();
  await userEvent.fill(note()!, "Ask Ana");
  setTasks(defaultTasks.map((task) => (task.id === "build" ? { ...task, progress: 50 } : task)));
  flush();
  expect(note()!.value).toBe("Ask Ana");
});

test("the last task can go while it is picked up or open", async () => {
  const { host, cell, setTasks } = mount([defaultTasks[0]!]);
  cell("design", "timeline")!.focus();
  await userEvent.keyboard(" {ArrowRight}");
  setTasks([]);
  flush();
  expect(host.querySelector("[data-task]")).toBeNull();
  setTasks([defaultTasks[0]!]);
  flush();
  cell("design", "task")!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.querySelector('[role="dialog"]')).not.toBeNull();
  setTasks([]);
  flush();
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
  flush();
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
  flush();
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
  flush();
  setTasks(many.filter(({ id }) => id !== "t120"));
  flush();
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
  flush();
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

const show = (props: Partial<GanttProps<GanttTask>>) => {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.cssText = "inline-size: 60rem; block-size: 40rem";
  const dispose = render(() => <Gantt {...ganttFixture} {...props} />, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
};

const dialog = () => document.querySelector('[role="dialog"]');

test("the app can show a task in its own way, or close what it added", async () => {
  const pressed = vi.fn();
  const host = show({
    onTaskPress: (task, details) => {
      pressed(task.id, details.source);
      if (task.id === "design") details.cancel();
    },
    children: (task, { close }) => <button onClick={close}>Leave {task.label}</button>,
  });
  const cell = (task: string) =>
    host.querySelector<HTMLElement>(`[data-task="${task}"] > [data-column="task"]`)!;
  await userEvent.click(cell("build").querySelector("span")!);
  await expect
    .poll(() => [...(dialog()?.querySelectorAll("button") ?? [])].map((part) => part.textContent))
    .toContain("Leave Build");
  await userEvent.click(
    [...dialog()!.querySelectorAll("button")].find((part) => part.textContent === "Leave Build")!,
  );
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
