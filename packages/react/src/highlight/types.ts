import type { Passage } from "@culmen/core";
import type { ComponentProps } from "react";

export interface HighlightProps extends Omit<ComponentProps<"span">, "children"> {
  text: string;
  query?: string | readonly string[] | undefined;
  passages?: readonly Passage[] | undefined;
}
