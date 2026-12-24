"use client";

import { sparklinePaths, sparklineSize } from "@culmen/core/sparkline";
import { useMemo } from "react";
import { classes } from "../classes.ts";
import type { SparklineProps } from "./types.ts";

export function Sparkline({
  tone = "accent",
  area = false,
  values,
  label,
  decorative: _decorative,
  className,
  ...rest
}: SparklineProps) {
  const paths = useMemo(() => sparklinePaths(values), [values]);
  return (
    <svg
      {...rest}
      className={classes("culmen-sparkline", className)}
      viewBox={`0 0 ${sparklineSize.width} ${sparklineSize.height}`}
      preserveAspectRatio="none"
      role={label === undefined ? undefined : "img"}
      aria-label={label}
      aria-hidden={label === undefined ? "true" : undefined}
      data-tone={tone}
      data-area={area ? "" : undefined}
    >
      <path className="culmen-sparkline__area" d={paths.area} />
      <path className="culmen-sparkline__line" d={paths.line} />
      <path className="culmen-sparkline__end" d={paths.end} />
    </svg>
  );
}
