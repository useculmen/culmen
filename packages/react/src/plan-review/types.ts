import type { ChangeDetails, PlanAnswer, PlanComment, PlanVersion, SpecProps } from "@culmen/core";
import type { ApprovalDecision, ApprovalOption } from "@culmen/core/engines/runs";
import type spec from "@culmen/core/specs/plan-review";
import type { ComponentPropsWithRef } from "react";
import type { AddHandler, SettleHandler } from "../annotations/types.ts";

type PlanReviewSpecProps = SpecProps<typeof spec>;

export interface NewPlanComment {
  body: string;
  version: number;
  stepId?: string;
}

export type PlanAnswerReason = `${ApprovalDecision}-press`;

export interface PlanReviewProps
  extends
    PlanReviewSpecProps,
    Omit<ComponentPropsWithRef<"section">, keyof PlanReviewSpecProps | "title" | "children"> {
  title: string;
  versions: readonly PlanVersion[];
  comments?: readonly PlanComment[] | undefined;
  options?: readonly ApprovalOption[] | undefined;
  decision?: ApprovalDecision | undefined;
  seen?: number | undefined;
  shown?: number | undefined;
  defaultShown?: number | undefined;
  onShownChange?: ((version: number, details: ChangeDetails<"trigger-press">) => void) | undefined;
  onAnswer?: ((answer: PlanAnswer, details: ChangeDetails<PlanAnswerReason>) => void) | undefined;
  onAdd?: AddHandler<NewPlanComment> | undefined;
  onResolve?: SettleHandler | undefined;
  onReopen?: SettleHandler | undefined;
  onRetry?: (() => void) | undefined;
}
