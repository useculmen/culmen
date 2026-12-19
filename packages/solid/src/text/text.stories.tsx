import "@culmen/css/text.css";
import spec from "@culmen/core/specs/text";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Text } from "./text.tsx";

const meta = {
  title: "Foundations/Text",
  component: Text,
  parameters: { spec },
  args: { children: "The quick brown fox jumps over the lazy dog." },
} satisfies Meta<typeof Text>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <For each={spec.props.size.type}>
        {(size) => (
          <Text {...args} as="p" size={size}>
            {size}: {args.children}
          </Text>
        )}
      </For>
    </div>
  ),
};

export const Tones: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      <For each={spec.props.tone.type}>
        {(tone) => (
          <Text as="p" tone={tone} weight="medium">
            {tone}
          </Text>
        )}
      </For>
    </div>
  ),
};

export const Truncated: Story = {
  args: { truncate: true, children: "release-notes-2026-12-19-final-reviewed-and-approved.md" },
  render: (args) => (
    <div style={{ "inline-size": "14rem" }}>
      <Text {...args} />
    </div>
  ),
};
