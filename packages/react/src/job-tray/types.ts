import type { SpecProps } from "@culmen/core";
import type { Operator } from "@culmen/core/engines/bridge";
import type { Job, JobList } from "@culmen/core/engines/jobs";
import type spec from "@culmen/core/specs/job-tray";
import type { ComponentPropsWithRef, ReactNode } from "react";
import type { HeadingLevel } from "../heading/types.ts";
import type { PopoverRootProps, PopoverTriggerProps } from "../popover/types.ts";

type JobTraySpecProps = SpecProps<typeof spec>;

export interface JobSourceProps extends JobTraySpecProps {
  list?: JobList | undefined;
  jobs?: readonly Job[] | undefined;
  onCancel?: ((id: string) => void) | undefined;
  onRetry?: ((id: string) => void) | undefined;
  onDismiss?: ((id: string) => void) | undefined;
  onClear?: (() => void) | undefined;
  label?: string | undefined;
  empty?: ReactNode;
  headingLevel?: HeadingLevel | undefined;
  operator?: Operator | undefined;
  actionNoun?: string | undefined;
}

export interface JobTrayProps
  extends
    JobSourceProps,
    Pick<PopoverRootProps, "open" | "defaultOpen" | "onOpenChange">,
    Omit<PopoverTriggerProps, keyof JobSourceProps | "children" | "render"> {}

export interface JobTrayListProps
  extends
    JobSourceProps,
    Omit<ComponentPropsWithRef<"section">, keyof JobSourceProps | "children"> {}
