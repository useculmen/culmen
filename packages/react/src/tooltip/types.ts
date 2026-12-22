import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/tooltip";
import type { TooltipContent, TooltipProps, TooltipTrigger } from "@ui-sdk/react/tooltip";
import type { ComponentProps } from "react";
import type { ButtonPart } from "../button/types.ts";

type TooltipSpecProps = SpecProps<typeof spec>;

export type TooltipSide = NonNullable<TooltipSpecProps["side"]>;
export type TooltipAlign = NonNullable<TooltipSpecProps["align"]>;

export type TooltipRootProps = TooltipProps;

export type TooltipTriggerProps = ButtonPart<ComponentProps<typeof TooltipTrigger>>;

export interface TooltipContentProps
  extends
    TooltipSpecProps,
    Omit<ComponentProps<typeof TooltipContent>, "className" | "render" | "side" | "align"> {
  className?: string | undefined;
}
