import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/checkpoint";
import type { ComponentPropsWithRef } from "react";

type CheckpointSpecProps = SpecProps<typeof spec>;

export interface CheckpointProps
  extends
    CheckpointSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof CheckpointSpecProps | "children"> {
  label: string;
  time?: string | undefined;
  restoreLabel?: string | undefined;
  onRestore: () => void;
}
