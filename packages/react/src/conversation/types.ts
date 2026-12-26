import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { RunConnection } from "@culmen/core/engines/runs";
import type spec from "@culmen/core/specs/conversation";
import type { ComponentPropsWithRef } from "react";

type ConversationSpecProps = SpecProps<typeof spec>;

export interface ConversationProps
  extends ConversationSpecProps, Omit<ComponentPropsWithRef<"div">, "role"> {
  "aria-label": string;
  jumpLabel?: string | undefined;
  connection?: RunConnection | undefined;
  onQuote?: ((text: string, details: ChangeDetails) => void) | undefined;
  quoteLabel?: string | undefined;
}
