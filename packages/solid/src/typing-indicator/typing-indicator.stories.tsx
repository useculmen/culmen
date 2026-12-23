import "@culmen/css/stack.css";
import "@culmen/css/typing-indicator.css";
import spec from "@culmen/core/specs/typing-indicator";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Stack } from "../stack/stack.tsx";
import { TypingIndicator } from "./typing-indicator.tsx";

const meta = {
  title: "Components/Conversation/TypingIndicator",
  component: TypingIndicator,
  parameters: { spec },
  args: { names: ["Ada Reyes"] },
} satisfies Meta<typeof TypingIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const SeveralPeople: Story = {
  render: () => (
    <Stack gap="2">
      <TypingIndicator names={["Ada Reyes", "Ben Ito"]} />
      <TypingIndicator names={["Ada Reyes", "Ben Ito", "Cal Okoye", "Dee Park"]} />
    </Stack>
  ),
};
