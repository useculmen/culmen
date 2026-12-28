import type { ChangeDetails, LogLine, SpecProps } from "@culmen/core";
import type { GridFilter } from "@culmen/core/filter";
import type spec from "@culmen/core/specs/log-viewer";
import type { ComponentPropsWithRef, ReactNode } from "react";

type LogViewerSpecProps = SpecProps<typeof spec>;

export interface LogViewerProps
  extends LogViewerSpecProps, Omit<ComponentPropsWithRef<"div">, "aria-label" | "children"> {
  "aria-label": string;
  lines: readonly LogLine[];
  query?: string | undefined;
  defaultQuery?: string | undefined;
  onQueryChange?: ((query: string, details: ChangeDetails) => void) | undefined;
  filters?: readonly GridFilter[] | undefined;
  defaultFilters?: readonly GridFilter[] | undefined;
  onFiltersChange?: ((filters: GridFilter[], details: ChangeDetails) => void) | undefined;
  matchesOnly?: boolean | undefined;
  defaultMatchesOnly?: boolean | undefined;
  onMatchesOnlyChange?: ((matchesOnly: boolean, details: ChangeDetails) => void) | undefined;
  following?: boolean | undefined;
  defaultFollowing?: boolean | undefined;
  onFollowingChange?: ((following: boolean, details: ChangeDetails) => void) | undefined;
  timeZone?: string | undefined;
  actions?: ReactNode;
  onStartReached?: (() => void) | undefined;
}
