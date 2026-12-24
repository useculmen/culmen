import type { ApprovalDecision, ApprovalOption } from "./engines/runs/events.ts";

const parts = ["approve", "deny", "revise", "always", "never"] as const;

export type ApprovalPart = (typeof parts)[number];

export interface ApprovalChoice {
  key: string;
  part: ApprovalPart;
  id?: string;
  label?: string;
}

const lastingParts = {
  approve: "always",
  deny: "never",
  revise: "revise",
} as const satisfies Record<ApprovalDecision, ApprovalPart>;

const withDeny = (
  options: readonly ApprovalOption[],
): readonly (Pick<ApprovalOption, "decision" | "lasting"> & Partial<ApprovalOption>)[] =>
  options.some(({ decision, lasting }) => decision === "deny" && !lasting)
    ? options
    : [...options, { decision: "deny" }];

export const approvalChoices = (
  options: readonly ApprovalOption[] | undefined,
  isOffered: (part: ApprovalPart) => boolean,
): readonly ApprovalChoice[] => {
  const choices: readonly ApprovalChoice[] = options
    ? withDeny(options).map(({ decision, lasting, ...choice }) => {
        const part = lasting ? lastingParts[decision] : decision;
        return { ...choice, part, key: JSON.stringify([part, choice.id]) };
      })
    : parts.map((part) => ({ part, key: part }));
  return choices
    .filter(({ part }) => isOffered(part))
    .toSorted((a, b) => parts.indexOf(a.part) - parts.indexOf(b.part));
};
