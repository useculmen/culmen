import type { ComponentPropsWithRef, ReactNode } from "react";

export interface AudioClipProps extends Omit<ComponentPropsWithRef<"div">, "role" | "children"> {
  "aria-label": string;
  src: string;
  duration?: number | undefined;
  peaks?: readonly number[] | undefined;
  transcript?: ReactNode;
}
