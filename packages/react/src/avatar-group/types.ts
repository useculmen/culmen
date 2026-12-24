import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/avatar-group";
import type { ComponentPropsWithRef } from "react";

type AvatarGroupSpecProps = SpecProps<typeof spec>;

export interface AvatarGroupPerson {
  name: string;
  src?: string;
}

export interface AvatarGroupProps
  extends
    AvatarGroupSpecProps,
    Omit<ComponentPropsWithRef<"ul">, keyof AvatarGroupSpecProps | "children"> {
  "aria-label": string;
  people: readonly AvatarGroupPerson[];
  max?: number;
  total?: number;
}
