import type { SpecProps } from "@culmen/core";
import type { DashboardChangeDetails, DashboardTile } from "@culmen/core/engines/dashboard";
import type spec from "@culmen/core/specs/dashboard-grid";
import type { ComponentProps, ReactNode } from "react";

export type { DashboardChangeDetails, DashboardTile };

type DashboardGridSpecProps = SpecProps<typeof spec>;

export interface DashboardGridProps<T extends DashboardTile>
  extends
    DashboardGridSpecProps,
    Omit<ComponentProps<"div">, "children" | keyof DashboardGridSpecProps> {
  tiles?: readonly T[] | undefined;
  defaultTiles?: readonly T[] | undefined;
  onTilesChange?: ((tiles: readonly T[], details: DashboardChangeDetails<T>) => void) | undefined;
  columns?: number | undefined;
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  children?: ((tile: T) => ReactNode) | undefined;
}
