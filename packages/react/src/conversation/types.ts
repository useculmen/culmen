import type { SpecProps } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import type spec from "@culmen/core/specs/conversation";
import type { ComponentPropsWithRef } from "react";

export interface ConversationProps
  extends SpecProps<typeof spec>, Omit<ComponentPropsWithRef<"div">, "role"> {
  "aria-label": string;
  jumpLabel?: string | undefined;
  connection?: RunConnection | undefined;
}
