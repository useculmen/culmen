import { omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  NavigationMenu as UiNavigationMenu,
  NavigationMenuContent as UiContent,
  NavigationMenuItem as UiItem,
  NavigationMenuLink as UiLink,
  NavigationMenuList as UiList,
  NavigationMenuTrigger as UiTrigger,
  NavigationMenuViewport as UiViewport,
} from "@ui-sdk/solid/navigation-menu";
import { attributeChanges } from "../change.ts";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type NavigationMenuRootProps = Classed<ComponentProps<typeof UiNavigationMenu>>;
export type NavigationMenuListProps = Classed<ComponentProps<typeof UiList>>;
export type NavigationMenuItemProps = Classed<ComponentProps<typeof UiItem>>;
export type NavigationMenuTriggerProps = Classed<ComponentProps<typeof UiTrigger>>;
export type NavigationMenuContentProps = Classed<ComponentProps<typeof UiContent>>;
export type NavigationMenuLinkProps = Classed<ComponentProps<typeof UiLink>>;

function Root(props: NavigationMenuRootProps) {
  const rest = omit(attributeChanges(props, "onValueChange"), "class", "children");
  return (
    <UiNavigationMenu {...rest} class={["culmen-navigation-menu", props.class]}>
      {props.children}
      <UiViewport class="culmen-navigation-menu__viewport" />
    </UiNavigationMenu>
  );
}

function List(props: NavigationMenuListProps) {
  const rest = omit(props, "class");
  return <UiList {...rest} class={["culmen-navigation-menu__list", props.class]} />;
}

function Item(props: NavigationMenuItemProps) {
  const rest = omit(props, "class");
  return <UiItem {...rest} class={["culmen-navigation-menu__item", props.class]} />;
}

function Trigger(props: NavigationMenuTriggerProps) {
  const rest = omit(props, "class");
  return <UiTrigger {...rest} class={["culmen-navigation-menu__trigger", props.class]} />;
}

function Content(props: NavigationMenuContentProps) {
  const rest = omit(props, "class");
  return <UiContent {...rest} class={["culmen-navigation-menu__content", props.class]} />;
}

function Link(props: NavigationMenuLinkProps) {
  const rest = omit(props, "class");
  return <UiLink {...rest} class={["culmen-navigation-menu__link", props.class]} />;
}

function Description(props: JSX.HTMLAttributes<HTMLSpanElement> & { children?: JSX.Element }) {
  const rest = omit(props, "class");
  return <span {...rest} class={["culmen-navigation-menu__description", props.class]} />;
}

export const NavigationMenu = { Root, List, Item, Trigger, Content, Link, Description };
