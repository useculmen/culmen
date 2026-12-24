import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button-link";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";

type ButtonLinkSpecProps = SpecProps<typeof spec>;

export interface ButtonLinkProps
  extends
    ButtonLinkSpecProps,
    Omit<ComponentPropsWithRef<"a">, keyof ButtonLinkSpecProps | "children"> {
  href: string;
  startIcon?: IconSource;
  endIcon?: IconSource;
  children: ReactNode;
}
