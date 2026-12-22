import type { CellEdit, EditResult } from "./source.ts";

export type CellDraft = { value: unknown; before: unknown; version: string } & (
  | { status: "unsaved"; maybeSaved?: true }
  | { status: "saving"; sent: unknown }
  | { status: "rejected"; message: string }
  | { status: "conflict"; current: unknown; currentVersion: string }
);

export type GridDrafts = ReadonlyMap<string, ReadonlyMap<string, CellDraft>>;

export interface CellChange extends CellEdit {
  before: unknown;
}

export type CellRef = Pick<CellEdit, "rowId" | "key">;

export const noDrafts: GridDrafts = new Map();

export const draftAt = (drafts: GridDrafts, { rowId, key }: CellRef): CellDraft | undefined =>
  drafts.get(rowId)?.get(key);

const isSame = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (a instanceof Date && b instanceof Date && a.getTime() === b.getTime()) ||
  (Array.isArray(a) &&
    Array.isArray(b) &&
    a.length === b.length &&
    a.every((item, at) => isSame(item, b[at])));

const unsaved = ({ value, before, version }: Omit<CellDraft, "status">): CellDraft => ({
  value,
  before,
  version,
  status: "unsaved",
});

const unanswered = (draft: CellDraft): CellDraft => ({
  ...unsaved(draft),
  status: "unsaved",
  maybeSaved: true,
});

const updateCells = <C extends CellRef>(
  drafts: GridDrafts,
  cells: readonly C[],
  update: (draft: CellDraft | undefined, cell: C, at: number) => CellDraft | undefined,
): GridDrafts => {
  const next = new Map(drafts);
  const copied = new Map<string, Map<string, CellDraft>>();
  for (const [at, cell] of cells.entries()) {
    const row = copied.get(cell.rowId) ?? new Map(drafts.get(cell.rowId));
    copied.set(cell.rowId, row);
    const draft = update(row.get(cell.key), cell, at);
    if (draft) row.set(cell.key, draft);
    else row.delete(cell.key);
  }
  for (const [rowId, row] of copied) {
    if (row.size > 0) next.set(rowId, row);
    else next.delete(rowId);
  }
  return next;
};

export const editCells = (drafts: GridDrafts, changes: readonly CellChange[]): GridDrafts =>
  updateCells(drafts, changes, (draft, change) => {
    const { value } = change;
    if (draft?.status === "saving" || draft?.status === "conflict") return { ...draft, value };
    if (draft?.status === "unsaved" && draft.maybeSaved) return { ...draft, value };
    if (isSame(value, change.before)) return undefined;
    return unsaved({ ...(draft ?? change), value });
  });

export const dropDrafts = (drafts: GridDrafts, cells: readonly CellRef[]): GridDrafts =>
  updateCells(drafts, cells, (draft) =>
    draft?.status === "saving" ? { ...draft, value: draft.sent } : undefined,
  );

export const keepDrafts = (drafts: GridDrafts, cells: readonly CellRef[]): GridDrafts =>
  updateCells(drafts, cells, (draft) => {
    if (draft?.status !== "conflict") return draft;
    const { value, current, currentVersion } = draft;
    return isSame(value, current)
      ? undefined
      : unsaved({ value, before: current, version: currentVersion });
  });

export const startSaving = (
  drafts: GridDrafts,
): { drafts: GridDrafts; edits: readonly CellEdit[] } => {
  const edits = [...drafts].flatMap(([rowId, row]) =>
    [...row.values()].some(({ status }) => status === "saving")
      ? []
      : [...row].flatMap(([key, { status, value, version }]) =>
          status === "unsaved" ? [{ rowId, key, value, version }] : [],
        ),
  );
  return {
    drafts: updateCells(
      drafts,
      edits,
      (draft) => draft && { ...unsaved(draft), status: "saving", sent: draft.value },
    ),
    edits,
  };
};

export const stopSaving = (drafts: GridDrafts, edits: readonly CellEdit[]): GridDrafts =>
  updateCells(drafts, edits, (draft) => (draft?.status === "saving" ? unanswered(draft) : draft));

const isAnswerTo = ({ sent, version }: { sent: unknown; version: string }, edit: CellEdit) =>
  isSame(sent, edit.value) && version === edit.version;

export const finishSaving = (
  drafts: GridDrafts,
  edits: readonly CellEdit[],
  results: readonly EditResult[],
): GridDrafts => {
  const saved = new Map<string, { from: string; to: string }>();
  for (const [at, { rowId, version }] of edits.entries()) {
    const result = results[at];
    if (result?.status === "saved") saved.set(rowId, { from: version, to: result.version });
  }
  const settled = updateCells(drafts, edits, (draft, edit, at) => {
    const result = results[at];
    if (draft?.status !== "saving" || !isAnswerTo(draft, edit)) return draft;
    const { value, before, version, sent } = draft;
    const changedSince = !isSame(value, sent);
    if (result?.status === "saved")
      return changedSince
        ? unsaved({ value, before: sent, version: saved.get(edit.rowId)!.to })
        : undefined;
    if (result?.status === "conflict" && isSame(value, result.current)) return undefined;
    if (
      result?.status === "conflict" &&
      result.version !== version &&
      isSame(before, result.current)
    )
      return unsaved({ value, before, version: result.version });
    if (result?.status === "conflict")
      return {
        value,
        before,
        version,
        status: "conflict",
        current: result.current,
        currentVersion: result.version,
      };
    if (result?.status === "rejected") {
      if (!changedSince)
        return { value, before, version, status: "rejected", message: result.message };
      if (isSame(value, before)) return undefined;
    }
    return unanswered(draft);
  });
  const rest = [...saved.keys()].flatMap((rowId) =>
    [...(settled.get(rowId)?.keys() ?? [])].map((key) => ({ rowId, key })),
  );
  return updateCells(settled, rest, (draft, { rowId }) => {
    const { from, to } = saved.get(rowId)!;
    if (draft?.status === "saving") return draft;
    if (draft?.status === "conflict")
      return draft.currentVersion === from ? { ...draft, currentVersion: to } : draft;
    return draft?.version === from ? { ...draft, version: to } : draft;
  });
};
