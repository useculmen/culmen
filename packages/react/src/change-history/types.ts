import type { ChangeDetails, LoadStatus, SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type { Field } from "@culmen/core/engines/form";
import type { HistoryEntry, RestoreAnswer } from "@culmen/core/engines/history";
import type spec from "@culmen/core/specs/change-history";
import type { LoadStateProps } from "../load-state/types.ts";

type ChangeHistorySpecProps = SpecProps<typeof spec>;

export type ChangeHistoryGrouping = NonNullable<ChangeHistorySpecProps["groupBy"]>;

export interface ChangeHistoryProps
  extends
    ChangeHistorySpecProps,
    Omit<
      LoadStateProps,
      "status" | "empty" | "filtered" | "emptyState" | "placeholder" | "onClear" | "children"
    > {
  entries: readonly HistoryEntry[];
  fields?: readonly Field[] | undefined;
  timeZone?: string | undefined;
  status?: LoadStatus | undefined;
  hasMore?: boolean | undefined;
  onLoadMore?: (() => void) | undefined;
  expanded?: readonly string[];
  defaultExpanded?: readonly string[];
  onExpandedChange?: (expanded: readonly string[], details: ChangeDetails<"trigger-press">) => void;
  onRestore?: ((id: string, details: ChangeDetails<"restore-press">) => RestoreAnswer) | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}
