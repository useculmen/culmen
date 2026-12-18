import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  Toolbar as UiToolbar,
  ToolbarButton as UiToolbarButton,
  ToolbarGroup as UiToolbarGroup,
  ToolbarLink as UiToolbarLink,
  ToolbarSeparator as UiToolbarSeparator,
} from "@ui-sdk/solid/toolbar";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";

type Classed<P> = Omit<P, "class" | "render"> & { class?: string };

export type ToolbarRootProps = Classed<ComponentProps<typeof UiToolbar>>;
export type ToolbarButtonProps = ButtonLookProps<ComponentProps<typeof UiToolbarButton>>;
export type ToolbarLinkProps = Classed<ComponentProps<typeof UiToolbarLink>>;
export type ToolbarGroupProps = Classed<ComponentProps<typeof UiToolbarGroup>>;
export type ToolbarSeparatorProps = Classed<ComponentProps<typeof UiToolbarSeparator>>;

function Root(props: ToolbarRootProps) {
  const rest = omit(props, "class");
  return <UiToolbar {...rest} class={["culmen-toolbar", props.class]} />;
}

const LookedButton = withButtonLook(UiToolbarButton);

function Button(props: ToolbarButtonProps): JSX.Element {
  const merged = merge({ variant: "ghost", size: "sm" } as const, props);
  return <LookedButton {...merged} />;
}

function Link(props: ToolbarLinkProps) {
  const rest = omit(props, "class");
  return <UiToolbarLink {...rest} class={["culmen-toolbar__link", props.class]} />;
}

function Group(props: ToolbarGroupProps) {
  const rest = omit(props, "class");
  return <UiToolbarGroup {...rest} class={["culmen-toolbar__group", props.class]} />;
}

function Separator(props: ToolbarSeparatorProps) {
  const rest = omit(props, "class");
  return <UiToolbarSeparator {...rest} class={["culmen-toolbar__separator", props.class]} />;
}

export const Toolbar = { Root, Button, Link, Group, Separator };
