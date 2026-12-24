import { describe, expect, test } from "vitest";
import { checkAction, checkData, type DataValues } from "../../contract.ts";
import {
  ganttActions,
  ganttData,
  planTasks,
  type GanttTask,
  type TaskMoveRequest,
} from "./index.ts";

const task = (
  id: string,
  start?: string,
  end?: string,
  more: Omit<Partial<GanttTask>, "id"> = {},
): GanttTask => ({
  id,
  label: id,
  ...(start !== undefined && { start: `2027-01-${start}` }),
  ...(end !== undefined && { end: `2027-01-${end}` }),
  ...more,
});

const launch = [
  task("design", "04", "09"),
  task("model", "08", "14", { progress: 60 }),
  task("grid", "15", "21", { waitsFor: ["model"] }),
  task("filters", "13", "18"),
  task("reader", "20", "22", { waitsFor: ["filters"] }),
  task("release", "22", undefined, { waitsFor: ["grid"] }),
];

const bigGroup = (name: string, more = {}) => [
  task(name, undefined, undefined, more),
  ...Array.from({ length: 2500 }, (_, index) =>
    task(`${name}-${index}`, name === "a" ? "04" : "11", "15", { parent: name }),
  ),
];

const weekdays = { workdays: [1, 2, 3, 4, 5] } as const;

const moves = (
  tasks: readonly GanttTask[],
  { task: id, start, end }: TaskMoveRequest,
  calendar = {},
) => {
  const result = planTasks(tasks, calendar).move({
    task: id,
    ...(start !== undefined && { start: `2027-01-${start}` }),
    ...(end !== undefined && { end: `2027-01-${end}` }),
  });
  return result?.status === "moved"
    ? result.move.changes.map(({ task: moved, to }) =>
        [moved, to.start.slice(5), to.end?.slice(5)].filter(Boolean).join(" "),
      )
    : result?.by;
};

const slack = (tasks: readonly GanttTask[], calendar = {}) =>
  Object.fromEntries(planTasks(tasks, calendar).rows.map((row) => [row.task.id, row.slack]));

describe("the tasks of a Gantt chart", () => {
  test("the data and the action in the spec are what the engine takes", () => {
    const tasks: DataValues<typeof ganttData>["tasks"] = [{ id: "a", label: "A", waitsFor: ["b"] }];
    const typed: readonly GanttTask[] = tasks;
    expect(checkData(ganttData, { tasks: typed })).toEqual([]);
    expect(checkAction(ganttActions, "move", { task: "a", start: "2027-01-04" })).toEqual([]);
  });

  test("a task with others under it spans them, and one without dates has no place", () => {
    const { rows, span } = planTasks([
      task("build", "01", "02"),
      task("release", "22"),
      task("model", "08", "14", { parent: "build" }),
      task("later", undefined, undefined, { parent: "build" }),
      task("backwards", "09", "08"),
      task("lost", "30", "31", { parent: "nobody" }),
    ]);
    expect(
      rows.map((row) => [row.task.id, row.depth, row.span && row.span.end - row.span.start]),
    ).toEqual([
      ["build", 0, 7],
      ["model", 1, 7],
      ["later", 1, undefined],
      ["release", 0, 1],
      ["backwards", 0, undefined],
      ["lost", 0, 2],
    ]);
    expect(span && span.end - span.start).toBe(24);
  });

  test("slack is how far a task can slip before the plan ends later", () => {
    expect(slack(launch)).toEqual({
      design: 13,
      model: 1,
      grid: 1,
      filters: 1,
      reader: 0,
      release: 0,
    });
    const friday = [task("a", "04", "08"), task("b", "11", "12", { waitsFor: ["a"] })];
    expect(slack(friday)).toEqual({ a: 2, b: 0 });
    expect(slack(friday, weekdays)).toEqual({ a: 0, b: 0 });
  });

  test("a task that starts before one it waits for ends is named, also through a group", () => {
    const plan = planTasks([
      task("build"),
      task("model", "08", "14", { parent: "build" }),
      task("grid", "12", "20", { waitsFor: ["build"] }),
      task("release", "20", undefined, { waitsFor: ["grid"] }),
    ]);
    expect(plan.row("grid")).toMatchObject({ startsBeforeEndOf: ["build"] });
    expect(plan.row("model")).toMatchObject({ critical: true, slack: 0 });
    expect(plan.row("release")).toMatchObject({ startsBeforeEndOf: [], milestone: true });
  });

  test("a milestone after other work ends its day, and one before all work opens it", () => {
    const gate = [
      task("kickoff", "04"),
      task("a", "04", "08", { waitsFor: ["kickoff"] }),
      task("gate", "08", undefined, { waitsFor: ["a"] }),
      task("b", "09", "12", { waitsFor: ["gate"] }),
    ];
    expect(slack(gate)).toEqual({ kickoff: 0, a: 0, gate: 0, b: 0 });
    expect(planTasks(gate).rows.flatMap((row) => row.startsBeforeEndOf)).toEqual([]);
    expect(moves(gate, { task: "a", end: "10" })).toEqual([
      "a 01-04 01-10",
      "gate 01-10",
      "b 01-11 01-14",
    ]);
    expect(moves(gate, { task: "b", start: "08" })).toEqual(["gate"]);
    const pair = [task("first", "10"), task("second", "12", undefined, { waitsFor: ["first"] })];
    expect(moves(pair, { task: "second", start: "09" })).toEqual(["first"]);
    expect(moves(pair, { task: "second", start: "10" })).toEqual(["second 01-10"]);
  });

  test("links and parents that go around in a circle are reported and do not hang", () => {
    const plan = planTasks([
      task("a", "04", "05", { waitsFor: ["c"] }),
      task("b", "06", "07", { waitsFor: ["a", "b"] }),
      task("c", "08", "09", { waitsFor: ["b"] }),
      task("d", "10", "11", { parent: "e" }),
      task("e", "12", "13", { parent: "d" }),
    ]);
    expect(plan.looped).toHaveLength(2);
    expect(plan.rows).toHaveLength(5);
    expect(plan.move({ task: "a", start: "2027-01-20" })?.status).toBe("moved");
  });
});

describe("moving a task", () => {
  test("pushes only the tasks that have to wait, and says which", () => {
    expect(moves(launch, { task: "model", start: "11" })).toEqual([
      "model 01-11 01-17",
      "grid 01-18 01-24",
      "release 01-24",
    ]);
    expect(moves(launch, { task: "filters", start: "14" })).toEqual(["filters 01-14 01-19"]);
    expect(moves(launch, { task: "filters", end: "20" })).toEqual([
      "filters 01-13 01-20",
      "reader 01-21 01-23",
    ]);
  });

  test("leaves tasks that follow alone when it moves earlier", () => {
    expect(moves(launch, { task: "model", start: "04" })).toEqual(["model 01-04 01-10"]);
  });

  test("is refused before a task it waits for ends, unless it already was and gets closer", () => {
    expect(moves(launch, { task: "grid", start: "14" })).toEqual(["model"]);
    const early = [task("a", "04", "10"), task("b", "06", "07", { waitsFor: ["a"] })];
    expect(moves(early, { task: "b", start: "08" })).toEqual(["b 01-08 01-09"]);
    expect(moves(early, { task: "b", start: "05" })).toEqual(["a"]);
  });

  test("does not repair a link that was broken before and is not made worse", () => {
    const early = [task("a", "04", "10"), task("b", "06", "07", { waitsFor: ["a"] })];
    expect(moves(early, { task: "a", end: "09" })).toEqual(["a 01-04 01-09"]);
  });

  test("moves everything under a group, and what waits for it", () => {
    const tasks = [
      task("build"),
      task("model", "04", "05", { parent: "build" }),
      task("grid", "07", "08", { parent: "build", waitsFor: ["model"] }),
      task("release", "09", undefined, { waitsFor: ["build"] }),
    ];
    expect(moves(tasks, { task: "build", start: "06" })).toEqual([
      "model 01-06 01-07",
      "grid 01-09 01-10",
      "release 01-10",
    ]);
    expect(moves(tasks, { task: "build", start: "06", end: "09" })).toBeUndefined();
  });

  test("a blocked move names the group the task waits for", () => {
    const tasks = [
      task("build"),
      task("model", "04", "08", { parent: "build" }),
      task("grid", "09", "10", { waitsFor: ["build"] }),
    ];
    expect(moves(tasks, { task: "grid", start: "07" })).toEqual(["build"]);
  });

  test("a new last day turns a milestone into a task", () => {
    expect(moves(launch, { task: "release", end: "25" })).toEqual(["release 01-22 01-25"]);
    expect(moves(launch, { task: "release", start: "25", end: "25" })).toEqual(["release 01-25"]);
  });

  test("keeps the working days a task takes, over weekends and holidays", () => {
    const tasks = [task("a", "04", "08"), task("b", "11", "13", { waitsFor: ["a"] })];
    const calendar = { ...weekdays, holidays: ["2027-01-15"] };
    expect(moves(tasks, { task: "a", start: "06" }, calendar)).toEqual([
      "a 01-06 01-12",
      "b 01-13 01-18",
    ]);
    expect(moves(tasks, { task: "a", start: "09" }, calendar)?.[0]).toBe("a 01-11 01-18");
    expect(moves(tasks, { task: "a", end: "10" }, calendar)).toBeUndefined();
    const weekend = [task("c", "04", "10")];
    expect(moves(weekend, { task: "c", start: "04" }, calendar)).toBeUndefined();
    expect(() => planTasks(tasks, { workdays: [] })).toThrow(RangeError);
  });

  test("gives the app new tasks, and keeps the ones that did not move", () => {
    const result = planTasks(launch).move({ task: "release", start: "2027-01-29" });
    expect(result).toMatchObject({ status: "moved" });
    if (result?.status !== "moved") return;
    expect(result.tasks[0]).toBe(launch[0]);
    expect(result.tasks.at(-1)).toEqual({ ...launch.at(-1), start: "2027-01-29" });
  });

  test("changes nothing for an unknown task, a wrong date or the same place", () => {
    const plan = planTasks(launch);
    for (const request of [
      { task: "nobody", start: "2027-01-04" },
      { task: "model", start: "soon" },
      { task: "model", start: "2027-01-08" },
      { task: "model", end: "2027-01-07" },
      { task: "model" },
    ])
      expect(plan.move(request)).toBeUndefined();
  });

  test("a chain of thousands of tasks moves at once", () => {
    const chain = Array.from({ length: 5000 }, (_, index) =>
      task(String(index), "04", "04", index > 0 ? { waitsFor: [String(index - 1)] } : {}),
    );
    const result = planTasks(chain).move({ task: "0", end: "2027-01-05" });
    expect(result).toMatchObject({ status: "moved" });
    if (result?.status === "moved") expect(result.move.changes).toHaveLength(5000);
  });

  test("large linked groups, deep nesting and far dates stay fast", () => {
    const nested = Array.from({ length: 5000 }, (_, index) =>
      task(`n${index}`, "04", "05", index > 0 ? { parent: `n${index - 1}` } : {}),
    );
    const forever = { id: "forever", label: "Forever", start: "2027-01-04", end: "9999-12-31" };
    const started = performance.now();
    const plan = planTasks(
      [...bigGroup("a"), ...bigGroup("b", { waitsFor: ["a"] }), ...nested, forever],
      {
        ...weekdays,
        holidays: ["2027-01-06"],
      },
    );
    expect(plan.row("b")!.startsBeforeEndOf).toEqual(["a"]);
    expect(plan.row("n4999")!.depth).toBe(4999);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe("making a task wait for another", () => {
  test("moves it only when it starts too early, and what waits for it", () => {
    const tasks = [
      task("a", "04", "06"),
      task("b", "05", "07"),
      task("c", "08", "09", { waitsFor: ["b"] }),
      task("late", "20", "21"),
    ];
    const plan = planTasks(tasks);
    const early = plan.wait("b", "a");
    expect(early?.status === "moved" && early.tasks.slice(1, 3)).toEqual([
      task("b", "07", "09", { waitsFor: ["a"] }),
      task("c", "10", "11", { waitsFor: ["b"] }),
    ]);
    const free = plan.wait("late", "a");
    expect(free).toMatchObject({ status: "moved", move: { task: "late", changes: [] } });
    expect(plan.wait("c", "b")).toBeUndefined();
  });

  test("refuses a circle, also through a group", () => {
    const tasks = [
      task("phase"),
      task("a", "04", "06", { parent: "phase" }),
      task("b", "08", "09", { waitsFor: ["phase"] }),
    ];
    const plan = planTasks(tasks);
    for (const from of ["b", "a", "phase"])
      expect(plan.wait("a", from)).toEqual({ status: "looped" });
  });

  test("a task without dates can wait and be waited for", () => {
    const plan = planTasks([task("idea"), task("a", "04", "06")]);
    expect(plan.wait("a", "idea")).toMatchObject({ status: "moved" });
    expect(plan.wait("idea", "a")).toMatchObject({ status: "moved" });
  });
});
