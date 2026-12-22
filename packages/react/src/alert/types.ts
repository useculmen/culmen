import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/alert";
import type { IconSource } from "@culmen/icons";
import type { ComponentPropsWithRef, ReactNode } from "react";

type AlertSpecProps = SpecProps<typeof spec>;

export type AlertVariant = NonNullable<AlertSpecProps["variant"]>;

export type AlertPartProps = ComponentPropsWithRef<"div">;

export interface AlertRootProps extends AlertSpecProps, Omit<AlertPartProps, keyof AlertSpecProps> {
  icon?: IconSource | false;
}

export interface AlertProps extends Omit<AlertRootProps, "title" | "children"> {
  title: ReactNode;
  description?: ReactNode;
}
