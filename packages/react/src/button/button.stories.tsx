import "@culmen/css/button.css";
import spec from "@culmen/core/specs/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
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
      {spec.props.variant.type.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
      {spec.props.size.type.map((size) => (
        <Button key={size} {...args} size={size}>
          {size}
        </Button>
      ))}
    </div>
  ),
};

export const Loading: Story = { args: { loading: true } };

export const Disabled: Story = { args: { disabled: true } };

export const Danger: Story = {
  decorators: [withIcons],
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem" }}>
      {spec.props.variant.type.map((variant) => (
        <Button key={variant} {...args} variant={variant} danger startIcon="delete">
          Delete project
        </Button>
      ))}
    </div>
  ),
};

export const WithIcons: Story = {
  decorators: [withIcons],
  render: (args) => (
    <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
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
