import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/toggle-group";
import type { ToggleGroup } from "@ui-sdk/react/toggle";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

type ToggleGroupSpecProps = SpecProps<typeof spec>;

export type ToggleGroupOrientation = NonNullable<ToggleGroupSpecProps["orientation"]>;

export type ToggleGroupProps = ToggleGroupSpecProps &
  Classed<Omit<ComponentProps<typeof ToggleGroup>, keyof ToggleGroupSpecProps>>;
