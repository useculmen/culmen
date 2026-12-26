import type { ChangeDetails, SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/drawer";
import type { IconSource } from "@culmen/icons";
import type {
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerProps,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import type { ComponentProps, ComponentPropsWithRef } from "react";
import type { ButtonPart } from "../button/types.ts";
import type { Classed } from "../classes.ts";
import type { MenuAction } from "../menu/types.ts";

type DrawerSpecProps = SpecProps<typeof spec>;

export type DrawerSide = NonNullable<DrawerSpecProps["side"]>;

export type DrawerSize = NonNullable<DrawerSpecProps["size"]>;

export type DrawerRootProps = DrawerSpecProps &
  Omit<DrawerProps, "side"> & {
    expanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (expanded: boolean, details: ChangeDetails) => void;
  };

export interface DrawerAction extends MenuAction {
  icon: IconSource;
}

export interface DrawerHeaderProps extends ComponentPropsWithRef<"div"> {
  actions?: readonly DrawerAction[];
  expandable?: boolean;
  closeLabel?: string;
}

export type DrawerFooterProps = ComponentPropsWithRef<"div">;

export type DrawerContentProps = Classed<ComponentProps<typeof DrawerContent>>;

export type DrawerHandleProps = Classed<ComponentProps<typeof DrawerHandle>>;

export type DrawerTriggerProps = ButtonPart<ComponentProps<typeof DrawerTrigger>>;

export type DrawerCloseProps = ButtonPart<ComponentProps<typeof DrawerClose>>;

type DrawerTitleProps = ComponentProps<typeof DrawerTitle>;

export interface DrawerTextProps extends Omit<
  DrawerTitleProps,
  "className" | "render" | "children"
> {
  className?: string | undefined;
  children: DrawerTitleProps["children"];
}

export type DrawerBodyProps = ComponentPropsWithRef<"div">;
