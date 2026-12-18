import { merge, omit, type ComponentProps } from "solid-js";
import type { SpecProps } from "@culmen/core";
import type buttonSpec from "@culmen/core/specs/button";
import type spec from "@culmen/core/specs/popover";
import {
  Popover as PopoverRoot,
  PopoverClose as PopoverClosePart,
  PopoverContent as PopoverContentPart,
  PopoverDescription as PopoverDescriptionPart,
  PopoverTitle as PopoverTitlePart,
  PopoverTrigger as PopoverTriggerPart,
} from "@ui-sdk/solid/popover";

type PopoverSpecProps = SpecProps<typeof spec>;
type ButtonLook = Pick<SpecProps<typeof buttonSpec>, "variant" | "size">;

export type PopoverSide = NonNullable<PopoverSpecProps["side"]>;
export type PopoverAlign = NonNullable<PopoverSpecProps["align"]>;

export type PopoverRootProps = ComponentProps<typeof PopoverRoot>;

export interface PopoverContentProps
  extends
    PopoverSpecProps,
    Omit<ComponentProps<typeof PopoverContentPart>, "class" | "render" | "side" | "align"> {
  class?: string;
}

export interface PopoverTriggerProps
  extends ButtonLook, Omit<ComponentProps<typeof PopoverTriggerPart>, "class" | "render" | "size"> {
  class?: string;
}

export interface PopoverCloseProps
  extends ButtonLook, Omit<ComponentProps<typeof PopoverClosePart>, "class" | "render" | "size"> {
  class?: string;
}

export interface PopoverTextProps {
  class?: string;
  children: ComponentProps<typeof PopoverTitlePart>["children"];
}

function Trigger(props: PopoverTriggerProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <PopoverTriggerPart
      {...rest}
      class={["culmen-button", props.class]}
      data-variant={props.variant ?? "solid"}
      data-size={props.size ?? "md"}
    />
  );
}

function Close(props: PopoverCloseProps) {
  const rest = omit(props, "variant", "size", "class");
  return (
    <PopoverClosePart
      {...rest}
      class={["culmen-button", props.class]}
      data-variant={props.variant ?? "solid"}
      data-size={props.size ?? "md"}
    />
  );
}

function Content(props: PopoverContentProps) {
  const merged = merge({ side: "bottom", align: "center", sideOffset: 8 } as const, props);
  const rest = omit(merged, "class");
  return <PopoverContentPart {...rest} class={["culmen-popover", merged.class]} />;
}

function Title(props: PopoverTextProps) {
  return (
    <PopoverTitlePart class={["culmen-popover__title", props.class]}>
      {props.children}
    </PopoverTitlePart>
  );
}

function Description(props: PopoverTextProps) {
  return (
    <PopoverDescriptionPart class={["culmen-popover__description", props.class]}>
      {props.children}
    </PopoverDescriptionPart>
  );
}

export const Popover = {
  Root: PopoverRoot,
  Trigger,
  Content,
  Title,
  Description,
  Close,
};
