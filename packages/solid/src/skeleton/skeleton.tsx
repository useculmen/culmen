import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/skeleton";

type SkeletonSpecProps = SpecProps<typeof spec>;

export type SkeletonShape = NonNullable<SkeletonSpecProps["shape"]>;

export interface SkeletonProps
  extends SkeletonSpecProps, Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof SkeletonSpecProps> {}

export function Skeleton(props: SkeletonProps) {
  const merged = merge({ shape: "rectangle" } as const, props);
  const rest = omit(merged, "shape", "class");
  return (
    <div
      {...rest}
      class={["culmen-skeleton", merged.class]}
      data-shape={merged.shape}
      aria-hidden="true"
    />
  );
}
