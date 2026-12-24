import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/description-list";
import type { ComponentPropsWithRef, ReactNode } from "react";

type DescriptionListSpecProps = SpecProps<typeof spec>;

export type DescriptionListLayout = NonNullable<DescriptionListSpecProps["layout"]>;

export interface DescriptionListRootProps
  extends
    DescriptionListSpecProps,
    Omit<ComponentPropsWithRef<"dl">, keyof DescriptionListSpecProps> {}

export interface DescriptionListItemProps extends ComponentPropsWithRef<"div"> {
  term: ReactNode;
}

export interface DescriptionListEntry {
  term: ReactNode;
  details: ReactNode;
}

export interface DescriptionListProps extends Omit<DescriptionListRootProps, "children"> {
  items: readonly DescriptionListEntry[];
}
