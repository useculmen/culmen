import type { ChangeDetails, PermissionDecision, PermissionRule } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface PermissionRulesProps extends Omit<
  ComponentPropsWithRef<"section">,
  "title" | "children"
> {
  items: readonly PermissionRule[];
  title?: string | undefined;
  onDecisionChange?:
    | ((id: string, decision: PermissionDecision, details: ChangeDetails<"item-press">) => void)
    | undefined;
  onRemove?: ((id: string, details: ChangeDetails<"remove-press">) => void) | undefined;
}
