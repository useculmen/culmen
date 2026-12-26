import type { ChartRow } from "@culmen/core/chart";
import type { ComponentPropsWithRef } from "react";

export interface SankeyProps extends Omit<ComponentPropsWithRef<"figure">, "children"> {
  "aria-label": string;
  data: readonly ChartRow[];
  source: string;
  target: string;
  value: string;
  sourceLabel?: string | undefined;
  targetLabel?: string | undefined;
  valueLabel?: string | undefined;
  format?: ((value: number) => string) | undefined;
  savable?: boolean | undefined;
  fileName?: string | undefined;
  dataLabel?: string | undefined;
  className?: string | undefined;
}
