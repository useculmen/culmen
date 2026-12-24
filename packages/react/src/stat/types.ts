import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/stat";
import type { ComponentPropsWithRef, ReactNode } from "react";

type StatSpecProps = SpecProps<typeof spec>;

export type StatTone = NonNullable<StatSpecProps["tone"]>;

export type StatPartProps = ComponentPropsWithRef<"div">;

export interface StatRootProps extends StatSpecProps, Omit<StatPartProps, keyof StatSpecProps> {}

export interface StatLabelProps extends StatPartProps {
  href?: string | undefined;
}

export interface StatChangeProps extends StatPartProps {
  trend?: "up" | "down" | undefined;
}

export interface StatProps extends Omit<StatRootProps, "children"> {
  label: ReactNode;
  value: ReactNode;
  change?: ReactNode;
  trend?: "up" | "down" | undefined;
  href?: string | undefined;
}
