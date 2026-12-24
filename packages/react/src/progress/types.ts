import type {
  Progress,
  ProgressIndicator,
  ProgressLabel,
  ProgressTrack,
  ProgressValue,
} from "@ui-sdk/react/progress";
import type { ComponentProps, ReactNode } from "react";
import type { Classed } from "../classes.ts";

export type ProgressRootProps = Classed<ComponentProps<typeof Progress>>;
export type ProgressLabelProps = Classed<ComponentProps<typeof ProgressLabel>>;
export type ProgressValueProps = Classed<ComponentProps<typeof ProgressValue>>;
export type ProgressTrackProps = Classed<ComponentProps<typeof ProgressTrack>>;
export type ProgressIndicatorProps = Classed<ComponentProps<typeof ProgressIndicator>>;

export interface ProgressProps extends Omit<ProgressRootProps, "children" | "value"> {
  label: ReactNode;
  value?: number | null | undefined;
}
