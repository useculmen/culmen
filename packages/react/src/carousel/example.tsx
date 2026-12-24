"use client";

import "@culmen/css/card.css";
import "@culmen/css/carousel.css";
import { Card } from "../card/index.ts";
import { Carousel } from "./index.ts";

const places = ["Mountains", "Coast", "Forest"];

export function Example() {
  return (
    <Carousel.Root aria-label="Places">
      <Carousel.Viewport>
        <Carousel.Content>
          {places.map((name) => (
            <Carousel.Item key={name}>
              <Card title={name} />
            </Carousel.Item>
          ))}
        </Carousel.Content>
      </Carousel.Viewport>
      <Carousel.Previous />
      <Carousel.Next />
      <Carousel.Indicators aria-label="Choose a place">
        {places.map((name) => (
          <Carousel.Indicator key={name} aria-label={name} />
        ))}
      </Carousel.Indicators>
    </Carousel.Root>
  );
}
