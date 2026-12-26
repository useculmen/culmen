import type { ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import { merge, omit } from "solid-js";
import {
  Progress as UiProgress,
  ProgressIndicator as UiProgressIndicator,
  ProgressLabel as UiProgressLabel,
  ProgressTrack as UiProgressTrack,
  ProgressValue as UiProgressValue,
} from "@ui-sdk/solid/progress";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/progress";

type Classed<P> = Omit<P, "class"> & { class?: string };

export type ProgressRootProps = Classed<ComponentProps<typeof UiProgress>> & SpecProps<typeof spec>;
export type ProgressLabelProps = Classed<ComponentProps<typeof UiProgressLabel>>;
export type ProgressValueProps = Classed<ComponentProps<typeof UiProgressValue>>;
export type ProgressTrackProps = Classed<ComponentProps<typeof UiProgressTrack>>;
export type ProgressIndicatorProps = Classed<ComponentProps<typeof UiProgressIndicator>>;

function Root(props: ProgressRootProps) {
  const merged = merge({ shape: "bar" } as const, props);
  const rest = omit(merged, "shape", "class");
  return (
    <UiProgress {...rest} class={["culmen-progress", merged.class]} data-shape={merged.shape} />
  );
}

function Label(props: ProgressLabelProps) {
  const rest = omit(props, "class");
  return <UiProgressLabel {...rest} class={["culmen-progress__label", props.class]} />;
}

function Value(props: ProgressValueProps) {
  const rest = omit(props, "class");
  return <UiProgressValue {...rest} class={["culmen-progress__value", props.class]} />;
}

function Track(props: ProgressTrackProps) {
  const rest = omit(props, "class");
  return <UiProgressTrack {...rest} class={["culmen-progress__track", props.class]} />;
}

function Indicator(props: ProgressIndicatorProps) {
  const rest = omit(props, "class");
  return <UiProgressIndicator {...rest} class={["culmen-progress__indicator", props.class]} />;
}

export interface ProgressProps extends Omit<ProgressRootProps, "children" | "value"> {
  label: JSX.Element;
  value?: number | null;
}

function WholeProgress(props: ProgressProps) {
  const rest = omit(props, "label", "value");
  return (
    <Root {...rest} value={props.value ?? null}>
      <Label>{props.label}</Label>
      <Value />
      <Track>
        <Indicator />
      </Track>
    </Root>
  );
}

export const Progress = Object.assign(WholeProgress, { Root, Label, Value, Track, Indicator });
