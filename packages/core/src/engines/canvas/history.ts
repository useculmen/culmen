import { compareFlows, type FlowChange } from "./change.ts";
import type { Flow, FlowNode, FlowRules } from "./contract.ts";
import type { FlowEditResult } from "./edit.ts";
import { undoFlowChange } from "./undo.ts";
import { sameValue } from "../../same-value.ts";

interface Entry<N extends FlowNode> {
  change: FlowChange<N>;
  before?: Flow<N>;
  after?: Flow<N>;
  series?: string;
  at: number;
}

export interface FlowHistory<N extends FlowNode> {
  record: (before: Flow<N>, after: Flow<N>, change: FlowChange<N>, series?: string) => void;
  step: (
    way: "undo" | "redo",
    flow: Flow<N>,
    apply: (
      next: Flow<N>,
      change: FlowChange<N>,
      replay: (flow: Flow<N>) => FlowEditResult<N>,
    ) => boolean,
  ) => boolean;
  has: (way: "undo" | "redo") => boolean;
}

const limit = 100;
const seriesTime = 1000;

export const createFlowHistory = <N extends FlowNode>(
  rules: () => FlowRules,
  now: () => number = Date.now,
): FlowHistory<N> => {
  const stacks: Record<"undo" | "redo", Entry<N>[]> = { undo: [], redo: [] };
  return {
    record: (before, after, change, series) => {
      const at = now();
      const last = stacks.undo.at(-1);
      stacks.redo = [];
      if (
        series !== undefined &&
        last?.before &&
        last.series === series &&
        at - last.at < seriesTime &&
        sameValue(last.after, before)
      ) {
        last.change = compareFlows(rules(), last.before, after);
        last.after = after;
        last.at = at;
        return;
      }
      stacks.undo.push({ change, before, after, at, ...(series !== undefined && { series }) });
      if (stacks.undo.length > limit) stacks.undo.shift();
    },
    step: (way, flow, apply) => {
      const from = stacks[way];
      const to = stacks[way === "undo" ? "redo" : "undo"];
      for (let entry = from.at(-1); entry; entry = from.at(-1)) {
        const { change } = entry;
        const replay = (current: Flow<N>) => undoFlowChange(current, rules(), change);
        const result = replay(flow);
        if ("problem" in result) {
          from.pop();
          continue;
        }
        if (!apply(result.flow, result.change, replay)) return false;
        from.pop();
        to.push({ change: result.change, at: now() });
        return true;
      }
      return false;
    },
    has: (way) => stacks[way].length > 0,
  };
};
