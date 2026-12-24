import type { AgentPosition } from "@culmen/core/engines/bridge";
import type { ComponentPropsWithRef } from "react";

export interface AgentPresenceProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  agents: readonly AgentPosition[];
}
