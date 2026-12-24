import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/heading";
import type { ComponentPropsWithRef } from "react";

type HeadingSpecProps = SpecProps<typeof spec>;

export type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface HeadingProps
  extends HeadingSpecProps, Omit<ComponentPropsWithRef<"h2">, keyof HeadingSpecProps> {
  level?: HeadingLevel;
}
