import type { MeterRootProps } from "../meter/types.ts";

export interface UsageBudgetProps extends Omit<
  MeterRootProps,
  "children" | "value" | "min" | "max" | "format" | "getValueLabel" | "locale" | "tone" | "shape"
> {
  label: string;
  used: number;
  limit: number;
  warnAt?: number | undefined;
  format?: Intl.NumberFormatOptions | undefined;
}
