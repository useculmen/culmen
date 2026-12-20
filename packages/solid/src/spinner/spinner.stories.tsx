import "@culmen/css/spinner.css";
import spec from "@culmen/core/specs/spinner";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Spinner } from "./spinner.tsx";

const meta = {
  title: "Components/Feedback/Spinner",
  component: Spinner,
  parameters: { spec },
  args: { label: "Loading results" },
} satisfies Meta<typeof Spinner>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: () => (
    <div style={{ display: "flex", gap: "1rem", "align-items": "center" }}>
      <For each={spec.props.size.type}>{(size) => <Spinner size={size} label="Loading" />}</For>
    </div>
  ),
};
