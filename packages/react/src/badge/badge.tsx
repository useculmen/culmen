import { classes } from "../classes.ts";
import type { BadgeProps } from "./types.ts";

export function Badge({ tone = "neutral", className, ...rest }: BadgeProps) {
  return <span {...rest} className={classes("culmen-badge", className)} data-tone={tone} />;
}
