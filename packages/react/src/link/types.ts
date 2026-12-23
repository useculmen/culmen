import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/link";
import type { ComponentPropsWithRef } from "react";

type LinkSpecProps = SpecProps<typeof spec>;

export interface LinkProps
  extends LinkSpecProps, Omit<ComponentPropsWithRef<"a">, keyof LinkSpecProps> {
  href: string;
}
