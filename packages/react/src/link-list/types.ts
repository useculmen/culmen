import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/link-list";
import type { ComponentPropsWithRef } from "react";

type LinkListSpecProps = SpecProps<typeof spec>;

export interface LinkListRootProps
  extends LinkListSpecProps, Omit<ComponentPropsWithRef<"ul">, keyof LinkListSpecProps> {}

export interface LinkListItemProps extends ComponentPropsWithRef<"a"> {
  href: string;
  current?: boolean | undefined;
}
