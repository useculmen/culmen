import type { ComponentPropsWithRef } from "react";

export interface HeatmapProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  caption: string;
  data: readonly Readonly<Record<string, unknown>>[];
  x: string;
  y: string;
  value: string;
  xLabel?: string | undefined;
  yLabel?: string | undefined;
  format?: Intl.NumberFormatOptions | undefined;
  min?: number | undefined;
  max?: number | undefined;
}
