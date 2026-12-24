import type {
  ChangeDetails,
  LiveViewControl,
  LiveViewStatus,
  ScreenInput,
  ScreenNode,
  ScreenPoint,
} from "@culmen/core";
import type { ComponentPropsWithRef } from "react";

export type LiveViewChangeReason = "take-over-press" | "give-back-press";

export interface LiveViewProps extends Omit<ComponentPropsWithRef<"section">, "title"> {
  title: string;
  address?: string | undefined;
  agent?: string | undefined;
  activity?: string | undefined;
  status?: LiveViewStatus | undefined;
  control?: LiveViewControl | undefined;
  defaultControl?: LiveViewControl | undefined;
  onControlChange?:
    | ((control: LiveViewControl, details: ChangeDetails<LiveViewChangeReason>) => void)
    | undefined;
  onRetry?: (() => void) | undefined;
  pointer?: ScreenPoint | undefined;
  tree?: readonly ScreenNode[] | undefined;
  focused?: string | undefined;
  onScreenInput?: ((input: ScreenInput) => void) | undefined;
}
