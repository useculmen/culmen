import type { ChangeDetails, ComparedResponse } from "@culmen/core";
import type { ComponentPropsWithRef, ReactNode } from "react";

export interface ResponseCompareProps<
  Response extends ComparedResponse = ComparedResponse,
> extends Omit<ComponentPropsWithRef<"div">, "role" | "children"> {
  "aria-label": string;
  responses: readonly Response[];
  children: (response: Response) => ReactNode;
  primary?: string | null | undefined;
  onPrimaryChange?: ((primary: string | null, details: ChangeDetails) => void) | undefined;
}
