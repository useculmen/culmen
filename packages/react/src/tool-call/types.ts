import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tool-call";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { DisclosureProps } from "../disclosure.ts";

type ToolCallSpecProps = SpecProps<typeof spec>;

export type ToolCallStatusName = NonNullable<ToolCallSpecProps["status"]>;

export interface ToolCallProps
  extends
    ToolCallSpecProps,
    DisclosureProps,
    Omit<
      ComponentPropsWithRef<"details">,
      keyof ToolCallSpecProps | keyof DisclosureProps | "children"
    > {
  tool: string;
  statusLabel?: string | undefined;
  children?: ReactNode;
}
