import type { ChangeDetails } from "../../change.ts";
import type { ActionSpec, DataSpec } from "../../contract.ts";
import type { FlowChange } from "./change.ts";

export interface FlowPort {
  id: string;
  label: string;
  type?: string;
  most?: number;
}

export interface FlowKind {
  id: string;
  label: string;
  description?: string;
  inputs?: readonly FlowPort[];
  outputs?: readonly FlowPort[];
}

export interface FlowNode {
  id: string;
  kind: string;
  label: string;
  x: number;
  y: number;
}

export interface FlowConnection {
  from: string;
  output?: string;
  to: string;
  input?: string;
}

export interface FlowLink extends FlowConnection {
  id: string;
  label?: string;
}

export interface Flow<N extends FlowNode = FlowNode> {
  nodes: readonly N[];
  links: readonly FlowLink[];
}

export interface FlowRules {
  kinds: readonly FlowKind[];
  loops?: boolean | undefined;
}

export interface FlowChangeDetails<N extends FlowNode = FlowNode> extends ChangeDetails {
  change: FlowChange<N>;
}

const portFields = {
  id: {
    type: "string",
    required: true,
    holds: "A name for the port that no other on its side has",
  },
  label: { type: "string", required: true, holds: "The visible name of the port" },
  type: {
    type: "string",
    holds: "What goes through the port. Two ports with different types do not connect",
  },
  most: { type: "number", holds: "How many links the port takes. Any number when left out" },
} as const satisfies Record<string, DataSpec>;

export const flowData = {
  kinds: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "The value the kind stands for" },
      label: { type: "string", required: true, holds: "The visible name of the kind" },
      description: { type: "string", holds: "What a node of this kind does, in a few words" },
      inputs: { type: "list", of: portFields, holds: "The ports where links come in" },
      outputs: { type: "list", of: portFields, holds: "The ports where links go out" },
    },
    holds: "The kinds of node that people can add",
  },
  nodes: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the node that no other has" },
      kind: { type: "string", required: true, holds: "The id of its kind" },
      label: { type: "string", required: true, holds: "The visible title of the node" },
      x: { type: "number", required: true, holds: "The distance of its left side from the origin" },
      y: { type: "number", required: true, holds: "The distance of its top from the origin" },
    },
    holds: "The nodes, with places in canvas units",
  },
  links: {
    type: "list",
    required: true,
    of: {
      id: { type: "string", required: true, holds: "A name for the link that no other has" },
      from: { type: "string", required: true, holds: "The id of the node it starts at" },
      output: { type: "string", holds: "The output it starts at. The first one when left out" },
      to: { type: "string", required: true, holds: "The id of the node it ends at" },
      input: { type: "string", holds: "The input it ends at. The first one when left out" },
      label: { type: "string", holds: "Text shown on the link" },
    },
    holds: "The links between nodes",
  },
} as const satisfies Record<string, DataSpec>;

export const flowActions = {
  add: {
    summary: "Add a node, and connect it to one that is there",
    inputs: {
      kind: { type: "string", required: true, holds: "The id of the kind of node" },
      label: { type: "string", holds: "Its title. The name of the kind when left out" },
      after: { type: "string", holds: "The id of a node to connect it from" },
      output: { type: "string", holds: "The output of that node. The first one when left out" },
      input: { type: "string", holds: "Its own input to connect. The first one when left out" },
      on: { type: "string", holds: "The id of a link to put it on, in place of after" },
      x: { type: "number", holds: "The place of its left side. A free place when left out" },
      y: { type: "number", holds: "The place of its top. A free place when left out" },
    },
    effect: "change",
  },
  connect: {
    summary: "Connect an output of one node to an input of another",
    inputs: {
      from: { type: "string", required: true, holds: "The id of the node to start at" },
      output: { type: "string", holds: "The output to start at. The first one when left out" },
      to: { type: "string", required: true, holds: "The id of the node to end at" },
      input: { type: "string", holds: "The input to end at. The first one when left out" },
    },
    effect: "change",
  },
  disconnect: {
    summary: "Remove a link and keep its nodes",
    inputs: { link: { type: "string", required: true, holds: "The id of the link" } },
    effect: "change",
  },
  move: {
    summary: "Move a node to another place",
    inputs: {
      node: { type: "string", required: true, holds: "The id of the node" },
      x: { type: "number", required: true, holds: "The new place of its left side" },
      y: { type: "number", required: true, holds: "The new place of its top" },
    },
    effect: "change",
  },
  remove: {
    summary: "Remove a node and every link to it",
    inputs: { node: { type: "string", required: true, holds: "The id of the node" } },
    effect: "change",
  },
} as const satisfies Record<string, ActionSpec>;
