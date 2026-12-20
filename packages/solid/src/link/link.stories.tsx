import "@culmen/css/link.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/link";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { Link } from "./link.tsx";

const meta = {
  title: "Components/Actions/Link",
  component: Link,
  parameters: { spec },
  args: {
    href: "https://example.com/changelog",
    children: "Read the changelog",
    onClick: fn(),
  },
} satisfies Meta<typeof Link>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const InASentence: Story = {
  render: (args) => (
    <Text as="p">
      Version 2 is out. <Link {...args} /> to see what changed.
    </Text>
  ),
};

export const Neutral: Story = { args: { tone: "neutral" } };

export const UnderlineOnHover: Story = { args: { underline: "hover" } };

export const Tones: Story = {
  render: (args) => (
    <Stack gap="2" align="start">
      <Link {...args} tone="accent" />
      <Link {...args} tone="neutral" />
      <Link {...args} tone="accent" underline="hover" />
      <Link {...args} tone="neutral" underline="hover" />
    </Stack>
  ),
};

export const LongLabel: Story = {
  render: (args) => (
    <div style={{ "inline-size": "14rem" }}>
      <Link
        {...args}
        href="https://example.com/docs/guides/migrating-from-version-one-to-version-two"
      >
        Migrating from version one to version two without downtime
      </Link>
    </div>
  ),
};
