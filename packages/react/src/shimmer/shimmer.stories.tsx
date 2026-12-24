import "@culmen/css/message.css";
import "@culmen/css/shimmer.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/shimmer";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Message } from "../message/message.tsx";
import { Stack } from "../stack/stack.tsx";
import { question } from "@culmen/conformance/samples/retry-chat";
import { Text } from "../text/text.tsx";
import { Shimmer } from "./shimmer.tsx";

const meta = {
  title: "Components/Feedback/Shimmer",
  component: Shimmer,
  parameters: { spec },
  args: { children: "Reading upload.ts" },
  render: (args) => (
    <Text as="p">
      <Shimmer {...args} />
    </Text>
  ),
} satisfies Meta<typeof Shimmer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const TextSizes: Story = {
  render: (args) => (
    <Stack gap="2">
      <Text as="p" size="sm" tone="muted">
        <Shimmer {...args} />
      </Text>
      <Text as="p">
        <Shimmer {...args} />
      </Text>
      <Text as="p" size="lg" weight="medium">
        <Shimmer {...args} />
      </Text>
    </Stack>
  ),
};

export const WhileTheAnswerIsPending: Story = {
  render: (args) => (
    <Stack gap="4" style={{ inlineSize: "22rem" }}>
      <Message from="user" author="You">
        {question}
      </Message>
      <Message author="Assistant" streaming>
        <Text as="p" size="sm" tone="muted">
          <Shimmer {...args}>Searching the web for retry patterns</Shimmer>
        </Text>
      </Message>
    </Stack>
  ),
};
