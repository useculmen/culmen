import "@culmen/css/avatar.css";
import spec from "@culmen/core/specs/avatar";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Avatar } from "./avatar.tsx";

const meta = {
  title: "Components/Data display/Avatar",
  component: Avatar.Root,
  parameters: { spec },
} satisfies Meta<typeof Avatar.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Initials: Story = {
  render: (args) => (
    <Avatar.Root {...args}>
      <Avatar.Fallback>AL</Avatar.Fallback>
    </Avatar.Root>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "0.75rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <Avatar.Root size={size}>
            <Avatar.Fallback>AL</Avatar.Fallback>
          </Avatar.Root>
        )}
      </For>
    </div>
  ),
};
