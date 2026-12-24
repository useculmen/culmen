"use client";

import {
  describePlanStep,
  keepEqual,
  planReviewMessages,
  type AnnotationDrafts,
  type ComparedStep,
  type PlanComment,
} from "@culmen/core";
import { memo } from "react";
import type { ThreadHandlers } from "../annotations/drafts.ts";
import { Threads } from "../annotations/threads.tsx";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface PlanTarget {
  stepId?: string;
  label?: string;
  version: number;
}

export type PlanHandlers = ThreadHandlers<PlanTarget & { body: string }>;

export function CommentButton({
  label,
  onPress,
}: {
  label: string;
  onPress: (opener: HTMLElement) => void;
}) {
  const { t } = useMessages(planReviewMessages);
  return (
    <Button
      className="culmen-plan-review__comment"
      variant="ghost"
      size="sm"
      aria-label={label}
      onClick={(event) => onPress(event.currentTarget)}
    >
      {t("planReview.comment")}
    </Button>
  );
}

interface PlanStepProps {
  step: ComparedStep;
  comments: readonly PlanComment[];
  drafts: AnnotationDrafts<PlanTarget>;
  handlers: PlanHandlers;
  onComment: (about: Omit<PlanTarget, "version">, opener: HTMLElement) => void;
}

function Step({ step, comments, drafts, handlers, onComment }: PlanStepProps) {
  const { t, locale } = useMessages(planReviewMessages);
  const { id, label, place, changes } = step;
  return (
    <li className="culmen-plan-review__step" data-changes={changes.join(" ") || undefined}>
      <div className="culmen-plan-review__row">
        <span className="culmen-plan-review__place">{place}</span>
        {place === undefined ? (
          <del className="culmen-plan-review__label">{label}</del>
        ) : (
          <span className="culmen-plan-review__label">{label}</span>
        )}
        {place !== undefined && handlers.onAdd && (
          <CommentButton
            label={t("planReview.commentOnStep", { place, label })}
            onPress={(opener) => onComment({ stepId: id, label }, opener)}
          />
        )}
      </div>
      {changes.length > 0 && (
        <p className="culmen-plan-review__changes">{describePlanStep(step, t, locale)}</p>
      )}
      {changes.includes("reworded") && (
        <p className="culmen-plan-review__before">
          {t("planReview.before", { label: step.before!.label })}
        </p>
      )}
      <Threads
        items={comments}
        drafts={drafts}
        handlers={handlers}
        isDraftHere={({ stepId }) => stepId === id}
      />
    </li>
  );
}

const SteadyStep = memo(
  Step,
  (before, after) =>
    before.drafts === after.drafts &&
    before.handlers === after.handlers &&
    before.onComment === after.onComment &&
    keepEqual(before.step, after.step) === before.step &&
    keepEqual(before.comments, after.comments) === before.comments,
);

export function PlanStep(props: PlanStepProps) {
  return <SteadyStep {...props} />;
}
