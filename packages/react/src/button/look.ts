import { classes } from "../classes.ts";
import type { ButtonLook } from "./types.ts";

type Given<T> = { [K in keyof T]: T[K] | undefined };

export const buttonLook = ({
  variant = "solid",
  danger = false,
  size = "md",
  className,
}: Given<ButtonLook & { className?: string }>) => ({
  className: classes("culmen-button", className),
  "data-variant": variant,
  "data-danger": danger ? "" : undefined,
  "data-size": size,
});
