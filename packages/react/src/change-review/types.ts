import type { ChangeDetails } from "@culmen/core";
import type { ChangeText, StagedChange, StagedChanges } from "@culmen/core/engines/operate";
import type { ComponentPropsWithRef } from "react";

export interface ReviewProps extends Omit<ComponentPropsWithRef<"section">, "children" | "title"> {
  title?: string | undefined;
  format?: ChangeText | undefined;
}

export interface GivenChanges {
  changes: readonly StagedChange[];
  onKeep: (ids: readonly string[], details: ChangeDetails) => void;
  onUndo: (ids: readonly string[], details: ChangeDetails) => void;
  staged?: undefined;
}

export interface FollowedChanges {
  staged: StagedChanges;
  changes?: undefined;
  onKeep?: undefined;
  onUndo?: undefined;
}

export type ChangeReviewProps = ReviewProps & (GivenChanges | FollowedChanges);
