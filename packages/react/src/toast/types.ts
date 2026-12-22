import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/toast";
import type { ToastRegionProps } from "@ui-sdk/react/toast";
import type { Classed } from "../classes.ts";

export type { Toaster as ToastQueue, ToastOptions, ToastType } from "@ui-sdk/react/toast";

type ToastSpecProps = SpecProps<typeof spec>;

export type ToasterSide = NonNullable<ToastSpecProps["side"]>;
export type ToasterAlign = NonNullable<ToastSpecProps["align"]>;

export interface ToasterProps
  extends
    Pick<ToastSpecProps, "side" | "align">,
    Classed<Omit<ToastRegionProps, "children" | "side" | "align">> {
  closeLabel?: string;
}
