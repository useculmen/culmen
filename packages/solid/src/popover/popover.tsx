import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import { ignoreEarlierEnter } from "@culmen/core/controls";
import { withButtonLook, type ButtonLookProps } from "../button/button-look.tsx";
import type spec from "@culmen/core/specs/popover";
import {
  Popover as PopoverRoot,
  PopoverClose as PopoverClosePart,
  PopoverContent as PopoverContentPart,
  PopoverDescription as PopoverDescriptionPart,
  PopoverTitle as PopoverTitlePart,
  PopoverTrigger as PopoverTriggerPart,
} from "@ui-sdk/solid/popover";
import { attributeChanges } from "../change.ts";

type PopoverSpecProps = SpecProps<typeof spec>;

export type PopoverSide = NonNullable<PopoverSpecProps["side"]>;
export type PopoverAlign = NonNullable<PopoverSpecProps["align"]>;

export type PopoverRootProps = ComponentProps<typeof PopoverRoot>;

export interface PopoverContentProps
  extends
    PopoverSpecProps,
    Omit<ComponentProps<typeof PopoverContentPart>, "class" | "render" | "side" | "align"> {
  class?: JSX.HTMLAttributes<HTMLElement>["class"];
}

export type PopoverTriggerProps = ButtonLookProps<ComponentProps<typeof PopoverTriggerPart>>;

export type PopoverCloseProps = ButtonLookProps<ComponentProps<typeof PopoverClosePart>>;

type PopoverTitleProps = ComponentProps<typeof PopoverTitlePart>;

export interface PopoverTextProps extends Omit<PopoverTitleProps, "class" | "render" | "children"> {
  class?: string;
  children: PopoverTitleProps["children"];
}

const Trigger: (props: PopoverTriggerProps) => JSX.Element = withButtonLook(PopoverTriggerPart);

const Close: (props: PopoverCloseProps) => JSX.Element = withButtonLook(PopoverClosePart);

function Content(props: PopoverContentProps) {
  const merged = merge({ side: "bottom", align: "center", sideOffset: 8 } as const, props);
  const rest = omit(merged, "class");
  return (
    <PopoverContentPart
      {...rest}
      ref={[ignoreEarlierEnter, props.ref]}
      class={["culmen-popover", merged.class]}
    />
  );
}

function Title(props: PopoverTextProps) {
  const rest = omit(props, "class");
  return <PopoverTitlePart {...rest} class={["culmen-popover__title", props.class]} />;
}

function Description(props: PopoverTextProps) {
  const rest = omit(props, "class");
  return <PopoverDescriptionPart {...rest} class={["culmen-popover__description", props.class]} />;
}

function Root(props: PopoverRootProps) {
  return <PopoverRoot {...attributeChanges(props, "onOpenChange")} />;
}

export const Popover = {
  Root,
  Trigger,
  Content,
  Title,
  Description,
  Close,
};
