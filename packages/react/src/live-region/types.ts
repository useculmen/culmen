import type { SpecProps, SpeechLevel } from "@culmen/core";
import type spec from "@culmen/core/specs/live-region";
import type { ComponentPropsWithRef } from "react";

type LiveRegionSpecProps = SpecProps<typeof spec>;

export interface LiveRegionProps
  extends
    LiveRegionSpecProps,
    Omit<ComponentPropsWithRef<"div">, keyof LiveRegionSpecProps | "aria-live"> {
  topic?: unknown;
  level?: SpeechLevel;
}
