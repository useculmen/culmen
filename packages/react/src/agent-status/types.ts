import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/agent-status";
import type { ComponentPropsWithRef } from "react";

type AgentStatusSpecProps = SpecProps<typeof spec>;

export interface AgentStatusProps
  extends
    AgentStatusSpecProps,
    Omit<ComponentPropsWithRef<"span">, keyof AgentStatusSpecProps | "children"> {
  label?: string | undefined;
}
