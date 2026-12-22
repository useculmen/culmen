import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/icon";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";

type IconSpecProps = SpecProps<typeof spec>;

export type IconSize = NonNullable<IconSpecProps["size"]>;

interface IconBaseProps
  extends
    IconSpecProps,
    Omit<
      ComponentPropsWithRef<"svg">,
      keyof IconSpecProps | "children" | "role" | "aria-label" | "aria-hidden"
    > {
  icon: IconSource;
}

export type IconProps = IconBaseProps &
  ({ label: string; decorative?: never } | { decorative: true; label?: never });

export interface IconProviderProps {
  sprite: string;
  children: ReactNode;
}
