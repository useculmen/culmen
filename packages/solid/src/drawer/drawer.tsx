import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { drawerMessages, type SpecProps } from "@culmen/core";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/drawer";
import {
  Drawer as DrawerRootPart,
  DrawerBackdrop as DrawerBackdropPart,
  DrawerClose as DrawerClosePart,
  DrawerContent as DrawerContentPart,
  DrawerDescription as DrawerDescriptionPart,
  DrawerHandle as DrawerHandlePart,
  DrawerTitle as DrawerTitlePart,
  DrawerTrigger as DrawerTriggerPart,
} from "@ui-sdk/solid/drawer";
import { attributeChanges } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

type DrawerSpecProps = SpecProps<typeof spec>;

export type DrawerSide = NonNullable<DrawerSpecProps["side"]>;

export interface DrawerRootProps
  extends DrawerSpecProps, Omit<ComponentProps<typeof DrawerRootPart>, "side"> {}

export interface DrawerContentProps extends Omit<
  ComponentProps<typeof DrawerContentPart>,
  "class" | "render"
> {
  class?: string;
}

export type DrawerTriggerProps = ButtonLookProps<ComponentProps<typeof DrawerTriggerPart>>;

export type DrawerCloseProps = ButtonLookProps<ComponentProps<typeof DrawerClosePart>>;

export interface DrawerHandleProps extends Omit<
  ComponentProps<typeof DrawerHandlePart>,
  "class" | "render"
> {
  class?: string;
}

export interface DrawerTextProps {
  class?: string;
  children: ComponentProps<typeof DrawerTitlePart>["children"];
}

function Root(props: DrawerRootProps) {
  const merged = merge({ side: "right" } as const, props);
  return <DrawerRootPart {...attributeChanges(merged, "onOpenChange", "onSnapPointChange")} />;
}

const Trigger: (props: DrawerTriggerProps) => JSX.Element = withButtonLook(DrawerTriggerPart);

const Close: (props: DrawerCloseProps) => JSX.Element = withButtonLook(DrawerClosePart);

function Content(props: DrawerContentProps) {
  const rest = omit(props, "class");
  return (
    <>
      <DrawerBackdropPart class="culmen-drawer__backdrop" />
      <DrawerContentPart {...rest} class={["culmen-drawer", props.class]} />
    </>
  );
}

function Handle(props: DrawerHandleProps) {
  const { t } = useMessages(drawerMessages);
  const rest = omit(props, "class");
  return (
    <DrawerHandlePart
      aria-label={t("drawer.resize")}
      {...rest}
      class={["culmen-drawer__handle", props.class]}
    />
  );
}

function Title(props: DrawerTextProps) {
  return (
    <DrawerTitlePart class={["culmen-drawer__title", props.class]}>
      {props.children}
    </DrawerTitlePart>
  );
}

function Description(props: DrawerTextProps) {
  return (
    <DrawerDescriptionPart class={["culmen-drawer__description", props.class]}>
      {props.children}
    </DrawerDescriptionPart>
  );
}

export const Drawer = {
  Root,
  Trigger,
  Content,
  Handle,
  Title,
  Description,
  Close,
};
