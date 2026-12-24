import type { Annotation } from "./annotations.ts";
import type { ApprovalDecision, ApprovalOption } from "./engines/runs/events.ts";
import type { Translate } from "./messages.ts";

export interface PlanReviewStep {
  id: string;
  label: string;
}

export interface PlanVersion {
  version: number;
  steps: readonly PlanReviewStep[];
}

export interface PlanComment extends Annotation {
  stepId?: string;
}

export const planReviewStatuses = [
  "open",
  "sending",
  "failed",
  "answered",
  "withdrawn",
  "expired",
] as const;

export type PlanReviewStatus = (typeof planReviewStatuses)[number];

export interface PlanAnswer {
  version: number;
  decision: ApprovalDecision;
  optionId?: string;
  note?: string;
  comments?: readonly string[];
}

export const planStepChanges = ["added", "removed", "reworded", "moved"] as const;

export type PlanStepChange = (typeof planStepChanges)[number];

export interface ComparedStep extends PlanReviewStep {
  place?: number;
  changes: readonly PlanStepChange[];
  before?: { label: string; place: number };
}

const inOrder = (places: readonly number[]): ReadonlySet<number> => {
  const longest = places.map(() => 1);
  const previous = places.map(() => -1);
  let last = places.length === 0 ? -1 : 0;
  for (let index = 0; index < places.length; index += 1) {
    for (let other = 0; other < index; other += 1)
      if (places[other]! < places[index]! && longest[other]! + 1 > longest[index]!) {
        longest[index] = longest[other]! + 1;
        previous[index] = other;
      }
    if (longest[index]! > longest[last]!) last = index;
  }
  const kept = new Set<number>();
  for (let index = last; index !== -1; index = previous[index]!) kept.add(places[index]!);
  return kept;
};

export const comparePlans = (
  before: readonly PlanReviewStep[] | undefined,
  after: readonly PlanReviewStep[],
): ComparedStep[] => {
  if (!before)
    return after.map(({ id, label }, index) => ({ id, label, place: index + 1, changes: [] }));
  const old = new Map(before.map(({ id, label }, index) => [id, { label, place: index + 1 }]));
  const stays = inOrder(after.flatMap(({ id }) => old.get(id)?.place ?? []));
  const steps = after.map(({ id, label }, index): ComparedStep => {
    const was = old.get(id);
    if (!was) return { id, label, place: index + 1, changes: ["added"] };
    const changes: PlanStepChange[] = [];
    if (was.label !== label) changes.push("reworded");
    if (!stays.has(was.place)) changes.push("moved");
    return { id, label, place: index + 1, changes, ...(changes.length > 0 && { before: was }) };
  });
  const kept = new Set(after.map(({ id }) => id));
  before.forEach(({ id, label }, index) => {
    if (kept.has(id)) return;
    const above = before[index - 1]?.id;
    const at = steps.findIndex((step) => step.id === above) + 1;
    steps.splice(at, 0, {
      id,
      label,
      changes: ["removed"],
      before: { label, place: index + 1 },
    });
  });
  return steps;
};

export const countPlanChanges = (
  steps: readonly ComparedStep[],
): readonly (readonly [change: PlanStepChange, count: number])[] =>
  planStepChanges
    .map(
      (change) => [change, steps.filter(({ changes }) => changes.includes(change)).length] as const,
    )
    .filter(([, count]) => count > 0);

export interface PlanChoice {
  id?: string;
  label?: string;
  decision: ApprovalDecision;
  lasting?: boolean;
}

export const planChoices = (options?: readonly ApprovalOption[]): readonly PlanChoice[] => {
  if (!options) return [{ decision: "approve" }, { decision: "revise" }, { decision: "deny" }];
  return options.some(({ decision }) => decision === "deny")
    ? options
    : [...options, { decision: "deny" }];
};

export interface ShownPlan extends PlanVersion {
  before?: PlanVersion;
}

const stepsOf = (versions: readonly PlanVersion[], wanted: number) =>
  versions.find(({ version }) => version === wanted)?.steps;

export const showPlan = (
  last: ShownPlan | undefined,
  versions: readonly PlanVersion[],
  version: number,
): ShownPlan => {
  const steps = stepsOf(versions, version);
  if (last?.version === version) return { ...last, steps: steps ?? last.steps };
  const next = { version, steps: steps ?? [] };
  return last && last.version > 0 && last.version < version
    ? { ...next, before: { version: last.version, steps: last.steps } }
    : next;
};

export const planBefore = (
  { version, before }: ShownPlan,
  versions: readonly PlanVersion[],
  seen: number | undefined,
): PlanVersion | undefined => {
  if (before) return before;
  if (seen === undefined || seen >= version) return undefined;
  const steps = stepsOf(versions, seen);
  return steps && { version: seen, steps };
};

export const planAnswer = (
  version: number,
  { id, decision }: PlanChoice,
  note: string,
  comments: readonly string[],
): PlanAnswer | undefined => {
  const written = note.trim();
  if (decision === "revise" && written === "" && comments.length === 0) return undefined;
  return {
    version,
    decision,
    ...(id !== undefined && { optionId: id }),
    ...(written !== "" && { note: written }),
    ...(decision === "revise" && comments.length > 0 && { comments }),
  };
};

const listed = (texts: readonly string[], locale: string | undefined) =>
  new Intl.ListFormat(locale, { type: "unit", style: "short" }).format(texts);

export const describePlanStep = (
  { changes, before }: Pick<ComparedStep, "changes" | "before">,
  t: Translate,
  locale?: string,
): string =>
  listed(
    changes.map((change) =>
      change === "moved"
        ? t("planReview.moved", { place: before!.place })
        : t(`planReview.${change}`),
    ),
    locale,
  );

export const describePlanChanges = (
  steps: readonly ComparedStep[],
  version: number,
  t: Translate,
  locale?: string,
): string => {
  const counts = countPlanChanges(steps);
  return counts.length === 0
    ? t("planReview.same", { version })
    : t("planReview.since", {
        version,
        changes: listed(
          counts.map(([change, count]) => t(`planReview.${change}Count`, { count })),
          locale,
        ),
      });
};

const decided = {
  approve: "planReview.approved",
  revise: "planReview.revised",
  deny: "planReview.denied",
} as const satisfies Record<ApprovalDecision, string>;

export const describePlanStatus = (
  status: PlanReviewStatus,
  decision: ApprovalDecision | undefined,
  t: Translate,
): string | undefined => {
  if (status === "open") return undefined;
  if (status === "failed" && decision) return t(`planReview.${decision}Failed`);
  return t(status === "answered" && decision ? decided[decision] : `planReview.${status}`);
};
