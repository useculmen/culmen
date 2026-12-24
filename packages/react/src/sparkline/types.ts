import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/sparkline";
import type { ComponentPropsWithRef } from "react";

type SparklineSpecProps = SpecProps<typeof spec>;

export type SparklineTone = NonNullable<SparklineSpecProps["tone"]>;

interface SparklineBaseProps
  extends
    SparklineSpecProps,
    Omit<
      ComponentPropsWithRef<"svg">,
      | keyof SparklineSpecProps
      | "values"
      | "children"
      | "role"
      | "aria-label"
      | "aria-hidden"
      | "viewBox"
    > {
  values: readonly (number | null)[];
}

export type SparklineProps = SparklineBaseProps &
  ({ label: string; decorative?: never } | { decorative: true; label?: never });
