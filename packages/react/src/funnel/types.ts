import type { ComponentPropsWithRef } from "react";

export interface FunnelStep {
  label: string;
  value: number;
}

export interface FunnelProps extends Omit<ComponentPropsWithRef<"ol">, "children" | "aria-label"> {
  "aria-label": string;
  steps: readonly FunnelStep[];
  format?: Intl.NumberFormatOptions | undefined;
}
