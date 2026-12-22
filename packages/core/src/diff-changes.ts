import type { StagedChange } from "./engines/operate/index.ts";

export type HunkState = "open" | "kept" | "undone" | "saving" | "problem";

export type HunkResult = Exclude<HunkState, "open" | "saving">;

export interface HunkNews {
  states: ReadonlyMap<string, HunkState>;
  results: readonly (readonly [HunkResult, readonly StagedChange[]])[];
}

export const changesIn = (
  changes: readonly StagedChange[],
  target: string | undefined,
): readonly StagedChange[] =>
  target === undefined ? changes : changes.filter((change) => change.target === target);

export const hunkChange = (
  changes: readonly StagedChange[],
  key: string,
): StagedChange | undefined => {
  const found = changes.filter((change) => change.key === key);
  return found.findLast(({ status }) => status !== "undone") ?? found.at(-1);
};

export const hunkState = ({ saving, problem, status }: StagedChange): HunkState =>
  saving ? "saving" : problem ? "problem" : status;

const results = ["kept", "undone", "problem"] as const;

export const hunkNews = (
  last: HunkNews | undefined,
  changes: readonly StagedChange[],
): HunkNews => {
  const states = new Map(changes.map((change) => [change.id, hunkState(change)]));
  const moved = changes.filter(({ id }) => {
    const before = last?.states.get(id);
    return before !== undefined && before !== states.get(id);
  });
  if (last && moved.length === 0) return { states, results: last.results };
  return {
    states,
    results: results.flatMap((state) => {
      const found = moved.filter(({ id }) => states.get(id) === state);
      return found.length > 0 ? [[state, found] as const] : [];
    }),
  };
};
