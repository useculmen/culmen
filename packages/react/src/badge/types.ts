import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/badge";
import type { ComponentPropsWithRef } from "react";

type BadgeSpecProps = SpecProps<typeof spec>;

export type BadgeTone = NonNullable<BadgeSpecProps["tone"]>;

export interface BadgeProps
  extends BadgeSpecProps, Omit<ComponentPropsWithRef<"span">, keyof BadgeSpecProps> {}
