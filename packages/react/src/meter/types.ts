import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/meter";
import type {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@ui-sdk/react/meter";
import type { ComponentProps, ReactNode } from "react";
import type { Classed } from "../classes.ts";

export type MeterRootProps = Classed<ComponentProps<typeof Meter>> & SpecProps<typeof spec>;
export type MeterLabelProps = Classed<ComponentProps<typeof MeterLabel>>;
export type MeterValueProps = Classed<ComponentProps<typeof MeterValue>>;
export type MeterTrackProps = Classed<ComponentProps<typeof MeterTrack>>;
export type MeterIndicatorProps = Classed<ComponentProps<typeof MeterIndicator>>;

export interface MeterProps extends Omit<MeterRootProps, "children"> {
  label: ReactNode;
}
