import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/carousel";
import type {
  Carousel,
  CarouselContent,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselViewport,
} from "@ui-sdk/react/carousel";
import type { ComponentProps } from "react";
import type { Classed } from "../classes.ts";

type CarouselSpecProps = SpecProps<typeof spec>;

export type CarouselOrientation = NonNullable<CarouselSpecProps["orientation"]>;

export type CarouselRootProps = Omit<
  Classed<ComponentProps<typeof Carousel>>,
  keyof CarouselSpecProps
> &
  CarouselSpecProps & { "aria-label": string };
export type CarouselViewportProps = Classed<ComponentProps<typeof CarouselViewport>>;
export type CarouselContentProps = Classed<ComponentProps<typeof CarouselContent>>;
export type CarouselItemProps = Classed<ComponentProps<typeof CarouselItem>>;
export type CarouselPreviousProps = Classed<ComponentProps<typeof CarouselPrevious>>;
export type CarouselNextProps = Classed<ComponentProps<typeof CarouselNext>>;
export type CarouselIndicatorsProps = Classed<ComponentProps<typeof CarouselIndicatorGroup>> & {
  "aria-label": string;
};
export type CarouselIndicatorProps = Classed<ComponentProps<typeof CarouselIndicator>> & {
  "aria-label": string;
};
export type CarouselPlayToggleProps = Classed<ComponentProps<typeof CarouselPlayToggle>>;
