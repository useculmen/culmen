import type { ChangeDetails } from "@culmen/core";
import type { StagedChange } from "@culmen/core/engines/operate";
import type { ComponentPropsWithRef } from "react";

export interface ChangeReviewProps extends Omit<
  ComponentPropsWithRef<"section">,
  "children" | "title"
> {
  changes: readonly StagedChange[];
  title?: string | undefined;
  format?: ((value: unknown, change: StagedChange) => string) | undefined;
  onKeep: (ids: readonly string[], details: ChangeDetails) => void;
  onUndo: (ids: readonly string[], details: ChangeDetails) => void;
}
