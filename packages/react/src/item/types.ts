import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/item";
import type { ComponentPropsWithRef, ReactNode } from "react";

type ItemSpecProps = SpecProps<typeof spec>;

export type ItemVariant = NonNullable<ItemSpecProps["variant"]>;

export type ItemPartProps = ComponentPropsWithRef<"div">;

export interface ItemRootProps extends ItemSpecProps, Omit<ItemPartProps, keyof ItemSpecProps> {}

export type ItemDescriptionProps = ComponentPropsWithRef<"p">;

export interface ItemProps extends Omit<ItemRootProps, "title" | "children"> {
  title: ReactNode;
  description?: ReactNode;
  media?: ReactNode;
  actions?: ReactNode;
}
