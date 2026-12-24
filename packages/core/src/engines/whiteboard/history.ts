import { sameValue } from "../../same-value.ts";
import { compareWhiteboards, type WhiteboardChange } from "./change.ts";
import type { WhiteboardContent, WhiteboardObject } from "./contract.ts";
import type { WhiteboardEditResult } from "./edit.ts";
import { undoWhiteboardChange } from "./undo.ts";

interface Entry<O extends WhiteboardObject> {
  change: WhiteboardChange<O>;
  before?: WhiteboardContent<O>;
  after?: WhiteboardContent<O>;
  series?: string;
  at: number;
}

export interface WhiteboardHistory<O extends WhiteboardObject> {
  record: (
    before: WhiteboardContent<O>,
    after: WhiteboardContent<O>,
    change: WhiteboardChange<O>,
    series?: string,
  ) => void;
  step: (
    way: "undo" | "redo",
    board: WhiteboardContent<O>,
    apply: (
      next: WhiteboardContent<O>,
      change: WhiteboardChange<O>,
      replay: (board: WhiteboardContent<O>) => WhiteboardEditResult<O>,
    ) => boolean,
  ) => boolean;
  forgetNew: (id: string) => boolean;
  has: (way: "undo" | "redo") => boolean;
}

const limit = 100;
const seriesTime = 1000;

export const createWhiteboardHistory = <O extends WhiteboardObject>(
  now: () => number = Date.now,
): WhiteboardHistory<O> => {
  const stacks: Record<"undo" | "redo", Entry<O>[]> = { undo: [], redo: [] };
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
        last.change = compareWhiteboards(last.before, after);
        last.after = after;
        last.at = at;
        if (last.change.objects.length === 0) stacks.undo.pop();
        return;
      }
      stacks.undo.push({ change, before, after, at, ...(series !== undefined && { series }) });
      if (stacks.undo.length > limit) stacks.undo.shift();
    },
    step: (way, board, apply) => {
      const from = stacks[way];
      const to = stacks[way === "undo" ? "redo" : "undo"];
      for (let entry = from.at(-1); entry; entry = from.at(-1)) {
        const { change } = entry;
        const replay = (current: WhiteboardContent<O>) => undoWhiteboardChange(current, change);
        const result = replay(board);
        if ("problem" in result) {
          from.pop();
          continue;
        }
        if (!apply(result.board, result.change, replay)) return false;
        from.pop();
        to.push({ change: result.change, at: now() });
        return true;
      }
      return false;
    },
    forgetNew: (id) => {
      const last = stacks.undo.at(-1)?.change.objects;
      if (last?.length !== 1 || last[0]!.type !== "added" || last[0]!.id !== id) return false;
      stacks.undo.pop();
      return true;
    },
    has: (way) => stacks[way].length > 0,
  };
};
