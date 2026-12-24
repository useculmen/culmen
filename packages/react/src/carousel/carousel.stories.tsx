import "@culmen/css/carousel.css";
import spec from "@culmen/core/specs/carousel";
import type { CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Carousel } from "./index.ts";

const places = ["Mountains", "Coast", "Forest", "Desert", "Glacier"];

const Slide = ({ name }: { name: string }) => (
  <div
    style={{
      display: "grid",
      placeItems: "center",
      blockSize: "100%",
      minBlockSize: "8rem",
      borderRadius: "var(--culmen-radius-control)",
      background: "var(--culmen-color-accent-subtle)",
      color: "var(--culmen-color-accent-text)",
      fontSize: "var(--culmen-font-size-400)",
      fontWeight: "var(--culmen-font-weight-semibold)",
    }}
  >
    {name}
  </div>
);

const meta = {
  title: "Components/Data display/Carousel",
  component: Carousel.Root,
  parameters: { spec },
  args: { "aria-label": "Places" },
  render: (args) => (
    <div style={{ inlineSize: "24rem" }}>
      <Carousel.Root {...args}>
        <Carousel.Viewport>
          <Carousel.Content>
            {places.map((name) => (
              <Carousel.Item key={name}>
                <Slide name={name} />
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
    </div>
  ),
} satisfies Meta<typeof Carousel.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneSlidePerView: Story = {};

export const StartsOnThirdSlide: Story = { args: { defaultPage: 3 } };

export const VerticalSlides: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <div style={{ inlineSize: "16rem" }}>
      <Carousel.Root {...args} style={{ blockSize: "20rem" }}>
        <Carousel.Viewport>
          <Carousel.Content>
            {places.map((name) => (
              <Carousel.Item key={name}>
                <Slide name={name} />
              </Carousel.Item>
            ))}
          </Carousel.Content>
        </Carousel.Viewport>
        <Carousel.Previous />
        <Carousel.Next />
      </Carousel.Root>
    </div>
  ),
};

export const ThreeSlidesPerView: Story = {
  args: { slidesPerPage: 3 },
  render: (args) => (
    <div style={{ inlineSize: "24rem" }}>
      <Carousel.Root {...args} style={{ "--culmen-carousel-per-view": "3" } as CSSProperties}>
        <Carousel.Viewport>
          <Carousel.Content>
            {places.map((name) => (
              <Carousel.Item key={name}>
                <Slide name={name} />
              </Carousel.Item>
            ))}
          </Carousel.Content>
        </Carousel.Viewport>
        <Carousel.Previous aria-label="Previous places" />
        <Carousel.Next aria-label="Next places" />
      </Carousel.Root>
    </div>
  ),
};

export const RotatingSlides: Story = {
  args: { loop: true, interval: 4000 },
  render: (args) => (
    <div style={{ inlineSize: "24rem" }}>
      <Carousel.Root {...args}>
        <Carousel.Viewport>
          <Carousel.Content>
            {places.map((name) => (
              <Carousel.Item key={name}>
                <Slide name={name} />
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
        <Carousel.PlayToggle />
      </Carousel.Root>
    </div>
  ),
};
