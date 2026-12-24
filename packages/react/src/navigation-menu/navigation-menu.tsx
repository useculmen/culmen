"use client";

import { attributeChange } from "@culmen/core";
import {
  NavigationMenu as NavigationMenuRoot,
  NavigationMenuContent as NavigationMenuContentPart,
  NavigationMenuItem as NavigationMenuItemPart,
  NavigationMenuLink as NavigationMenuLinkPart,
  NavigationMenuList as NavigationMenuListPart,
  NavigationMenuTrigger as NavigationMenuTriggerPart,
  NavigationMenuViewport as NavigationMenuViewportPart,
} from "@ui-sdk/react/navigation-menu";
import { classes } from "../classes.ts";
import type {
  NavigationMenuContentProps,
  NavigationMenuDescriptionProps,
  NavigationMenuItemProps,
  NavigationMenuLinkProps,
  NavigationMenuListProps,
  NavigationMenuRootProps,
  NavigationMenuTriggerProps,
} from "./types.ts";

export function Root({ className, onValueChange, children, ...rest }: NavigationMenuRootProps) {
  return (
    <NavigationMenuRoot
      {...rest}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      className={classes("culmen-navigation-menu", className)}
    >
      {children}
      <NavigationMenuViewportPart className="culmen-navigation-menu__viewport" />
    </NavigationMenuRoot>
  );
}

export function List({ className, ...rest }: NavigationMenuListProps) {
  return (
    <NavigationMenuListPart
      {...rest}
      className={classes("culmen-navigation-menu__list", className)}
    />
  );
}

export function Item({ className, ...rest }: NavigationMenuItemProps) {
  return (
    <NavigationMenuItemPart
      {...rest}
      className={classes("culmen-navigation-menu__item", className)}
    />
  );
}

export function Trigger({ className, ...rest }: NavigationMenuTriggerProps) {
  return (
    <NavigationMenuTriggerPart
      {...rest}
      className={classes("culmen-navigation-menu__trigger", className)}
    />
  );
}

export function Content({ className, ...rest }: NavigationMenuContentProps) {
  return (
    <NavigationMenuContentPart
      {...rest}
      className={classes("culmen-navigation-menu__content", className)}
    />
  );
}

export function Link({ className, ...rest }: NavigationMenuLinkProps) {
  return (
    <NavigationMenuLinkPart
      {...rest}
      className={classes("culmen-navigation-menu__link", className)}
    />
  );
}

export function Description({ className, ...rest }: NavigationMenuDescriptionProps) {
  return <span {...rest} className={classes("culmen-navigation-menu__description", className)} />;
}
