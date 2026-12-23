import { expect, test } from "vitest";
import { checkData } from "./contract.ts";
import spec from "./specs/run-tree.ts";
import { runBranches, waitingIn, waitingOwn, type RunRow } from "./run-tree.ts";

const run = (id: string, rest: Partial<RunRow> = {}): RunRow => ({
  id,
  title: id,
  status: "running",
  ...rest,
});

test("tells the requests of a run apart from those below it", () => {
  const lead = run("lead", {
    waiting: 3,
    children: [run("a", { waiting: 2, children: [run("b", { waiting: 2 })] }), run("c")],
  });
  expect([waitingIn(lead), waitingOwn(lead)]).toEqual([3, 1]);
  expect(waitingOwn(lead.children![0]!)).toBe(0);
});

test("adds up the runs below when a branch gives no count, and never goes below zero", () => {
  expect(waitingIn(run("lead", { children: [run("a", { waiting: 2 })] }))).toBe(2);
  expect(waitingOwn(run("lead", { waiting: 1, children: [run("a", { waiting: 2 })] }))).toBe(0);
});

test("lists every run that has runs below it", () => {
  const runs = [run("a", { children: [run("b", { children: [run("c")] })] }), run("d")];
  expect(runBranches([...runs, run("e", { children: [] })])).toEqual(["a", "b"]);
});

const nested = (status: string) => [
  run("a", { children: [run("b", { children: [{ ...run("c"), status } as RunRow] })] }),
];

test("checks the data an agent fills in at every depth", () => {
  expect(checkData(spec.data, { items: nested("done") })).toEqual([]);
  expect(checkData(spec.data, { items: nested("lost") }).map(({ name }) => name)).toEqual([
    "items[0].children[0].children[0].status",
  ]);
});
