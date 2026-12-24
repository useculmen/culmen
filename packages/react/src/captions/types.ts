import type { ChatMessage } from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export interface CaptionsProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  messages: readonly ChatMessage[];
}
