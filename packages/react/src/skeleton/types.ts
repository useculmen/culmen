import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/skeleton";
import type { ComponentPropsWithRef } from "react";

type SkeletonSpecProps = SpecProps<typeof spec>;

export type SkeletonShape = NonNullable<SkeletonSpecProps["shape"]>;

export interface SkeletonProps
  extends SkeletonSpecProps, Omit<ComponentPropsWithRef<"div">, keyof SkeletonSpecProps> {}
