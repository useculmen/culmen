"use client";

import {
  Meter as MeterRoot,
  MeterIndicator as MeterIndicatorPart,
  MeterLabel as MeterLabelPart,
  MeterTrack as MeterTrackPart,
  MeterValue as MeterValuePart,
} from "@ui-sdk/react/meter";
import { classes } from "../classes.ts";
import type {
  MeterIndicatorProps,
  MeterLabelProps,
  MeterProps,
  MeterRootProps,
  MeterTrackProps,
  MeterValueProps,
} from "./types.ts";

export function Root({ tone = "neutral", shape = "bar", className, ...rest }: MeterRootProps) {
  return (
    <MeterRoot
      {...rest}
      className={classes("culmen-meter", className)}
      data-tone={tone}
      data-shape={shape}
    />
  );
}

export function Label({ className, ...rest }: MeterLabelProps) {
  return <MeterLabelPart {...rest} className={classes("culmen-meter__label", className)} />;
}

export function Value({ className, ...rest }: MeterValueProps) {
  return <MeterValuePart {...rest} className={classes("culmen-meter__value", className)} />;
}

export function Track({ className, ...rest }: MeterTrackProps) {
  return <MeterTrackPart {...rest} className={classes("culmen-meter__track", className)} />;
}

export function Indicator({ className, ...rest }: MeterIndicatorProps) {
  return <MeterIndicatorPart {...rest} className={classes("culmen-meter__indicator", className)} />;
}

export function WholeMeter({ label, ...rest }: MeterProps) {
  return (
    <Root {...rest}>
      <Label>{label}</Label>
      <Value />
      <Track>
        <Indicator />
      </Track>
    </Root>
  );
}
