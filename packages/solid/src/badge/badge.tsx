import { merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/badge";

type BadgeSpecProps = SpecProps<typeof spec>;

export type BadgeVariant = NonNullable<BadgeSpecProps["variant"]>;

export interface BadgeProps
  extends BadgeSpecProps, Omit<JSX.HTMLAttributes<HTMLSpanElement>, keyof BadgeSpecProps> {}

export function Badge(props: BadgeProps) {
  const merged = merge({ variant: "neutral" } as const, props);
  const rest = omit(merged, "variant", "class");
  return <span {...rest} class={["culmen-badge", merged.class]} data-variant={merged.variant} />;
}
