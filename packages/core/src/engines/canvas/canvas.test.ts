import { describe, expect, test } from "vitest";
import { checkAction, checkData, type DataValues } from "../../contract.ts";
import {
  changedPart,
  compareFlows,
  editFlow,
  flowActions,
  flowData,
  linkProblem,
  undoFlowChange,
  type Flow,
  type FlowConnection,
  type FlowEdit,
  type FlowKind,
  type FlowLink,
  type FlowNode,
  type FlowChange,
  type FlowRules,
} from "./index.ts";

interface Step extends FlowNode {
  settings?: { to: string };
}

const kinds: FlowKind[] = [
  { id: "start", label: "Start", outputs: [{ id: "out", label: "Next", type: "order" }] },
  {
    id: "check",
    label: "Check",
    inputs: [{ id: "in", label: "Order", type: "order" }],
    outputs: [
      { id: "yes", label: "Yes", most: 1 },
      { id: "no", label: "No" },
    ],
  },
  {
    id: "send",
    label: "Send",
    inputs: [
      { id: "in", label: "Before", most: 1 },
      { id: "file", label: "File", type: "file" },
    ],
    outputs: [{ id: "out", label: "Next" }],
  },
];

const rules: FlowRules = { kinds };

const node = (id: string, kind: string, x = 0): Step => ({ id, kind, label: id, x, y: 0 });

const flow: Flow<Step> = {
  nodes: [node("start", "start"), node("check", "check", 200), node("email", "send", 400)],
  links: [
    { id: "a", from: "start", to: "check" },
    { id: "b", from: "check", output: "yes", to: "email", input: "in" },
  ],
};

const edit = (change: FlowEdit<Step> | FlowEdit<Step>[], from = flow) => {
  const result = editFlow(from, rules, change);
  if ("problem" in result) throw new Error(result.problem);
  return result;
};

const problemOf = (change: FlowEdit<Step> | FlowEdit<Step>[], from = flow) => {
  const result = editFlow(from, rules, change);
  return "problem" in result ? result.problem : undefined;
};

const undo = (from: Flow<Step>, change: FlowChange<Step>) => {
  const result = undoFlowChange(from, rules, change);
  return "problem" in result ? from : result.flow;
};

const linkOf = (id: string, start: string, end: string): FlowLink => {
  const [from, output] = start.split(".") as [string, string];
  const [to, input] = end.split(".") as [string, string];
  return { id, from, output, to, input };
};

const ids = ({ nodes, links }: Flow) => [nodes.map(({ id }) => id), links.map(({ id }) => id)];

const added = edit({ type: "add", node: node("text", "send", 600) }).flow;

describe("connecting", () => {
  test("a link takes the first port of each side unless it names one", () => {
    const { links } = edit({ type: "connect", link: { from: "email", to: "text" } }, added).flow;
    expect(links.at(-1)).toEqual({
      id: "email-text",
      from: "email",
      output: "out",
      to: "text",
      input: "in",
    });
  });

  test.each<[string, FlowConnection]>([
    ["missing-node", { from: "check", to: "gone" }],
    ["missing-port", { from: "check", output: "maybe", to: "text" }],
    ["missing-port", { from: "email", to: "start" }],
    ["same-node", { from: "email", to: "email" }],
    ["other-type", { from: "start", to: "text", input: "file" }],
    ["already-linked", { from: "start", output: "out", to: "check", input: "in" }],
    ["port-full", { from: "check", output: "yes", to: "text" }],
    ["port-full", { from: "check", output: "no", to: "email" }],
    ["makes-loop", { from: "email", to: "check" }],
  ])("reports %s for %o", (problem, link) => {
    expect(linkProblem(added, rules, link)).toBe(problem);
    expect(problemOf({ type: "connect", link }, added)).toBe(problem);
  });

  test("a loop is allowed when the rules say so, but never from a node to itself", () => {
    const loops = { kinds, loops: true };
    expect(linkProblem(flow, loops, { from: "email", to: "check" })).toBeUndefined();
    expect(linkProblem(flow, loops, { from: "email", to: "email" })).toBe("same-node");
  });

  test("a loop that is already there does not stop the search for another", () => {
    const looped = { ...added, links: [...flow.links, { id: "c", from: "email", to: "check" }] };
    expect(linkProblem(looped, rules, { from: "email", to: "text" })).toBeUndefined();
  });
});

describe("editing", () => {
  test("a node and its links are added together or not at all", () => {
    const text = node("text", "send");
    const link = { from: "check", output: "no", to: "text" };
    const { flow: next, change } = edit([
      { type: "add", node: text },
      { type: "connect", link },
    ]);
    expect(ids(next)).toEqual([
      ["start", "check", "email", "text"],
      ["a", "b", "check-text"],
    ]);
    expect([change.nodes.length, change.links.length]).toEqual([1, 1]);
    const full = { ...link, output: "yes" };
    expect(
      problemOf([
        { type: "add", node: text },
        { type: "connect", link: full },
      ]),
    ).toBe("port-full");
  });

  test("a removed node takes its links with it", () => {
    expect(ids(edit({ type: "remove", nodes: ["check"] }).flow)).toEqual([["start", "email"], []]);
    expect(ids(edit({ type: "remove", links: ["a"] }).flow)[1]).toEqual(["b"]);
  });

  test("only the moved nodes are new objects", () => {
    const { flow: next, change } = edit({
      type: "move",
      nodes: [{ id: "email", x: 8, y: 16 }],
    });
    expect(next.nodes[2]).toMatchObject({ x: 8, y: 16 });
    expect(next.nodes[0]).toBe(flow.nodes[0]);
    expect(change.nodes.map(({ id, type }) => [id, type])).toEqual([["email", "changed"]]);
  });

  test.each<[string, FlowEdit<Step>]>([
    ["missing-kind", { type: "add", node: node("text", "fax") }],
    ["used-id", { type: "add", node: node("email", "send") }],
    ["used-id", { type: "connect", link: { id: "a", from: "check", to: "email" } }],
    ["missing-node", { type: "move", nodes: [{ id: "gone", x: 0, y: 0 }] }],
    ["missing-node", { type: "remove", nodes: ["email", "gone"] }],
    ["missing-link", { type: "remove", links: ["gone"] }],
    ["no-change", { type: "move", nodes: [{ id: "email", x: 400, y: 0 }] }],
    ["no-change", { type: "remove" }],
  ])("refuses with %s: %o", (problem, change) => {
    expect(problemOf(change)).toBe(problem);
  });
});

describe("reconnecting", () => {
  test("a link moves to another port and does not count against its own old place", () => {
    const { flow: next, change } = edit({
      type: "reconnect",
      link: "b",
      ends: { from: "check", output: "no", to: "email" },
    });
    expect(next.links[1]).toEqual(linkOf("b", "check.no", "email.in"));
    expect(change.links.map(({ type }) => type)).toEqual(["changed"]);
  });

  test("a link cannot move to a place that a new one could not take", () => {
    const ends = { from: "email", to: "check" };
    expect(problemOf({ type: "reconnect", link: "a", ends })).toBe("makes-loop");
    expect(problemOf({ type: "reconnect", link: "gone", ends })).toBe("missing-link");
  });
});

describe("undoing", () => {
  test.each<[string, FlowEdit<Step> | FlowEdit<Step>[]]>([
    [
      "an added node",
      [
        { type: "add", node: node("text", "send") },
        { type: "connect", link: { from: "check", output: "no", to: "text" } },
      ],
    ],
    ["a removed node", { type: "remove", nodes: ["check"] }],
    ["two removed nodes", { type: "remove", nodes: ["start", "check"] }],
    ["a move", { type: "move", nodes: [{ id: "email", x: 1, y: 2 }] }],
    ["a removed link", { type: "remove", links: ["a"] }],
    [
      "a reconnected link",
      { type: "reconnect", link: "b", ends: { from: "check", output: "no", to: "email" } },
    ],
  ])("puts back %s, and undoing that does it again", (_name, change) => {
    const { flow: next, change: done } = edit(change);
    const before = structuredClone(next);
    const undone = undoFlowChange(next, rules, done);
    if ("problem" in undone) throw new Error(undone.problem);
    expect(undone.flow).toEqual(flow);
    expect(next).toEqual(before);
    expect(undo(undone.flow, undone.change)).toEqual(next);
  });

  const [s, x, y, e] = [node("s", "send"), node("x", "send"), node("y", "send"), node("e", "send")];
  test.each<[string, Flow<Step>, Flow<Step>]>([
    [
      "a step put on a link",
      { nodes: [s, e], links: [linkOf("a", "s.out", "e.in")] },
      { nodes: [s, e, x], links: [linkOf("a", "s.out", "x.in"), linkOf("b", "x.out", "e.in")] },
    ],
    [
      "a link put in the place of another",
      { nodes: [x, y, e], links: [linkOf("a", "x.out", "e.in"), linkOf("b", "y.out", "x.in")] },
      { nodes: [x, y, e], links: [linkOf("b", "y.out", "e.in")] },
    ],
    [
      "two links that swapped ends",
      { nodes: [s, x, y], links: [linkOf("a", "s.out", "x.in"), linkOf("b", "s.out", "y.in")] },
      { nodes: [s, x, y], links: [linkOf("a", "s.out", "y.in"), linkOf("b", "s.out", "x.in")] },
    ],
    [
      "a removed step whose neighbors were joined",
      { nodes: [s, x, e], links: [linkOf("b", "x.out", "e.in"), linkOf("a", "s.out", "x.in")] },
      { nodes: [s, e], links: [linkOf("a", "s.out", "e.in")] },
    ],
    [
      "a link that was part of a loop",
      { nodes: [x, y], links: [linkOf("a", "x.out", "y.in"), linkOf("b", "y.out", "x.in")] },
      { nodes: [x, y], links: [linkOf("a", "x.out", "y.in")] },
    ],
    [
      "a link to a port that was over its limit",
      { nodes: [s, y, x], links: [linkOf("a", "s.out", "x.in"), linkOf("b", "y.out", "x.in")] },
      { nodes: [y, x], links: [linkOf("b", "y.out", "x.in")] },
    ],
  ])("puts back %s", (_name, before, after) => {
    const undone = undo(after, compareFlows(rules, before, after));
    expect(undone).toEqual(before);
    expect(undo(undone, compareFlows(rules, after, before))).toEqual(after);
  });

  test("a field that changed since keeps its new value", () => {
    const next = {
      ...flow,
      nodes: flow.nodes.with(2, { ...flow.nodes[2]!, label: "Send", x: 1, y: 2 }),
    };
    const later = {
      ...next,
      nodes: next.nodes.with(2, { ...next.nodes[2]!, label: "Mail", settings: { to: "ann" } }),
    };
    expect(undo(later, compareFlows(rules, flow, next)).nodes[2]).toEqual({
      ...flow.nodes[2],
      label: "Mail",
      settings: { to: "ann" },
    });
  });

  test("a node that was dragged since stays where it is, even along one axis", () => {
    const { flow: next, change } = edit({ type: "move", nodes: [{ id: "email", x: 1, y: 2 }] });
    const dragged = edit({ type: "move", nodes: [{ id: "email", x: 50, y: 2 }] }, next).flow;
    expect(undoFlowChange(dragged, rules, change)).toEqual({ problem: "no-change" });
  });

  test("a field that the change added goes away", () => {
    const nodes = flow.nodes.with(2, { ...flow.nodes[2]!, settings: { to: "ann" } });
    const next = { ...flow, nodes };
    const undone = undo(next, compareFlows(rules, flow, next));
    expect(undone.nodes[2]).not.toHaveProperty("settings");
  });

  test("an added node goes when it only moved, and stays once it is edited or linked", () => {
    const { change } = edit({ type: "add", node: node("text", "send") });
    const moved = edit({ type: "move", nodes: [{ id: "text", x: 5, y: 5 }] }, added).flow;
    expect(ids(undo(moved, change))).toEqual(ids(flow));
    const linked = edit({ type: "connect", link: { from: "email", to: "text" } }, added).flow;
    expect(undoFlowChange(linked, rules, change)).toEqual({ problem: "no-change" });
    const renamed = { ...added, nodes: added.nodes.with(3, { ...added.nodes[3]!, label: "Text" }) };
    expect(undoFlowChange(renamed, rules, change)).toEqual({ problem: "no-change" });
  });

  test("a removed link stays away when its place is taken or its node is gone or replaced", () => {
    const { flow: next, change } = edit({ type: "remove", links: ["b"] }, added);
    const ends = { from: "check", output: "yes", to: "text" };
    const taken = edit({ type: "connect", link: ends }, next).flow;
    expect(undoFlowChange(taken, rules, change)).toEqual({ problem: "no-change" });
    const gone = edit({ type: "remove", nodes: ["email"] }, next).flow;
    expect(undoFlowChange(gone, rules, change)).toEqual({ problem: "no-change" });
    const replaced = edit({ type: "add", node: node("email", "start") }, gone).flow;
    expect(undoFlowChange(replaced, rules, change)).toEqual({ problem: "no-change" });
  });

  test("a link whose old end is gone keeps its ends and gets its label back", () => {
    const before = { ...added, links: [{ ...linkOf("a", "check.no", "text.in"), label: "Old" }] };
    const after = { ...added, links: [{ ...linkOf("a", "check.no", "email.in"), label: "New" }] };
    const change = compareFlows(rules, before, after);
    const later = edit({ type: "remove", nodes: ["text"] }, after).flow;
    expect(undo(later, change).links).toEqual([
      { ...linkOf("a", "check.no", "email.in"), label: "Old" },
    ]);
  });

  test("a link whose port changed since is not mixed from two places", () => {
    const { flow: next, change } = edit({
      type: "reconnect",
      link: "b",
      ends: { from: "start", to: "email" },
    });
    const ends = { from: "start", output: "out", to: "email", input: "file" };
    const later = { ...next, links: next.links.with(1, { id: "b", ...ends }) };
    expect(undo(later, change).links[1]).toEqual({
      ...linkOf("b", "check.yes", "email.file"),
    });
  });
});

test("a copy of a flow is no change", () => {
  expect(compareFlows(rules, flow, structuredClone(flow))).toEqual({ nodes: [], links: [] });
});

test("a link put back where it was is no change, even when it did not name its ports", () => {
  const ends = { from: "start", to: "check" };
  expect(problemOf({ type: "reconnect", link: "a", ends })).toBe("no-change");
});

test("a removed node stays away while its name is in use", () => {
  const { flow: next, change } = edit({ type: "remove", nodes: ["email"] });
  const reused = edit({ type: "add", node: node("email", "send", 9) }, next).flow;
  expect(undo(reused, change).nodes).toEqual(reused.nodes);
});

test("an added link stays once it is edited", () => {
  const { flow: next, change } = edit({
    type: "connect",
    link: { from: "check", output: "no", to: "email", input: "file" },
  });
  const edited = {
    ...next,
    links: next.links.map((link, at) => (at === 2 ? { ...link, label: "Later" } : link)),
  };
  expect(undoFlowChange(edited, rules, change)).toEqual({ problem: "no-change" });
});

test("a removed link comes back under another name when its own is in use", () => {
  const { flow: next, change } = edit({ type: "remove", links: ["b"] });
  const ends = { from: "check", output: "no", to: "email", input: "file" };
  const reused = edit({ type: "connect", link: { id: "b", ...ends } }, next).flow;
  expect(undo(reused, change).links).toEqual([
    flow.links[0],
    { ...flow.links[1], id: "b-2" },
    { id: "b", ...ends },
  ]);
});

test("a node keeps its new kind while a link that came since needs it", () => {
  const next = { ...added, nodes: added.nodes.with(3, { ...added.nodes[3]!, kind: "check" }) };
  const change = compareFlows(rules, added, next);
  expect(undo(next, change)).toEqual(added);
  const more = edit({ type: "add", node: node("last", "send") }, next).flow;
  const link = { from: "text", output: "yes", to: "last" };
  const linked = edit({ type: "connect", link }, more).flow;
  expect(undo(linked, change)).toEqual(linked);
});

test("only the links that still fit come back, and the others change nothing", () => {
  const names = Array.from({ length: 300 }, (_, at) => String(at));
  const wide: Flow<Step> = {
    nodes: names.flatMap((name) => [node(`f${name}`, "send"), node(`t${name}`, "send")]),
    links: names.map((name) => linkOf(name, `f${name}.out`, `t${name}.in`)),
  };
  const { flow: cut, change } = edit({ type: "remove", links: names }, wide);
  const taken = names
    .filter((_, at) => at % 2 === 0)
    .map((name) => linkOf(`new-${name}`, `f${name}.out`, `t${name}.in`));
  const { links } = undo({ ...cut, links: taken }, change);
  expect(links).toHaveLength(300);
});

describe("the canvas contract", () => {
  test("the data fits the types and passes its check", () => {
    const data: DataValues<typeof flowData> = {
      kinds: kinds.map(({ inputs, outputs, ...kind }) => ({
        ...kind,
        ...(inputs && { inputs: [...inputs] }),
        ...(outputs && { outputs: [...outputs] }),
      })),
      nodes: [...flow.nodes],
      links: [...flow.links],
    };
    const typed: Flow & FlowRules = data;
    expect(checkData(flowData, { ...typed })).toEqual([]);
    const broken = { ...data, kinds: [{ id: "a", label: "A", inputs: [{ id: "in" }] }] };
    expect(checkData(flowData, broken)).toMatchObject([{ name: "kinds[0].inputs[0].label" }]);
  });

  test("an agent can add after a node, connect and move", () => {
    expect(checkAction(flowActions, "add", { kind: "send", after: "check" })).toEqual([]);
    expect(checkAction(flowActions, "connect", { from: "check", to: "email" })).toEqual([]);
    expect(checkAction(flowActions, "move", { node: "email", x: 1 })).toMatchObject([
      { name: "y" },
    ]);
  });
});

test("the part a change touched holds both sides of a place, and no other field", () => {
  const step = { id: "a", kind: "step", label: "A", x: 0, y: 0 };
  const flowOf = (change: Partial<FlowNode>): Flow => ({
    nodes: [{ ...step, ...change }],
    links: [],
  });
  const { nodes } = compareFlows({ kinds }, flowOf({}), flowOf({ y: 16 }));
  const part = (change: Partial<FlowNode>) => changedPart(flowOf(change), { nodes, links: [] });
  expect(part({ label: "Running" })).toEqual(part({}));
  expect(part({ x: 100 })).not.toEqual(part({}));
});
