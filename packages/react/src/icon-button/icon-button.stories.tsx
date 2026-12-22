import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import "@culmen/css/icon-button.css";
import spec from "@culmen/core/specs/icon-button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { withIcons } from "../story-support/icons.tsx";
import { IconButton } from "./icon-button.tsx";

const meta = {
  title: "Components/Actions/IconButton",
  component: IconButton,
  parameters: { spec },
  args: { icon: "close", "aria-label": "Close" },
  decorators: [withIcons],
} satisfies Meta<typeof IconButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.5rem" }}>
      {spec.props.variant.type.map((variant) => (
        <IconButton key={variant} {...args} variant={variant} />
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
      {spec.props.size.type.map((size) => (
        <IconButton key={size} {...args} variant="outline" size={size} />
      ))}
    </div>
  ),
};

export const Loading: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.5rem" }}>
      {spec.props.variant.type.map((variant) => (
        <IconButton
          key={variant}
          {...args}
          icon="refresh"
          aria-label="Refreshing"
          variant={variant}
          loading
        />
      ))}
    </div>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <div style={{ display: "flex", gap: "0.5rem" }}>
      {spec.props.variant.type.map((variant) => (
        <IconButton key={variant} {...args} variant={variant} disabled />
      ))}
    </div>
  ),
};

export const RowActions: Story = {
  render: (args) => (
    <div
      role="group"
      aria-label="Actions for report.pdf"
      style={{ display: "flex", gap: "0.25rem" }}
    >
      <IconButton {...args} icon="download" aria-label="Download report.pdf" />
      <IconButton {...args} icon="share" aria-label="Share report.pdf" />
      <IconButton {...args} icon="delete" aria-label="Delete report.pdf" />
    </div>
  ),
};
