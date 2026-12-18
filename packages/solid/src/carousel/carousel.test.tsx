import "@culmen/css/carousel.css";
import { carouselFixture, describeCarousel } from "@culmen/conformance/carousel";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { Carousel } from "./carousel.tsx";

describeCarousel((props, container) => {
  const dispose = render(
    () => (
      <Carousel.Root {...props} aria-label="Featured">
        <Carousel.Viewport>
          <Carousel.Content>
            <For each={carouselFixture}>{(name) => <Carousel.Item>{name}</Carousel.Item>}</For>
          </Carousel.Content>
        </Carousel.Viewport>
        <Carousel.Previous />
        <Carousel.Next />
        <Carousel.Indicators aria-label="Choose a slide">
          <For each={carouselFixture}>{(name) => <Carousel.Indicator aria-label={name} />}</For>
        </Carousel.Indicators>
      </Carousel.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
