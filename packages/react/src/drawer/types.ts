import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/drawer";
import type {
  DrawerClose,
  DrawerContent,
  DrawerHandle,
  DrawerProps,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import type { ComponentProps } from "react";
import type { ButtonPart } from "../button/types.ts";
import type { Classed } from "../classes.ts";

type DrawerSpecProps = SpecProps<typeof spec>;

export type DrawerSide = NonNullable<DrawerSpecProps["side"]>;

export type DrawerRootProps = DrawerSpecProps & Omit<DrawerProps, "side">;

export type DrawerContentProps = Classed<ComponentProps<typeof DrawerContent>>;

export type DrawerHandleProps = Classed<ComponentProps<typeof DrawerHandle>>;

export type DrawerTriggerProps = ButtonPart<ComponentProps<typeof DrawerTrigger>>;

export type DrawerCloseProps = ButtonPart<ComponentProps<typeof DrawerClose>>;

export interface DrawerTextProps {
  className?: string | undefined;
  children: ComponentProps<typeof DrawerTitle>["children"];
}
