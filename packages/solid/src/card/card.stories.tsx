import "@culmen/css/card.css";
import "@culmen/css/button.css";
import spec from "@culmen/core/specs/card";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Button } from "../button/button.tsx";
import { Card } from "./card.tsx";

const meta = {
  title: "Components/Data display/Card",
  component: Card.Root,
  parameters: { spec },
} satisfies Meta<typeof Card.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Plan: Story = {
  render: (args) => (
    <Card.Root {...args} style={{ "inline-size": "20rem" }}>
      <Card.Header>
        <Card.Title>Team plan</Card.Title>
        <Card.Description>For groups of up to ten people.</Card.Description>
      </Card.Header>
      <Card.Content>$24 a month for each seat, billed every year.</Card.Content>
      <Card.Footer>
        <Button>Choose plan</Button>
        <Button variant="ghost">Compare</Button>
      </Card.Footer>
    </Card.Root>
  ),
};
