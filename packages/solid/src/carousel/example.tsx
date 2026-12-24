import "@culmen/css/card.css";
import "@culmen/css/carousel.css";
import { For } from "solid-js";
import { Card } from "../card/card.tsx";
import { Carousel } from "./carousel.tsx";

const places = ["Mountains", "Coast", "Forest"];

export function Example() {
  return (
    <Carousel.Root aria-label="Places">
      <Carousel.Viewport>
        <Carousel.Content>
          <For each={places}>
            {(name) => (
              <Carousel.Item>
                <Card title={name} />
              </Carousel.Item>
            )}
          </For>
        </Carousel.Content>
      </Carousel.Viewport>
      <Carousel.Previous />
      <Carousel.Next />
      <Carousel.Indicators aria-label="Choose a place">
        <For each={places}>{(name) => <Carousel.Indicator aria-label={name} />}</For>
      </Carousel.Indicators>
    </Carousel.Root>
  );
}
