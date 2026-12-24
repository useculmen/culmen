import type { ComponentPropsWithRef } from "react";

export interface TypingIndicatorProps extends Omit<ComponentPropsWithRef<"div">, "children"> {
  names: readonly string[];
}
