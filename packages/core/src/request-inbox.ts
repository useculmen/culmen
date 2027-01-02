import { approvalIcon, helpIcon, listIcon, type IconDrawing } from "@culmen/icons";

export const requestKinds = ["approval", "question", "form"] as const;

export type RequestKind = (typeof requestKinds)[number];

export const requestKindIcons = {
  approval: approvalIcon,
  question: helpIcon,
  form: listIcon,
} as const satisfies Record<RequestKind, IconDrawing>;

export interface RequestRow {
  id: string;
  title: string;
  kind: RequestKind;
  agent?: string;
  description?: string;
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
