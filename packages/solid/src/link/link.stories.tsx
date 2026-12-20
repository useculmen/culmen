import "@culmen/css/link.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/link";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Text } from "../text/text.tsx";
import { Link } from "./link.tsx";

const meta = {
  title: "Components/Actions/Link",
  component: Link,
  parameters: { spec },
  args: { href: "https://example.com/changelog", children: "Read the changelog" },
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
