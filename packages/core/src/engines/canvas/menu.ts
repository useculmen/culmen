import type { flowCanvasMessages } from "../../messages/flow-canvas.ts";
import type { TranslateGroup } from "../../translate.ts";
import type { AddRequest } from "./add.ts";
import type { Flow, FlowKind, FlowNode } from "./contract.ts";
import { flowStep, type FlowPoint } from "./place.ts";

export type AddTarget = Omit<AddRequest, "kind" | "label">;

export interface FlowMenuLink {
  id: string;
  node: string;
  way: "from" | "to";
}

export interface FlowMenuOutput {
  id: string;
  label: string;
  target: AddTarget;
  connects: boolean;
}

export type FlowMenuPlace = { anchor: HTMLElement | FlowPoint } & (
  | { type: "add"; target: AddTarget; title: string }
  | { type: "link"; link: string; target: AddTarget }
  | {
      type: "node";
      node: string;
      outputs: readonly FlowMenuOutput[];
      links: readonly FlowMenuLink[];
    }
);

const menuStep = 2 * flowStep;

export const flowMoves = [
  ["flowCanvas.moveLeft", -menuStep, 0],
  ["flowCanvas.moveRight", menuStep, 0],
  ["flowCanvas.moveUp", 0, -menuStep],
  ["flowCanvas.moveDown", 0, menuStep],
] as const;

export const looseEndTarget = ({
  node,
  output,
  x,
  y,
}: FlowPoint & { node: string; output: string }): AddTarget => ({
  after: node,
  output,
  x: Math.round(x / flowStep) * flowStep,
  y: Math.round(y / flowStep - 1.5) * flowStep,
});

export const indexFlow = <N extends FlowNode, K extends FlowKind>(
  flow: Flow<N>,
  kindList: readonly K[],
) => {
  const nodes = new Map(flow.nodes.map((node) => [node.id, node]));
  const links = new Map(flow.links.map((link) => [link.id, link]));
  const kinds = new Map(kindList.map((kind) => [kind.id, kind]));
  const incoming = Map.groupBy(flow.links, (link) => link.to);
  const outgoing = Map.groupBy(flow.links, (link) => link.from);
  const labelOf = (node: string) => nodes.get(node)?.label ?? node;
  const kindOf = (node: string) => kinds.get(nodes.get(node)?.kind ?? "");
  const outputsOf = (node: string) => kindOf(node)?.outputs ?? [];
  return {
    nodes,
    links,
    kinds,
    kindOf,
    describe: (t: TranslateGroup<typeof flowCanvasMessages>, locale = "en") => {
      const names = new Intl.ListFormat(locale, { type: "conjunction" });
      return (node: string) => {
        const kind = kindOf(node)?.label;
        const from = (incoming.get(node) ?? []).map((link) => labelOf(link.from));
        const outputs = outputsOf(node);
        const to = (outgoing.get(node) ?? []).map((link) => {
          const port = outputs.find((output) => output.id === (link.output ?? outputs[0]?.id));
          return outputs.length > 1 && port
            ? t("flowCanvas.portTo", { node: labelOf(link.to), port: port.label })
            : labelOf(link.to);
        });
        return [
          kind !== nodes.get(node)?.label && kind,
          from.length > 0 && t("flowCanvas.linkedFrom", { nodes: names.format(from) }),
          to.length > 0 && t("flowCanvas.linkedTo", { nodes: names.format(to) }),
        ]
          .filter(Boolean)
          .join("; ");
      };
    },
    menuOf: (node: string, connects: (output: string) => boolean) => ({
      type: "node" as const,
      node,
      outputs: outputsOf(node).map(({ id, label }): FlowMenuOutput => ({
        id,
        label,
        target: { after: node, output: id },
        connects: connects(id),
      })),
      links: [
        ...(incoming.get(node) ?? []).map((link): FlowMenuLink => ({
          id: link.id,
          node: labelOf(link.from),
          way: "from",
        })),
        ...(outgoing.get(node) ?? []).map((link): FlowMenuLink => ({
          id: link.id,
          node: labelOf(link.to),
          way: "to",
        })),
      ],
    }),
  };
};
