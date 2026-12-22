export const attentionKinds = ["approval", "question"] as const;

export type AttentionKind = (typeof attentionKinds)[number];

export const attentionKindIcons = {
  approval: "approval",
  question: "help",
} as const satisfies Record<AttentionKind, string>;

export interface AttentionRow {
  id: string;
  title: string;
  kind: AttentionKind;
  agent?: string;
  detail?: string;
  note?: string;
  blocks?: number;
}

export const rowInPlaceOf = (
  id: string,
  before: readonly string[],
  after: readonly string[],
): string | null => {
  const index = before.indexOf(id);
  const next = before.slice(index + 1).find((other) => after.includes(other));
  return next ?? after[Math.min(index, after.length - 1)] ?? null;
};
