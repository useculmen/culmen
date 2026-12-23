"use client";

import { attributeChange } from "@culmen/core";
import {
  Menu as MenuRoot,
  MenuCheckboxItem as MenuCheckboxItemPart,
  MenuContent as MenuContentPart,
  MenuContextTrigger as MenuContextTriggerPart,
  MenuGroup as MenuGroupPart,
  MenuGroupLabel as MenuGroupLabelPart,
  MenuItem as MenuItemPart,
  MenuRadioGroup as MenuRadioGroupPart,
  MenuRadioItem as MenuRadioItemPart,
  MenuSeparator as MenuSeparatorPart,
  MenuSub as MenuSubPart,
  MenuSubContent as MenuSubContentPart,
  MenuSubTrigger as MenuSubTriggerPart,
  MenuTrigger as MenuTriggerPart,
} from "@ui-sdk/react/menu";
import { buttonLook } from "../button/look.ts";
import { classes } from "../classes.ts";
import { Icon } from "../icon/icon.tsx";
import type {
  MenuCheckboxItemProps,
  MenuContentProps,
  MenuContextTriggerProps,
  MenuGroupLabelProps,
  MenuGroupProps,
  MenuItemProps,
  MenuRadioGroupProps,
  MenuRadioItemProps,
  MenuRootProps,
  MenuSeparatorProps,
  MenuSubContentProps,
  MenuSubProps,
  MenuSubTriggerProps,
  MenuTriggerProps,
} from "./types.ts";

export function Root({ presentation = "auto", onOpenChange, ...rest }: MenuRootProps) {
  return (
    <MenuRoot
      {...rest}
      presentation={presentation}
      onOpenChange={(open, details) => onOpenChange?.(open, attributeChange(details))}
    />
  );
}

export function Trigger({ variant, danger, size, className, ...rest }: MenuTriggerProps) {
  return <MenuTriggerPart {...rest} {...buttonLook({ variant, danger, size, className })} />;
}

export function ContextTrigger({ className, ...rest }: MenuContextTriggerProps) {
  return (
    <MenuContextTriggerPart
      {...rest}
      className={classes("culmen-menu__context-trigger", className)}
    />
  );
}

export function Content({
  side = "bottom",
  align = "start",
  sideOffset = 4,
  className,
  ...rest
}: MenuContentProps) {
  return (
    <MenuContentPart
      {...rest}
      side={side}
      align={align}
      sideOffset={sideOffset}
      className={classes("culmen-menu", className)}
    />
  );
}

export function Item({ icon, className, children, ...rest }: MenuItemProps) {
  return (
    <MenuItemPart {...rest} className={classes("culmen-menu__item", className)}>
      {(state) => (
        <>
          {icon && <Icon icon={icon} className="culmen-menu__icon" decorative />}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </MenuItemPart>
  );
}

export function CheckboxItem({ className, onCheckedChange, ...rest }: MenuCheckboxItemProps) {
  return (
    <MenuCheckboxItemPart
      {...rest}
      onCheckedChange={(checked, details) => onCheckedChange?.(checked, attributeChange(details))}
      className={classes("culmen-menu__item", className)}
    />
  );
}

export function RadioGroup<T extends string = string>({
  className,
  onValueChange,
  ...rest
}: MenuRadioGroupProps<T>) {
  return (
    <MenuRadioGroupPart<T>
      {...rest}
      onValueChange={(value, details) => onValueChange?.(value, attributeChange(details))}
      className={classes("culmen-menu__group", className)}
    />
  );
}

export function RadioItem({ className, ...rest }: MenuRadioItemProps) {
  return <MenuRadioItemPart {...rest} className={classes("culmen-menu__item", className)} />;
}

export function Sub(props: MenuSubProps) {
  return <MenuSubPart {...props} />;
}

export function SubTrigger({ icon, className, children, ...rest }: MenuSubTriggerProps) {
  return (
    <MenuSubTriggerPart
      {...rest}
      className={classes("culmen-menu__item culmen-menu__sub-trigger", className)}
    >
      {(state) => (
        <>
          {icon && <Icon icon={icon} className="culmen-menu__icon" decorative />}
          {typeof children === "function" ? children(state) : children}
        </>
      )}
    </MenuSubTriggerPart>
  );
}

export function SubContent({
  sideOffset = 2,
  alignOffset = -5,
  className,
  ...rest
}: MenuSubContentProps) {
  return (
    <MenuSubContentPart
      {...rest}
      sideOffset={sideOffset}
      alignOffset={alignOffset}
      className={classes("culmen-menu", className)}
    />
  );
}

export function Group({ className, ...rest }: MenuGroupProps) {
  return <MenuGroupPart {...rest} className={classes("culmen-menu__group", className)} />;
}

export function GroupLabel({ className, ...rest }: MenuGroupLabelProps) {
  return (
    <MenuGroupLabelPart {...rest} className={classes("culmen-menu__group-label", className)} />
  );
}

export function Separator({ className, ...rest }: MenuSeparatorProps) {
  return <MenuSeparatorPart {...rest} className={classes("culmen-menu__separator", className)} />;
}
