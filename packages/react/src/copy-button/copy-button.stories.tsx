import "@culmen/css/button.css";
import "@culmen/css/copy-button.css";
import "@culmen/css/icon.css";
import "@culmen/css/stack.css";
import spec from "@culmen/core/specs/copy-button";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Stack } from "../stack/stack.tsx";
import { CopyButton } from "./index.ts";

const meta = {
  title: "Components/Actions/CopyButton",
  component: CopyButton,
  parameters: { spec },
  args: { value: "https://example.com/invite/7Q2M", onCopied: fn() },
} satisfies Meta<typeof CopyButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <Stack direction="row" gap="2" align="center">
      {spec.props.size.type.map((size) => (
        <CopyButton key={size} {...args} variant="outline" size={size} />
      ))}
    </Stack>
  ),
};

export const WithText: Story = {
  render: (args) => (
    <Stack gap="2" align="start">
      {spec.props.variant.type.map((variant) => (
        <CopyButton key={variant} {...args} variant={variant}>
          Copy invite link
        </CopyButton>
      ))}
    </Stack>
  ),
};
