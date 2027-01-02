import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/reasoning";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { DisclosureProps } from "../disclosure.ts";

type ReasoningSpecProps = SpecProps<typeof spec>;

export interface ReasoningProps
  extends
    ReasoningSpecProps,
    DisclosureProps,
    Omit<
      ComponentPropsWithRef<"details">,
      keyof ReasoningSpecProps | keyof DisclosureProps | "children"
    > {
  duration?: number | undefined;
  label?: string | undefined;
  children: ReactNode;
}
