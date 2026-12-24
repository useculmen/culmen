import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/separator";
import type { ComponentPropsWithRef } from "react";

type SeparatorSpecProps = SpecProps<typeof spec>;

export type SeparatorOrientation = NonNullable<SeparatorSpecProps["orientation"]>;

export interface SeparatorProps
  extends
    SeparatorSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof SeparatorSpecProps | "children"> {
  decorative?: boolean;
}
