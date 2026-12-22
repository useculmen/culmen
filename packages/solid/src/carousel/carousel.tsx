import type { ComponentProps } from "solid-js";
import { omit } from "solid-js";
import {
  Carousel as UiCarousel,
  CarouselContent as UiCarouselContent,
  CarouselIndicator as UiCarouselIndicator,
  CarouselIndicatorGroup as UiCarouselIndicatorGroup,
  CarouselItem as UiCarouselItem,
  CarouselNext as UiCarouselNext,
  CarouselPlayToggle as UiCarouselPlayToggle,
  CarouselPrevious as UiCarouselPrevious,
  CarouselViewport as UiCarouselViewport,
} from "@ui-sdk/solid/carousel";
import { carouselMessages, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/carousel";
import { useMessages } from "../locale/locale.tsx";
import { attributeChanges } from "../change.ts";

type CarouselSpecProps = SpecProps<typeof spec>;

type Classed<P> = Omit<P, "class"> & { class?: string };

export type CarouselOrientation = NonNullable<CarouselSpecProps["orientation"]>;

export type CarouselRootProps = Classed<
  Omit<ComponentProps<typeof UiCarousel>, keyof CarouselSpecProps>
> &
  CarouselSpecProps & { "aria-label": string };
export type CarouselViewportProps = Classed<ComponentProps<typeof UiCarouselViewport>>;
export type CarouselContentProps = Classed<ComponentProps<typeof UiCarouselContent>>;
export type CarouselItemProps = Classed<ComponentProps<typeof UiCarouselItem>>;
export type CarouselPreviousProps = Classed<ComponentProps<typeof UiCarouselPrevious>>;
export type CarouselNextProps = Classed<ComponentProps<typeof UiCarouselNext>>;
export type CarouselIndicatorsProps = Classed<ComponentProps<typeof UiCarouselIndicatorGroup>> & {
  "aria-label": string;
};
export type CarouselIndicatorProps = Classed<ComponentProps<typeof UiCarouselIndicator>> & {
  "aria-label": string;
};
export type CarouselPlayToggleProps = Classed<ComponentProps<typeof UiCarouselPlayToggle>>;

function Root(props: CarouselRootProps) {
  const rest = omit(attributeChanges(props, "onPageChange", "onPlayingChange"), "class");
  return <UiCarousel {...rest} class={["culmen-carousel", props.class]} />;
}

function Viewport(props: CarouselViewportProps) {
  const rest = omit(props, "class");
  return <UiCarouselViewport {...rest} class={["culmen-carousel__viewport", props.class]} />;
}

function Content(props: CarouselContentProps) {
  const rest = omit(props, "class");
  return <UiCarouselContent {...rest} class={["culmen-carousel__content", props.class]} />;
}

function Item(props: CarouselItemProps) {
  const rest = omit(props, "class");
  return <UiCarouselItem {...rest} class={["culmen-carousel__item", props.class]} />;
}

function Previous(props: CarouselPreviousProps) {
  const { t } = useMessages(carouselMessages);
  const rest = omit(props, "class", "aria-label");
  return (
    <UiCarouselPrevious
      {...rest}
      aria-label={props["aria-label"] ?? t("carousel.previous")}
      class={["culmen-carousel__previous", props.class]}
    />
  );
}

function Next(props: CarouselNextProps) {
  const { t } = useMessages(carouselMessages);
  const rest = omit(props, "class", "aria-label");
  return (
    <UiCarouselNext
      {...rest}
      aria-label={props["aria-label"] ?? t("carousel.next")}
      class={["culmen-carousel__next", props.class]}
    />
  );
}

function Indicators(props: CarouselIndicatorsProps) {
  const rest = omit(props, "class");
  return (
    <UiCarouselIndicatorGroup {...rest} class={["culmen-carousel__indicators", props.class]} />
  );
}

function Indicator(props: CarouselIndicatorProps) {
  const rest = omit(props, "class");
  return <UiCarouselIndicator {...rest} class={["culmen-carousel__indicator", props.class]} />;
}

function PlayToggle(props: CarouselPlayToggleProps) {
  const { t } = useMessages(carouselMessages);
  const rest = omit(props, "class", "children");
  return (
    <UiCarouselPlayToggle {...rest} class={["culmen-carousel__play-toggle", props.class]}>
      {props.children ?? ((state) => (state.playing ? t("carousel.pause") : t("carousel.play")))}
    </UiCarouselPlayToggle>
  );
}

export const Carousel = {
  Root,
  Viewport,
  Content,
  Item,
  Previous,
  Next,
  Indicators,
  Indicator,
  PlayToggle,
};
