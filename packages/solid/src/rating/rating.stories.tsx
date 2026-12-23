import "@culmen/css/rating.css";
import spec from "@culmen/core/specs/rating";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Rating } from "./rating.tsx";

const meta = {
  title: "Components/Forms/Rating",
  component: Rating,
  parameters: { spec },
  args: { label: "How helpful was this answer?", defaultValue: 4 },
} satisfies Meta<typeof Rating>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Empty: Story = {
  args: { defaultValue: null, description: "Press a star. Press it again to clear your score." },
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "1rem" }}>
      <For each={spec.props.size.type}>
        {(size) => <Rating {...args} size={size} label={size} />}
      </For>
    </div>
  ),
};

export const Average: Story = {
  args: { readOnly: true, value: 4.2, label: "4.2 from 318 reviews" },
};

export const Invalid: Story = {
  args: { invalid: true, required: true, defaultValue: null, error: "Pick a score." },
};

export const Disabled: Story = { args: { disabled: true } };
