import "@culmen/css/separator.css";
import spec from "@culmen/core/specs/separator";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separator } from "./separator.tsx";

const meta = {
  title: "Components/Layout/Separator",
  component: Separator,
  parameters: { spec },
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

const text = {
  color: "var(--culmen-color-fg-default)",
  fontFamily: "var(--culmen-font-family-text)",
};

export const Horizontal: Story = {
  render: (args) => (
    <div
      style={{
        ...text,
        display: "flex",
        flexDirection: "column",
        gap: "0.75rem",
        inlineSize: "16rem",
      }}
    >
      <span>Account</span>
      <Separator {...args} />
      <span>Sign out</span>
    </div>
  ),
};

export const Vertical: Story = {
  args: { orientation: "vertical" },
  render: (args) => (
    <div
      style={{
        ...text,
        display: "flex",
        gap: "0.75rem",
        blockSize: "1.5rem",
        alignItems: "center",
      }}
    >
      <span>Docs</span>
      <Separator {...args} />
      <span>Blog</span>
      <Separator {...args} />
      <span>Source</span>
    </div>
  ),
};
