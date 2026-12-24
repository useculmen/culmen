"use client";

import {
  comparePlans,
  describePlanChanges,
  describePlanStatus,
  keepEqual,
  planBefore,
  planReviewMessages,
  showPlan,
  type PlanComment,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { useDrafts, useThreadHandlers } from "../annotations/drafts.ts";
import { Threads } from "../annotations/threads.tsx";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import { PlanAnswerForm } from "./plan-answer.tsx";
import { CommentButton, PlanStep, type PlanTarget } from "./plan-step.tsx";
import type { PlanReviewProps } from "./types.ts";

const noComments: readonly PlanComment[] = [];

const isSameStep = (target: object, { stepId }: PlanTarget) =>
  ("stepId" in target ? target.stepId : undefined) === stepId;

const labelOf = ({ stepId, label }: PlanTarget) => (stepId === undefined ? undefined : label);

const speech = () => ({});

export function PlanReview({
  status = "open",
  title,
  versions,
  comments = noComments,
  options,
  decision,
  seen,
  shown: given,
  defaultShown,
  onShownChange,
  onAnswer,
  onAdd,
  onResolve,
  onReopen,
  onRetry,
  className,
  ...rest
}: PlanReviewProps) {
  const { t, locale } = useMessages(planReviewMessages);
  const id = useId();
  const statusLine = useSpeaker<HTMLParagraphElement>(speech);
  const newerLine = useSpeaker<HTMLDivElement>(speech);
  const summary = useRef<HTMLParagraphElement>(null);

  const newest = versions.reduce((last, { version }) => Math.max(last, version), 0);
  const [own, setOwn] = useState(defaultShown ?? newest);
  const first = own || (defaultShown ?? newest);
  if (first !== own) setOwn(first);
  const shown = given ?? first;
  const isBehind = newest > shown;
  const canRetry = status === "failed" && onRetry !== undefined;

  const [lastPlan, setLastPlan] = useState(() => showPlan(undefined, versions, shown));
  const plan = keepEqual(lastPlan, showPlan(lastPlan, versions, shown));
  if (plan !== lastPlan) setLastPlan(plan);
  const before = useMemo(() => planBefore(plan, versions, seen), [plan, versions, seen]);
  const steps = useMemo(() => comparePlans(before?.steps, plan.steps), [before, plan]);
  const stepIds = new Set(steps.map((step) => step.id));
  const isWhole = ({ stepId }: { stepId?: string }) => stepId === undefined || !stepIds.has(stepId);

  const drafts = useDrafts<PlanTarget>(comments, isSameStep);
  const handlers = useThreadHandlers<PlanTarget & { body: string }>({
    onAdd:
      onAdd &&
      (({ body, version, stepId }, details) =>
        onAdd({ body, version, ...(stepId !== undefined && { stepId }) }, details)),
    onResolve,
    onReopen,
  });
  const latestShown = useRef(shown);
  useLayoutEffect(() => {
    latestShown.current = shown;
  }, [shown]);
  const comment = useCallback(
    (about: Omit<PlanTarget, "version">, opener: HTMLElement) =>
      drafts.open({ ...about, version: latestShown.current }, opener),
    [drafts],
  );
  const ready = comments
    .filter(({ resolved, saving }) => !resolved && !saving)
    .map((entry) => entry.id);

  const showNewest = (event: MouseEvent) => {
    const details = changeFrom("trigger-press", event.nativeEvent);
    onShownChange?.(newest, details);
    if (details.canceled) return;
    setOwn(newest);
    summary.current!.focus();
  };

  return (
    <section
      {...rest}
      className={classes("culmen-plan-review", className)}
      aria-labelledby={`${id}-title`}
      data-status={status}
    >
      <div className="culmen-plan-review__header">
        <p className="culmen-plan-review__title" id={`${id}-title`}>
          {title}
        </p>
        {shown > 0 && (
          <span className="culmen-plan-review__version">
            {t("planReview.version", { version: shown })}
          </span>
        )}
      </div>
      <p className="culmen-plan-review__status" role="status" tabIndex={-1} ref={statusLine}>
        {describePlanStatus(status, decision, t)}
      </p>
      {canRetry && (
        <Button
          className="culmen-plan-review__retry"
          variant="outline"
          size="sm"
          onClick={() => {
            statusLine.current!.focus();
            onRetry();
          }}
        >
          {t("planReview.retry")}
        </Button>
      )}
      <div
        className="culmen-plan-review__newer"
        role="status"
        data-shown={isBehind ? "" : undefined}
        ref={newerLine}
      >
        {isBehind && (
          <>
            <p className="culmen-plan-review__notice" id={`${id}-newer`}>
              {t("planReview.newer", { version: newest })}
            </p>
            <Button
              className="culmen-plan-review__show"
              variant="outline"
              size="sm"
              onClick={showNewest}
            >
              {t("planReview.show", { version: newest })}
            </Button>
          </>
        )}
      </div>
      <p className="culmen-plan-review__summary" tabIndex={-1} ref={summary}>
        {before && describePlanChanges(steps, before.version, t, locale)}
      </p>
      <ol className="culmen-plan-review__steps">
        {steps.map((step) => (
          <PlanStep
            key={step.id}
            step={step}
            comments={comments.filter(({ stepId }) => stepId === step.id)}
            drafts={drafts}
            handlers={handlers}
            onComment={comment}
          />
        ))}
      </ol>
      <div className="culmen-plan-review__whole">
        <div className="culmen-plan-review__row">
          <span className="culmen-plan-review__label">{t("planReview.whole")}</span>
          {onAdd && (
            <CommentButton
              label={t("planReview.commentOnPlan")}
              onPress={(opener) => comment({}, opener)}
            />
          )}
        </div>
        <Threads
          items={comments.filter(isWhole)}
          drafts={drafts}
          handlers={handlers}
          isDraftHere={isWhole}
          quoteOf={labelOf}
        />
      </div>
      <PlanAnswerForm
        id={id}
        status={status}
        canRetry={canRetry}
        version={shown}
        options={options}
        ready={ready}
        isBehind={isBehind}
        isEmpty={newest === 0}
        drafts={drafts}
        statusLine={statusLine}
        onAnswer={onAnswer}
      />
    </section>
  );
}
