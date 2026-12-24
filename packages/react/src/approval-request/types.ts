import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/approval-request";
import type { ComponentPropsWithRef } from "react";

type ApprovalRequestSpecProps = SpecProps<typeof spec>;

export type ApprovalRisk = NonNullable<ApprovalRequestSpecProps["risk"]>;

export type ApprovalTargetStatus = NonNullable<ApprovalRequestSpecProps["targetStatus"]>;

export interface ApprovalRequestProps
  extends
    ApprovalRequestSpecProps,
    Omit<ComponentPropsWithRef<"section">, keyof ApprovalRequestSpecProps | "title"> {
  title: string;
  action?: string | undefined;
  actionLanguage?: string | undefined;
  approveLabel?: string | undefined;
  denyLabel?: string | undefined;
  undoLabel?: string | undefined;
  outsideContent?: readonly string[] | undefined;
  targetLabel?: string | undefined;
  reviseLabel?: string | undefined;
  alwaysAllowLabel?: string | undefined;
  neverAllowLabel?: string | undefined;
  rule?: string | undefined;
  onApprove: (action: string | undefined) => void;
  onDeny: () => void;
  onRevise?: (() => void) | undefined;
  onAlwaysAllow?: (() => void) | undefined;
  onNeverAllow?: (() => void) | undefined;
}
