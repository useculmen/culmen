import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/split-view";
import type { ComponentPropsWithRef } from "react";

type SplitViewSpecProps = SpecProps<typeof spec>;

export interface SplitViewRootProps
  extends SplitViewSpecProps, Omit<ComponentPropsWithRef<"div">, keyof SplitViewSpecProps> {}

export type SplitViewPaneProps = ComponentPropsWithRef<"div">;
