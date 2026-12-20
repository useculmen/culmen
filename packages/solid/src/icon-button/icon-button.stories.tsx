import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/icon-button";
import iconSprite from "@culmen/icons/sprite.svg?url";
import { For } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { IconProvider } from "../icon/icon.tsx";
import { Stack } from "../stack/stack.tsx";
import { IconButton } from "./icon-button.tsx";

const meta = {
  title: "Components/Actions/IconButton",
  component: IconButton,
  parameters: { spec },
  args: { icon: "close", "aria-label": "Close", onClick: fn() },
  decorators: [(Story) => <IconProvider sprite={iconSprite}>{Story()}</IconProvider>],
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <Stack direction="row" gap="2">
      <For each={spec.props.variant.type}>
        {(variant) => <IconButton {...args} variant={variant} />}
      </For>
    </Stack>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <Stack direction="row" gap="2" align="center">
      <For each={spec.props.size.type}>
        {(size) => <IconButton {...args} variant="outline" size={size} />}
      </For>
    </Stack>
  ),
};

export const Loading: Story = {
  render: (args) => (
    <Stack direction="row" gap="2">
      <For each={spec.props.variant.type}>
        {(variant) => (
          <IconButton {...args} icon="refresh" aria-label="Refreshing" variant={variant} loading />
        )}
      </For>
    </Stack>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <Stack direction="row" gap="2">
      <For each={spec.props.variant.type}>
        {(variant) => <IconButton {...args} variant={variant} disabled />}
      </For>
    </Stack>
  ),
};

export const RowActions: Story = {
  render: (args) => (
    <Stack direction="row" gap="1" role="group" aria-label="Actions for report.pdf">
      <IconButton {...args} icon="download" aria-label="Download report.pdf" />
      <IconButton {...args} icon="share" aria-label="Share report.pdf" />
      <IconButton {...args} icon="delete" aria-label="Delete report.pdf" />
    </Stack>
  ),
};
