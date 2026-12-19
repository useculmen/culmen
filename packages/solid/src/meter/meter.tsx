import type { ComponentProps } from "solid-js";
import { merge, omit } from "solid-js";
import {
  Meter as UiMeter,
  MeterIndicator as UiMeterIndicator,
  MeterLabel as UiMeterLabel,
  MeterTrack as UiMeterTrack,
  MeterValue as UiMeterValue,
} from "@ui-sdk/solid/meter";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/meter";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type MeterRootProps = Classed<ComponentProps<typeof UiMeter>> & SpecProps<typeof spec>;
export type MeterLabelProps = Classed<ComponentProps<typeof UiMeterLabel>>;
export type MeterValueProps = Classed<ComponentProps<typeof UiMeterValue>>;
export type MeterTrackProps = Classed<ComponentProps<typeof UiMeterTrack>>;
export type MeterIndicatorProps = Classed<ComponentProps<typeof UiMeterIndicator>>;

function Root(props: MeterRootProps) {
  const merged = merge({ tone: "neutral" } as const, props);
  const rest = omit(merged, "tone", "class");
  return <UiMeter {...rest} class={["culmen-meter", merged.class]} data-tone={merged.tone} />;
}

function Label(props: MeterLabelProps) {
  const rest = omit(props, "class");
  return <UiMeterLabel {...rest} class={["culmen-meter__label", props.class]} />;
}

function Value(props: MeterValueProps) {
  const rest = omit(props, "class");
  return <UiMeterValue {...rest} class={["culmen-meter__value", props.class]} />;
}

function Track(props: MeterTrackProps) {
  const rest = omit(props, "class");
  return <UiMeterTrack {...rest} class={["culmen-meter__track", props.class]} />;
}

function Indicator(props: MeterIndicatorProps) {
  const rest = omit(props, "class");
  return <UiMeterIndicator {...rest} class={["culmen-meter__indicator", props.class]} />;
}

export const Meter = { Root, Label, Value, Track, Indicator };
