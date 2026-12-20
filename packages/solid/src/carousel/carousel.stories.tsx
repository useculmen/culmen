import "@culmen/css/carousel.css";
import spec from "@culmen/core/specs/carousel";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Carousel } from "./carousel.tsx";

const places = ["Mountains", "Coast", "Forest", "Desert", "Glacier"];

const Slide = (props: { name: string }) => (
  <div
    style={{
      display: "grid",
      "place-items": "center",
      "block-size": "100%",
      "min-block-size": "8rem",
      "border-radius": "var(--culmen-radius-control)",
      background: "var(--culmen-color-accent-subtle)",
      color: "var(--culmen-color-accent-text)",
      "font-size": "var(--culmen-font-size-400)",
      "font-weight": "var(--culmen-font-weight-semibold)",
    }}
  >
    {props.name}
  </div>
);

const meta = {
  title: "Components/Data display/Carousel",
  component: Carousel.Root,
  parameters: { spec },
  args: { "aria-label": "Places" },
  render: (args) => (
    <div style={{ "inline-size": "24rem" }}>
      <Carousel.Root {...args}>
        <Carousel.Viewport>
          <Carousel.Content>
            <For each={places}>
              {(name) => (
                <Carousel.Item>
                  <Slide name={name} />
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
    <div style={{ "inline-size": "16rem" }}>
      <Carousel.Root {...args} style={{ "block-size": "20rem" }}>
        <Carousel.Viewport>
          <Carousel.Content>
            <For each={places}>
              {(name) => (
                <Carousel.Item>
                  <Slide name={name} />
                </Carousel.Item>
              )}
            </For>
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
    <div style={{ "inline-size": "24rem" }}>
      <Carousel.Root {...args} style={{ "--culmen-carousel-per-view": "3" }}>
        <Carousel.Viewport>
          <Carousel.Content>
            <For each={places}>
              {(name) => (
                <Carousel.Item>
                  <Slide name={name} />
                </Carousel.Item>
              )}
            </For>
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
    <div style={{ "inline-size": "24rem" }}>
      <Carousel.Root {...args}>
        <Carousel.Viewport>
          <Carousel.Content>
            <For each={places}>
              {(name) => (
                <Carousel.Item>
                  <Slide name={name} />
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
        <Carousel.PlayToggle />
      </Carousel.Root>
    </div>
  ),
};
