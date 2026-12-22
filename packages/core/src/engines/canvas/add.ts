import type { Flow, FlowNode, FlowRules } from "./contract.ts";
import type { FlowEdit, FlowProblem } from "./edit.ts";
import { flowKindOf, flowLinkEnds, linkProblem, unusedFlowId } from "./links.ts";
import {
  boxOf,
  freePlace,
  makeRoom,
  placeBeside,
  type FlowPoint,
  type NodeLayout,
} from "./place.ts";

export interface AddRequest {
  kind: string;
  label?: string;
  after?: string;
  output?: string;
  input?: string;
  on?: string;
  x?: number;
  y?: number;
}

export interface AddContext<N extends FlowNode> {
  layoutOf: (node: FlowNode) => NodeLayout;
  middle: () => FlowPoint;
  create: (node: FlowNode) => N;
}

export const linkToGrow = (
  flow: Flow,
  rules: FlowRules,
  from: string,
  output?: string,
): string | undefined => {
  const outputs = flowKindOf(rules, flow, from)?.outputs;
  const port = outputs?.find(({ id }) => output === undefined || id === output);
  const leaving = flow.links.filter(
    (link) => link.from === from && flowLinkEnds(flow, rules, link)?.output.id === port?.id,
  );
  return port?.most !== undefined && leaving.length >= port.most ? leaving[0]?.id : undefined;
};

export const addEdits = <N extends FlowNode>(
  flow: Flow<N>,
  rules: FlowRules,
  { kind: kindId, label, after, output, input, on: given, x, y }: AddRequest,
  { layoutOf, middle, create }: AddContext<N>,
): { id: string; edits: FlowEdit<N>[] } | { problem: FlowProblem } => {
  const kind = rules.kinds.find((entry) => entry.id === kindId);
  if (!kind) return { problem: "missing-kind" };
  const id = unusedFlowId(flow.nodes, kindId);
  const on = given ?? (after === undefined ? undefined : linkToGrow(flow, rules, after, output));
  const link = flow.links.find((entry) => entry.id === on);
  if (on !== undefined && !link) return { problem: "missing-link" };
  const from = link?.from ?? after;
  const before = flow.nodes.find((node) => node.id === from);
  if (from !== undefined && !before) return { problem: "missing-node" };

  const draft: FlowNode = { id, kind: kindId, label: label ?? kind.label, x: 0, y: 0 };
  const layout = layoutOf(draft);
  const boxes = flow.nodes.map((node) => boxOf(node, layoutOf(node)));
  const wanted = before
    ? placeBeside(before, layoutOf(before))
    : (({ x: across, y: down }) => ({
        x: across - layout.width / 2,
        y: down - layout.height / 2,
      }))(middle());
  const hasPlace = x !== undefined && y !== undefined;
  const moves = link && !hasPlace ? makeRoom(flow, link.to, wanted.x, layout.width) : [];
  const moved = new Set(moves.map((move) => move.id));
  const place = hasPlace
    ? { x, y }
    : freePlace(
        wanted,
        layout,
        boxes.filter((_, at) => !moved.has(flow.nodes[at]!.id)),
      );

  const node = create({ ...draft, ...place });
  const edits: FlowEdit<N>[] = [{ type: "add", node }];
  if (moves.length > 0) edits.push({ type: "move", nodes: moves });
  if (link) {
    const { id: _, label: linkLabel, ...ends } = link;
    edits.unshift({ type: "remove", links: [link.id] });
    edits.push(
      {
        type: "connect",
        link: {
          ...ends,
          to: node.id,
          input: input ?? kind.inputs?.[0]?.id ?? "",
          ...(linkLabel !== undefined && { label: linkLabel }),
        },
      },
      {
        type: "connect",
        link: { ...ends, from: node.id, output: kind.outputs?.[0]?.id ?? "" },
      },
    );
  } else if (before)
    edits.push({
      type: "connect",
      link: {
        from: before.id,
        to: node.id,
        ...(output !== undefined && { output }),
        ...(input !== undefined && { input }),
      },
    });
  return { id: node.id, edits };
};

export const linkTargets = (
  flow: Flow,
  rules: FlowRules,
  from: string,
  output: string,
): { to: string; input: string }[] =>
  flow.nodes.flatMap((node) =>
    (rules.kinds.find(({ id }) => id === node.kind)?.inputs ?? [])
      .map((port) => ({ to: node.id, input: port.id }))
      .filter((end) => !linkProblem(flow, rules, { from, output, ...end })),
  );
