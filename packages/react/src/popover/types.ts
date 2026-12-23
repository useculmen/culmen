import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/popover";
import type {
  PopoverClose,
  PopoverContent,
  PopoverProps,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import type { ComponentProps } from "react";
import type { ButtonPart } from "../button/types.ts";

type PopoverSpecProps = SpecProps<typeof spec>;

export type PopoverSide = NonNullable<PopoverSpecProps["side"]>;
export type PopoverAlign = NonNullable<PopoverSpecProps["align"]>;

export type PopoverRootProps = PopoverProps;

export interface PopoverContentProps
  extends
    PopoverSpecProps,
    Omit<ComponentProps<typeof PopoverContent>, "className" | "render" | "side" | "align"> {
  className?: string | undefined;
}

export type PopoverTriggerProps = ButtonPart<ComponentProps<typeof PopoverTrigger>>;

export type PopoverCloseProps = ButtonPart<ComponentProps<typeof PopoverClose>>;

export interface PopoverTextProps {
  className?: string | undefined;
  children: ComponentProps<typeof PopoverTitle>["children"];
}
