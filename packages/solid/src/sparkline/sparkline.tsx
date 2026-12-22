import { createMemo, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import { sparklinePaths, sparklineSize } from "@culmen/core/sparkline";
import type spec from "@culmen/core/specs/sparkline";

type SparklineSpecProps = SpecProps<typeof spec>;

export type SparklineTone = NonNullable<SparklineSpecProps["tone"]>;

interface SparklineBaseProps
  extends
    SparklineSpecProps,
    Omit<
      JSX.SvgSVGAttributes<SVGSVGElement>,
      keyof SparklineSpecProps | "children" | "role" | "aria-label" | "aria-hidden" | "viewBox"
    > {
  values: readonly (number | null)[];
}

export type SparklineProps = SparklineBaseProps &
  ({ label: string; decorative?: never } | { decorative: true; label?: never });

export function Sparkline(props: SparklineProps) {
  const merged = merge({ tone: "accent", area: false } as const, props);
  const rest = omit(merged, "tone", "area", "values", "label", "decorative", "class");
  const paths = createMemo(() => sparklinePaths(merged.values));
  return (
    <svg
      {...rest}
      class={["culmen-sparkline", merged.class]}
      viewBox={`0 0 ${sparklineSize.width} ${sparklineSize.height}`}
      preserveAspectRatio="none"
      role={merged.label === undefined ? undefined : "img"}
      aria-label={merged.label}
      aria-hidden={merged.label === undefined ? "true" : undefined}
      data-tone={merged.tone}
      data-area={merged.area ? "" : undefined}
    >
      <path class="culmen-sparkline__area" d={paths().area} />
      <path class="culmen-sparkline__line" d={paths().line} />
      <path class="culmen-sparkline__end" d={paths().end} />
    </svg>
  );
}
