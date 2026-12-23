import { Show, merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/menu";
import type { IconSource } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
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
  MenuSub,
  MenuSubContent as MenuSubContentPart,
  MenuSubTrigger as MenuSubTriggerPart,
  MenuTrigger as MenuTriggerPart,
} from "@ui-sdk/solid/menu";
import { attributeChanges } from "../change.ts";

type MenuSpecProps = SpecProps<typeof spec>;

export type MenuSide = NonNullable<MenuSpecProps["side"]>;
export type MenuAlign = NonNullable<MenuSpecProps["align"]>;

export type MenuRootProps = ComponentProps<typeof MenuRoot>;

export interface MenuContentProps
  extends
    MenuSpecProps,
    Omit<ComponentProps<typeof MenuContentPart>, "class" | "render" | "side" | "align"> {
  class?: string;
}

export type MenuTriggerProps = ButtonLookProps<ComponentProps<typeof MenuTriggerPart>>;

export interface MenuContextTriggerProps extends Omit<
  ComponentProps<typeof MenuContextTriggerPart>,
  "class" | "render"
> {
  class?: string;
}

export interface MenuItemProps extends Omit<
  ComponentProps<typeof MenuItemPart>,
  "class" | "render"
> {
  class?: string;
  icon?: IconSource;
}

export interface MenuCheckboxItemProps extends Omit<
  ComponentProps<typeof MenuCheckboxItemPart>,
  "class" | "render"
> {
  class?: string;
}

export interface MenuRadioGroupProps<T extends string = string> extends Omit<
  ComponentProps<typeof MenuRadioGroupPart<T>>,
  "class" | "render"
> {
  class?: string;
}

export interface MenuRadioItemProps extends Omit<
  ComponentProps<typeof MenuRadioItemPart>,
  "class" | "render"
> {
  class?: string;
}

export type MenuSubProps = ComponentProps<typeof MenuSub>;

export interface MenuSubTriggerProps extends Omit<
  ComponentProps<typeof MenuSubTriggerPart>,
  "class" | "render"
> {
  class?: string;
  icon?: IconSource;
}

export interface MenuSubContentProps extends Omit<
  ComponentProps<typeof MenuSubContentPart>,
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

function LeadingIcon<State>(props: {
  icon: IconSource | undefined;
  state: State;
  content: JSX.Element | ((state: State) => JSX.Element);
}) {
  return (
    <>
      <Show when={props.icon}>
        {(icon) => <Icon icon={icon()} class="culmen-menu__icon" decorative />}
      </Show>
      {typeof props.content === "function" && props.content.length > 0
        ? (props.content as (state: State) => JSX.Element)(props.state)
        : (props.content as JSX.Element)}
    </>
  );
}

const Trigger: (props: MenuTriggerProps) => JSX.Element = withButtonLook(MenuTriggerPart);

function ContextTrigger(props: MenuContextTriggerProps) {
  const rest = omit(props, "class");
  return <MenuContextTriggerPart {...rest} class={["culmen-menu__context-trigger", props.class]} />;
}

function Content(props: MenuContentProps) {
  const merged = merge({ side: "bottom", align: "start", sideOffset: 4 } as const, props);
  const rest = omit(merged, "class");
  return <MenuContentPart {...rest} class={["culmen-menu", merged.class]} />;
}

function Item(props: MenuItemProps) {
  const rest = omit(props, "class", "icon", "children");
  return (
    <MenuItemPart {...rest} class={["culmen-menu__item", props.class]}>
      {(state) => <LeadingIcon icon={props.icon} state={state} content={props.children} />}
    </MenuItemPart>
  );
}

function CheckboxItem(props: MenuCheckboxItemProps) {
  const rest = omit(attributeChanges(props, "onCheckedChange"), "class");
  return <MenuCheckboxItemPart {...rest} class={["culmen-menu__item", props.class]} />;
}

function RadioGroup<T extends string = string>(props: MenuRadioGroupProps<T>) {
  const rest = omit(attributeChanges(props, "onValueChange"), "class");
  return <MenuRadioGroupPart<T> {...rest} class={["culmen-menu__group", props.class]} />;
}

function RadioItem(props: MenuRadioItemProps) {
  const rest = omit(props, "class");
  return <MenuRadioItemPart {...rest} class={["culmen-menu__item", props.class]} />;
}

function SubTrigger(props: MenuSubTriggerProps) {
  const rest = omit(props, "class", "icon", "children");
  return (
    <MenuSubTriggerPart
      {...rest}
      class={["culmen-menu__item", "culmen-menu__sub-trigger", props.class]}
    >
      {(state) => <LeadingIcon icon={props.icon} state={state} content={props.children} />}
    </MenuSubTriggerPart>
  );
}

function SubContent(props: MenuSubContentProps) {
  const merged = merge({ sideOffset: 2, alignOffset: -5 } as const, props);
  const rest = omit(merged, "class");
  return <MenuSubContentPart {...rest} class={["culmen-menu", merged.class]} />;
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

function Root(props: MenuRootProps) {
  const merged = merge({ presentation: "auto" } as const, props);
  return <MenuRoot {...attributeChanges(merged, "onOpenChange")} />;
}

export const Menu = {
  Root,
  Trigger,
  ContextTrigger,
  Content,
  Item,
  CheckboxItem,
  RadioGroup,
  RadioItem,
  Sub: MenuSub,
  SubTrigger,
  SubContent,
  Group,
  GroupLabel,
  Separator,
};
