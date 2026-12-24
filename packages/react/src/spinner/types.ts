import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/spinner";
import type { ComponentPropsWithRef } from "react";

type SpinnerSpecProps = SpecProps<typeof spec>;

export type SpinnerSize = NonNullable<SpinnerSpecProps["size"]>;

export interface SpinnerProps
  extends
    SpinnerSpecProps,
    Omit<ComponentPropsWithRef<"span">, keyof SpinnerSpecProps | "children"> {
  label: string;
}
