import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/button";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";

type ButtonSpecProps = SpecProps<typeof spec>;

export type ButtonVariant = NonNullable<ButtonSpecProps["variant"]>;
export type ButtonSize = NonNullable<ButtonSpecProps["size"]>;

export type ButtonLook = Pick<ButtonSpecProps, "variant" | "danger" | "size">;

export type ButtonPart<P> = ButtonLook &
  Omit<P, "className" | "render" | "size"> & { className?: string | undefined };

export interface ButtonProps
  extends
    ButtonSpecProps,
    Omit<ComponentPropsWithRef<"button">, keyof ButtonSpecProps | "children"> {
  startIcon?: IconSource;
  endIcon?: IconSource;
  children: ReactNode;
}
