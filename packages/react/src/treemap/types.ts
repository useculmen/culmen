import type { ChangeDetails } from "@culmen/core";
import type { ChartRow } from "@culmen/core/chart";
import type { ComponentPropsWithRef } from "react";

export interface TreemapPress {
  index: number;
  row: ChartRow;
}

export interface TreemapProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  "aria-label": string;
  data: readonly ChartRow[];
  x: string;
  value: string;
  group?: string | undefined;
  xLabel?: string | undefined;
  valueLabel?: string | undefined;
  groupLabel?: string | undefined;
  format?: ((value: number) => string) | undefined;
  onCellPress?: ((cell: TreemapPress, details: ChangeDetails) => void) | undefined;
  savable?: boolean | undefined;
  fileName?: string | undefined;
  dataLabel?: string | undefined;
  className?: string | undefined;
}
