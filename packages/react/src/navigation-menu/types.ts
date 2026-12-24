import type {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@ui-sdk/react/navigation-menu";
import type { ComponentProps, ComponentPropsWithRef, ReactNode } from "react";
import type { Classed } from "../classes.ts";

export type NavigationMenuRootProps = Classed<
  Omit<ComponentProps<typeof NavigationMenu>, "children">
> & { children?: ReactNode };
export type NavigationMenuListProps = Classed<ComponentProps<typeof NavigationMenuList>>;
export type NavigationMenuItemProps = Classed<ComponentProps<typeof NavigationMenuItem>>;
export type NavigationMenuTriggerProps = Classed<ComponentProps<typeof NavigationMenuTrigger>>;
export type NavigationMenuContentProps = Classed<ComponentProps<typeof NavigationMenuContent>>;
export type NavigationMenuLinkProps = Classed<ComponentProps<typeof NavigationMenuLink>>;
export type NavigationMenuDescriptionProps = ComponentPropsWithRef<"span">;
