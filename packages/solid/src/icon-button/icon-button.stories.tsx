import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import spec from "@culmen/core/specs/icon-button";
import iconSprite from "@culmen/icons/sprite.svg?url";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { IconProvider } from "../icon/icon.tsx";
import { IconButton } from "./icon-button.tsx";

const meta = {
  title: "Components/Actions/IconButton",
  component: IconButton,
  parameters: { spec },
  args: { icon: "close", "aria-label": "Close" },
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.5rem" }}>
      <For each={spec.props.variant.type}>
        {(variant) => <IconButton {...args} variant={variant} />}
      </For>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.5rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => <IconButton {...args} variant="outline" size={size} />}
      </For>
    </div>
  ),
};
