import type { ComponentPropsWithRef } from "react";

export interface QrCodeProps extends Omit<
  ComponentPropsWithRef<"svg">,
  "children" | "role" | "aria-label" | "aria-hidden" | "viewBox"
> {
  value: string;
  label: string;
  logo?: string | undefined;
}
