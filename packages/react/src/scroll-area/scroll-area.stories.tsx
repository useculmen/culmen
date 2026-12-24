import "@culmen/css/scroll-area.css";
import spec from "@culmen/core/specs/scroll-area";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ScrollArea } from "./index.ts";

const meta = {
  title: "Components/Layout/ScrollArea",
  component: ScrollArea.Root,
  parameters: { spec },
} satisfies Meta<typeof ScrollArea.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

const tags = Array.from({ length: 40 }, (_, index) => `v1.2.${40 - index}`);

const colors = ["Sand", "Clay", "Rust", "Moss", "Sage", "Fog", "Slate", "Ink", "Plum", "Teal"];

const frame = {
  border: "var(--culmen-border-width-hairline) solid var(--culmen-color-border-default)",
  borderRadius: "var(--culmen-radius-control)",
  fontFamily: "var(--culmen-font-family-text)",
  fontSize: "var(--culmen-font-size-300)",
};

export const Vertical: Story = {
  render: (args) => (
    <ScrollArea.Root
      {...args}
      type="always"
      style={{ ...frame, inlineSize: "12rem", blockSize: "14rem" }}
    >
      <ScrollArea.Viewport role="region" aria-label="Release tags">
        <ScrollArea.Content style={{ padding: "0.75rem" }}>
          {tags.map((tag) => (
            <p key={tag} style={{ margin: "0 0 0.5rem" }}>
              {tag}
            </p>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="vertical" />
    </ScrollArea.Root>
  ),
};

export const Horizontal: Story = {
  render: (args) => (
    <ScrollArea.Root {...args} type="always" style={{ ...frame, inlineSize: "20rem" }}>
      <ScrollArea.Viewport role="region" aria-label="Palette">
        <ScrollArea.Content
          style={{ display: "flex", gap: "0.75rem", padding: "0.75rem 0.75rem 1rem" }}
        >
          {colors.map((color) => (
            <span
              key={color}
              style={{
                flex: "none",
                padding: "1.5rem 1rem",
                borderRadius: "var(--culmen-radius-control)",
                background: "var(--culmen-color-bg-hover)",
                color: "var(--culmen-color-fg-default)",
              }}
            >
              {color}
            </span>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar orientation="horizontal" />
    </ScrollArea.Root>
  ),
};
