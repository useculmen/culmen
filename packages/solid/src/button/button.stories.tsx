import "@culmen/css/button.css";
import spec from "@culmen/core/specs/button";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { withIcons } from "../story-support/icons.tsx";
import { Button } from "./button.tsx";

const meta = {
  title: "Components/Actions/Button",
  component: Button,
  parameters: { spec },
  args: { children: "Save changes" },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem" }}>
      <For each={spec.props.variant.type}>
        {(variant) => (
          <Button {...args} variant={variant}>
            {variant}
          </Button>
        )}
      </For>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <Button {...args} size={size}>
            {size}
          </Button>
        )}
      </For>
    </div>
  ),
};

export const Loading: Story = { args: { loading: true } };

export const Disabled: Story = { args: { disabled: true } };

export const Danger: Story = {
  decorators: [withIcons],
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem" }}>
      <For each={spec.props.variant.type}>
        {(variant) => (
          <Button {...args} variant={variant} danger startIcon="delete">
            Delete project
          </Button>
        )}
      </For>
    </div>
  ),
};

export const WithIcons: Story = {
  decorators: [withIcons],
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
      <Button {...args} startIcon="add">
        New issue
      </Button>
      <Button {...args} variant="outline" startIcon="download">
        Export
      </Button>
      <Button {...args} variant="outline" endIcon="chevron-down">
        Sort
      </Button>
      <Button {...args} variant="ghost" endIcon="arrow-right">
        Continue
      </Button>
    </div>
  ),
};
