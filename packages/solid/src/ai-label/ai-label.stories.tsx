import "@culmen/css/ai-label.css";
import "@culmen/css/card.css";
import "@culmen/css/stack.css";
import "@culmen/css/text.css";
import spec from "@culmen/core/specs/ai-label";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Card } from "../card/card.tsx";
import { Stack } from "../stack/stack.tsx";
import { Text } from "../text/text.tsx";
import { AiLabel } from "./ai-label.tsx";

const meta = {
  title: "Components/Agents/AiLabel",
  component: AiLabel,
  parameters: { spec },
} satisfies Meta<typeof AiLabel>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const HowSure: Story = {
  render: () => (
    <Stack gap="4" style={{ "inline-size": "min(26rem, 100%)" }}>
      <AiLabel confidence="high">All twelve invoices match the bank statement.</AiLabel>
      <AiLabel confidence="medium">
        Two invoices have no date, so it used the day they came.
      </AiLabel>
      <AiLabel confidence="low">It found no invoice for March. Check the total by hand.</AiLabel>
    </Stack>
  ),
};

export const OnASummary: Story = {
  render: () => (
    <Card.Root style={{ "inline-size": "min(26rem, 100%)" }}>
      <Card.Header>
        <Card.Title>What Mona Castillo asked for</Card.Title>
      </Card.Header>
      <Card.Content>
        <Stack gap="3">
          <Text>
            Mona wants the March order sent again to the new address, and a refund for the broken
            lamp.
          </Text>
          <AiLabel confidence="low">
            She gave two addresses. Ask which one is right before you send it.
          </AiLabel>
        </Stack>
      </Card.Content>
    </Card.Root>
  ),
};
