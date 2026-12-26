import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { ChartRange, ChartRow, ChartSeries, ChartTarget } from "@culmen/core/chart";
import type spec from "@culmen/core/specs/chart";
import type { ComponentPropsWithRef } from "react";

type ChartSpecProps = SpecProps<typeof spec>;

export type ChartKind = NonNullable<ChartSpecProps["kind"]>;

export interface ChartPress {
  index: number;
  row: ChartRow;
  series: string;
}

export interface ChartProps
  extends ChartSpecProps, Omit<ComponentPropsWithRef<"figure">, keyof ChartSpecProps | "children"> {
  "aria-label": string;
  data: readonly ChartRow[];
  x: string;
  series: readonly ChartSeries[];
  bubble?: string | undefined;
  bubbleLabel?: string | undefined;
  total?: string | undefined;
  targets?: readonly ChartTarget[] | undefined;
  onPointPress?: ((point: ChartPress, details: ChangeDetails) => void) | undefined;
  xLabel?: string | undefined;
  format?: ((value: number) => string) | undefined;
  zoomable?: boolean | undefined;
  range?: ChartRange | null | undefined;
  defaultRange?: ChartRange | null | undefined;
  onRangeChange?: ((range: ChartRange | null, details: ChangeDetails) => void) | undefined;
  savable?: boolean | undefined;
  fileName?: string | undefined;
  dataLabel?: string | undefined;
  className?: string | undefined;
}
