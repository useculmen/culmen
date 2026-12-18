import { merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type buttonSpec from "@culmen/core/specs/button";
import type spec from "@culmen/core/specs/menu";
import {
  Menu as MenuRoot,
  MenuContent as MenuContentPart,
  MenuGroup as MenuGroupPart,
  MenuGroupLabel as MenuGroupLabelPart,
  MenuItem as MenuItemPart,
  MenuSeparator as MenuSeparatorPart,
  MenuTrigger as MenuTriggerPart,
} from "@ui-sdk/solid/menu";

type MenuSpecProps = SpecProps<typeof spec>;
type ButtonLook = Pick<SpecProps<typeof buttonSpec>, "variant" | "size">;

export type MenuSide = NonNullable<MenuSpecProps["side"]>;
export type MenuAlign = NonNullable<MenuSpecProps["align"]>;

export type MenuRootProps = ComponentProps<typeof MenuRoot>;

export interface MenuContentProps
  extends
    MenuSpecProps,
    Omit<ComponentProps<typeof MenuContentPart>, "class" | "render" | "side" | "align"> {
  class?: string;
}

export interface MenuTriggerProps
  extends ButtonLook, Omit<ComponentProps<typeof MenuTriggerPart>, "class" | "render" | "size"> {
  class?: string;
}

export interface MenuItemProps extends Omit<
  ComponentProps<typeof MenuItemPart>,
  "class" | "render"
> {
  class?: string;
}

export interface MenuGroupProps extends Omit<
  ComponentProps<typeof MenuGroupPart>,
  "class" | "render"
> {
  class?: string;
}

export interface MenuGroupLabelProps extends Omit<
  ComponentProps<typeof MenuGroupLabelPart>,
  "class" | "render"
> {
  class?: string;
}

export interface MenuSeparatorProps extends Omit<
  ComponentProps<typeof MenuSeparatorPart>,
  "class" | "render"
> {
  class?: string;
}

function Trigger(props: MenuTriggerProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <MenuTriggerPart
      {...rest}
      class={["culmen-button", props.class]}
      data-variant={props.variant ?? "solid"}
      data-size={props.size ?? "md"}
    />
  );
}

function Content(props: MenuContentProps) {
  const merged = merge({ side: "bottom", align: "start", sideOffset: 4 } as const, props);
  const rest = omit(merged, "class");
  return <MenuContentPart {...rest} class={["culmen-menu", merged.class]} />;
}

function Item(props: MenuItemProps) {
  const rest = omit(props, "class");
  return <MenuItemPart {...rest} class={["culmen-menu__item", props.class]} />;
}

function Group(props: MenuGroupProps) {
  const rest = omit(props, "class");
  return <MenuGroupPart {...rest} class={["culmen-menu__group", props.class]} />;
}

function GroupLabel(props: MenuGroupLabelProps) {
  const rest = omit(props, "class");
  return <MenuGroupLabelPart {...rest} class={["culmen-menu__group-label", props.class]} />;
}

function Separator(props: MenuSeparatorProps) {
  const rest = omit(props, "class");
  return <MenuSeparatorPart {...rest} class={["culmen-menu__separator", props.class]} />;
}

export const Menu = {
  Root: MenuRoot,
  Trigger,
  Content,
  Item,
  Group,
  GroupLabel,
  Separator,
};
