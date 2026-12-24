import { announce, readableText } from "./announce.ts";
import type { StagedChange } from "./engines/operate/index.ts";
import type { Translate } from "./messages.ts";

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

export const changeProblems = (
  waiting: readonly StagedChange[],
  t: Translate,
  noteOf: (change: StagedChange) => string | undefined,
): string =>
  waiting
    .filter(({ problem, saving }) => problem && !saving)
    .map((change) =>
      t("changeReview.problem", {
        label: change.label,
        problem: (noteOf(change) ?? "").replace(/[.!?。]$/, ""),
      }),
    )
    .join(" ");

export const changesAfter = (
  waiting: readonly Pick<StagedChange, "id">[],
  ids: readonly string[],
): readonly string[] => {
  const left = waiting.map(({ id }) => id);
  const at = left.indexOf(ids[0]!);
  return [...left.slice(at), ...left.slice(0, at).toReversed()].filter((id) => !ids.includes(id));
};

export type ChangeDecision = "undo" | "keep";

export const announceTitle = (review: Element): void => {
  const title = review.querySelector<HTMLElement>("[role='status']")!;
  announce(readableText(title), { topic: title, from: title });
};

export const whenFocusLeaves = (root: Element, from: Element, run: () => void): void =>
  queueMicrotask(() => {
    if (from.isConnected && !root.contains(root.ownerDocument.activeElement)) run();
  });

export function createChangeFocus() {
  let decided:
    | { ids: readonly string[]; next: readonly string[]; decision: ChangeDecision }
    | undefined;
  return {
    decide(
      decision: ChangeDecision,
      ids: readonly string[],
      waiting: readonly StagedChange[],
    ): void {
      decided = { ids, next: changesAfter(waiting, ids), decision };
    },
    follow(
      root: HTMLElement,
      order: readonly string[],
      waiting: readonly Pick<StagedChange, "id" | "saving">[],
    ): void {
      if (!decided) return;
      const { ids, next, decision } = decided;
      const own = waiting.filter(({ id }) => ids.includes(id));
      if (own.some(({ saving }) => saving)) return;
      decided = undefined;
      if (document.activeElement !== document.body) return;
      const target = own[0]?.id ?? next.find((id) => waiting.some((change) => change.id === id));
      const row = root.querySelectorAll("li")[order.indexOf(target ?? "")];
      const actions = row?.querySelector(".culmen-change-review__actions");
      const button = decision === "undo" ? actions?.firstElementChild : actions?.lastElementChild;
      ((button as HTMLElement | null | undefined) ?? root).focus();
    },
  };
}
