"use client";

import { attributeChange, carouselMessages } from "@culmen/core";
import {
  Carousel as CarouselRoot,
  CarouselContent as CarouselContentPart,
  CarouselIndicator as CarouselIndicatorPart,
  CarouselIndicatorGroup as CarouselIndicatorGroupPart,
  CarouselItem as CarouselItemPart,
  CarouselNext as CarouselNextPart,
  CarouselPlayToggle as CarouselPlayTogglePart,
  CarouselPrevious as CarouselPreviousPart,
  CarouselViewport as CarouselViewportPart,
} from "@ui-sdk/react/carousel";
import { classes } from "../classes.ts";
import { useMessages } from "../locale/locale.tsx";
import type {
  CarouselContentProps,
  CarouselIndicatorProps,
  CarouselIndicatorsProps,
  CarouselItemProps,
  CarouselNextProps,
  CarouselPlayToggleProps,
  CarouselPreviousProps,
  CarouselRootProps,
  CarouselViewportProps,
} from "./types.ts";

export function Root({ className, onPageChange, onPlayingChange, ...rest }: CarouselRootProps) {
  return (
    <CarouselRoot
      {...rest}
      onPageChange={(page, details) => onPageChange?.(page, attributeChange(details))}
      onPlayingChange={(playing, details) => onPlayingChange?.(playing, attributeChange(details))}
      className={classes("culmen-carousel", className)}
    />
  );
}

export function Viewport({ className, ...rest }: CarouselViewportProps) {
  return (
    <CarouselViewportPart {...rest} className={classes("culmen-carousel__viewport", className)} />
  );
}

export function Content({ className, ...rest }: CarouselContentProps) {
  return (
    <CarouselContentPart {...rest} className={classes("culmen-carousel__content", className)} />
  );
}

export function Item({ className, ...rest }: CarouselItemProps) {
  return <CarouselItemPart {...rest} className={classes("culmen-carousel__item", className)} />;
}

export function Previous({ className, "aria-label": label, ...rest }: CarouselPreviousProps) {
  const { t } = useMessages(carouselMessages);
  return (
    <CarouselPreviousPart
      {...rest}
      aria-label={label ?? t("carousel.previous")}
      className={classes("culmen-carousel__previous", className)}
    />
  );
}

export function Next({ className, "aria-label": label, ...rest }: CarouselNextProps) {
  const { t } = useMessages(carouselMessages);
  return (
    <CarouselNextPart
      {...rest}
      aria-label={label ?? t("carousel.next")}
      className={classes("culmen-carousel__next", className)}
    />
  );
}

export function Indicators({ className, ...rest }: CarouselIndicatorsProps) {
  return (
    <CarouselIndicatorGroupPart
      {...rest}
      className={classes("culmen-carousel__indicators", className)}
    />
  );
}

export function Indicator({ className, ...rest }: CarouselIndicatorProps) {
  return (
    <CarouselIndicatorPart {...rest} className={classes("culmen-carousel__indicator", className)} />
  );
}

export function PlayToggle({ className, children, ...rest }: CarouselPlayToggleProps) {
  const { t } = useMessages(carouselMessages);
  return (
    <CarouselPlayTogglePart
      {...rest}
      className={classes("culmen-carousel__play-toggle", className)}
    >
      {children ?? (({ playing }) => (playing ? t("carousel.pause") : t("carousel.play")))}
    </CarouselPlayTogglePart>
  );
}
