import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/segmented-bar";
import type { ComponentPropsWithRef } from "react";

type SegmentedBarSpecProps = SpecProps<typeof spec>;

export type SegmentedBarSize = NonNullable<SegmentedBarSpecProps["size"]>;

export interface SegmentedBarSegment {
  label: string;
  value: number;
}

export interface SegmentedBarProps
  extends
    SegmentedBarSpecProps,
    Omit<ComponentPropsWithRef<"figure">, keyof SegmentedBarSpecProps | "children" | "aria-label"> {
  "aria-label": string;
  segments: readonly SegmentedBarSegment[];
  max?: number | undefined;
  remainderLabel?: string | undefined;
  format?: Intl.NumberFormatOptions | undefined;
}
