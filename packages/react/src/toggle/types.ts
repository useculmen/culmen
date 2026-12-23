import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/toggle";
import type { Toggle } from "@ui-sdk/react/toggle";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

type ToggleSpecProps = SpecProps<typeof spec>;

export type ToggleVariant = NonNullable<ToggleSpecProps["variant"]>;
export type ToggleSize = NonNullable<ToggleSpecProps["size"]>;

export type ToggleProps = ToggleSpecProps &
  Classed<Omit<ComponentProps<typeof Toggle>, keyof ToggleSpecProps>>;
