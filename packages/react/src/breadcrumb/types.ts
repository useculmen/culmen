import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/breadcrumb";
import type { ComponentPropsWithRef, ReactNode } from "react";

type BreadcrumbSpecProps = SpecProps<typeof spec>;

export type BreadcrumbSeparator = NonNullable<BreadcrumbSpecProps["separator"]>;

export interface BreadcrumbRootProps
  extends BreadcrumbSpecProps, Omit<ComponentPropsWithRef<"nav">, keyof BreadcrumbSpecProps> {}

export interface BreadcrumbItemProps extends Omit<ComponentPropsWithRef<"a">, "aria-current"> {
  current?: boolean | undefined;
  switcher?: ReactNode;
}
