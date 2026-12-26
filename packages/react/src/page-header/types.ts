import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/page-header";
import type { ComponentPropsWithRef, ReactNode } from "react";

type PageHeaderSpecProps = SpecProps<typeof spec>;

export interface PageHeaderProps
  extends
    PageHeaderSpecProps,
    Omit<ComponentPropsWithRef<"header">, "title" | "children" | keyof PageHeaderSpecProps> {
  title: string;
  description?: ReactNode;
  status?: ReactNode;
  breadcrumb?: ReactNode;
  start?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  documentTitle?: string | undefined;
}
