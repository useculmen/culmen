"use client";

import {
  Progress as ProgressRoot,
  ProgressIndicator as ProgressIndicatorPart,
  ProgressLabel as ProgressLabelPart,
  ProgressTrack as ProgressTrackPart,
  ProgressValue as ProgressValuePart,
} from "@ui-sdk/react/progress";
import { classes } from "../classes.ts";
import type {
  ProgressIndicatorProps,
  ProgressLabelProps,
  ProgressProps,
  ProgressRootProps,
  ProgressTrackProps,
  ProgressValueProps,
} from "./types.ts";

export function Root({ shape = "bar", className, ...rest }: ProgressRootProps) {
  return (
    <ProgressRoot {...rest} className={classes("culmen-progress", className)} data-shape={shape} />
  );
}

export function Label({ className, ...rest }: ProgressLabelProps) {
  return <ProgressLabelPart {...rest} className={classes("culmen-progress__label", className)} />;
}

export function Value({ className, ...rest }: ProgressValueProps) {
  return <ProgressValuePart {...rest} className={classes("culmen-progress__value", className)} />;
}

export function Track({ className, ...rest }: ProgressTrackProps) {
  return <ProgressTrackPart {...rest} className={classes("culmen-progress__track", className)} />;
}

export function Indicator({ className, ...rest }: ProgressIndicatorProps) {
  return (
    <ProgressIndicatorPart {...rest} className={classes("culmen-progress__indicator", className)} />
  );
}

export function WholeProgress({ label, value = null, ...rest }: ProgressProps) {
  return (
    <Root {...rest} value={value}>
      <Label>{label}</Label>
      <Value />
      <Track>
        <Indicator />
      </Track>
    </Root>
  );
}
