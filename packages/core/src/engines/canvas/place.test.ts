import { describe, expect, test } from "vitest";
import {
  addEdits,
  createFlowHistory,
  editFlow,
  expectedLayout,
  freePlace,
  linkPath,
  linkTargets,
  linkToGrow,
  type AddRequest,
  type Flow,
  type FlowNode,
  type FlowRules,
} from "./index.ts";

const step = {
  id: "step",
  label: "Step",
  inputs: [{ id: "in", label: "In" }],
  outputs: [{ id: "out", label: "Out", most: 1 }],
};

const rules: FlowRules = { kinds: [step, { id: "note", label: "Note" }] };

const node = (id: string, x: number, y = 0): FlowNode => ({ id, kind: "step", label: id, x, y });

const flow: Flow = {
  nodes: [node("a", 0), node("b", 320), node("c", 640)],
  links: [
    { id: "ab", from: "a", output: "out", to: "b", input: "in" },
    { id: "bc", from: "b", output: "out", to: "c", input: "in" },
  ],
};

const context = {
  layoutOf: (entry: FlowNode) =>
    expectedLayout(
      entry.id,
      rules.kinds.find(({ id }) => id === entry.kind),
    ),
  middle: () => ({ x: 112, y: 24 }),
  create: (entry: FlowNode) => entry,
};

const add = (request: AddRequest, to = flow) => {
  const planned = addEdits(to, rules, request, context);
  if ("problem" in planned) throw new Error(planned.problem);
  const result = editFlow(to, rules, planned.edits);
  if ("problem" in result) throw new Error(result.problem);
  return { id: planned.id, ...result };
};

const placeIn = (found: Flow, id: string) => {
  const { x, y } = found.nodes.find((entry) => entry.id === id)!;
  return [x, y];
};

describe("adding a node", () => {
  test("goes beside the node it follows and is linked from it", () => {
    const { id, flow: next } = add({ kind: "step", after: "c" });
    expect(placeIn(next, id)).toEqual([960, 0]);
    expect(next.links.at(-1)).toMatchObject({ from: "c", to: "step" });
    expect(next.nodes.at(-1)!.label).toBe("Step");
  });

  test("goes to a free place when its own is taken", () => {
    const { id, flow: next } = add({ kind: "note", label: "Read me" });
    expect(placeIn(next, id)).toEqual([0, 80]);
    expect(next.links).toHaveLength(2);
  });

  test("goes between two nodes when it is put on their link, and makes room", () => {
    const { id, flow: next } = add({ kind: "step", on: "ab" });
    expect(["a", id, "b", "c"].map((name) => placeIn(next, name))).toEqual([
      [0, 0],
      [320, 0],
      [640, 0],
      [960, 0],
    ]);
    expect(next.links.map(({ from, to }) => [from, to])).toEqual([
      ["b", "c"],
      ["a", "step"],
      ["step", "b"],
    ]);
  });

  test("keeps the place it is given", () => {
    expect(placeIn(add({ kind: "step", x: 5, y: 7 }).flow, "step")).toEqual([5, 7]);
  });

  test("links the node under the id the app gives it", () => {
    const planned = addEdits(
      flow,
      rules,
      { kind: "step", after: "c" },
      {
        ...context,
        create: (entry) => ({ ...entry, id: "own" }),
      },
    );
    expect(planned).toMatchObject({ id: "own" });
    const result = editFlow(flow, rules, "edits" in planned ? planned.edits : []);
    expect("flow" in result && result.flow.links.at(-1)).toMatchObject({ from: "c", to: "own" });
  });

  test("after a full output goes on its link", () => {
    expect(add({ kind: "step", after: "a" }).flow.links.map(({ from, to }) => from + to)).toEqual(
      add({ kind: "step", on: "ab" }).flow.links.map(({ from, to }) => from + to),
    );
  });

  test("says what is missing", () => {
    const requests: AddRequest[] = [
      { kind: "fax" },
      { kind: "step", after: "z" },
      { kind: "step", on: "z" },
    ];
    expect(requests.map((request) => addEdits(flow, rules, request, context))).toEqual([
      { problem: "missing-kind" },
      { problem: "missing-node" },
      { problem: "missing-link" },
    ]);
  });
});

test("a full output grows on its link, and one with room does not", () => {
  expect(linkToGrow(flow, rules, "a")).toBe("ab");
  expect(linkToGrow(flow, rules, "c", "out")).toBeUndefined();
});

test("the targets of an output leave out what it cannot reach", () => {
  const loose = { ...flow, links: [flow.links[0]!] };
  expect(linkTargets(loose, rules, "b", "out")).toEqual([{ to: "c", input: "in" }]);
});

test("a free place is on the grid and clear of every node", () => {
  const size = { width: 100, height: 40 };
  const taken = [{ left: 0, top: 0, right: 100, bottom: 40 }];
  expect(freePlace({ x: 3, y: 3 }, size, taken)).toEqual({ x: 0, y: 80 });
  expect(freePlace({ x: 300, y: 3 }, size, taken)).toEqual({ x: 304, y: 0 });
});

test("a link that goes back leaves and arrives in the same direction", () => {
  expect(linkPath({ x: 0, y: 0 }, { x: 200, y: 50 })).toBe("M0 0C100 0 100 50 200 50");
  expect(linkPath({ x: 200, y: 0 }, { x: 0, y: 50 })).toBe("M200 0C360 0 -160 50 0 50");
});

const startHistory = () => {
  let time = 0;
  let now = flow;
  const history = createFlowHistory<FlowNode>(
    () => rules,
    () => time,
  );
  const move = (x: number, series?: string) => {
    const result = editFlow(now, rules, { type: "move", nodes: [{ id: "a", x, y: 0 }] });
    if ("problem" in result) throw new Error(result.problem);
    history.record(now, result.flow, result.change, series);
    now = result.flow;
  };
  const go = (way: "undo" | "redo", isAccepted = true) =>
    history.step(way, now, (next) => {
      if (isAccepted) now = next;
      return isAccepted;
    });
  return {
    history,
    move,
    go,
    wait: (by: number) => (time += by),
    change: (next: Flow) => (now = next),
    now: () => now,
    x: () => placeIn(now, "a")[0],
  };
};

describe("the history", () => {
  test("undo and redo go through each change", () => {
    const { move, go, x, history } = startHistory();
    move(16);
    move(32);
    expect([go("undo"), x(), go("undo"), x(), go("undo")]).toEqual([true, 16, true, 0, false]);
    expect([go("redo"), x(), go("redo"), x()]).toEqual([true, 16, true, 32]);
    go("undo");
    move(48);
    expect(history.has("redo")).toBe(false);
  });

  test("quick steps of one move are undone together", () => {
    const { move, go, x, wait } = startHistory();
    move(16, "a");
    move(32, "a");
    wait(2000);
    move(48, "a");
    expect([go("undo"), x(), go("undo"), x()]).toEqual([true, 32, true, 0]);
  });

  test("quick steps are undone apart when something else changed between them", () => {
    const { move, go, x, now, change } = startHistory();
    move(16, "a");
    change({ ...now(), nodes: [...now().nodes, node("d", 960)] });
    move(32, "a");
    expect([go("undo"), x(), now().nodes.length]).toEqual([true, 16, 4]);
  });

  test("a refused undo can be tried again", () => {
    const { move, go, x } = startHistory();
    move(16);
    expect([go("undo", false), x(), go("undo"), x()]).toEqual([false, 16, true, 0]);
  });

  test("a change with nothing left to undo is dropped", () => {
    const { move, go, now, change, history } = startHistory();
    move(16);
    change({ nodes: now().nodes.slice(1), links: [] });
    expect([go("undo"), history.has("undo")]).toEqual([false, false]);
  });
});
