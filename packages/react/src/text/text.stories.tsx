import "@culmen/css/text.css";
import spec from "@culmen/core/specs/text";
import type { Meta, StoryObj } from "@storybook/react-vite";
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
      {spec.props.size.type.map((size) => (
        <Text key={size} {...args} as="p" size={size}>
          {size}: {args.children}
        </Text>
      ))}
    </div>
  ),
};

export const Tones: Story = {
  render: () => (
    <div style={{ display: "grid", gap: "0.5rem" }}>
      {spec.props.tone.type.map((tone) => (
        <Text key={tone} as="p" tone={tone} weight="medium">
          {tone}
        </Text>
      ))}
    </div>
  ),
};

export const Truncated: Story = {
  args: { truncate: true, children: "release-notes-2026-12-19-final-reviewed-and-approved.md" },
  render: (args) => (
    <div style={{ inlineSize: "14rem" }}>
      <Text {...args} />
    </div>
  ),
};
