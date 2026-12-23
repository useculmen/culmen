import "@culmen/css/card.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/grid.css";
import spec from "@culmen/core/specs/card";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "../button/button.tsx";
import { Card } from "./index.ts";

const meta = {
  title: "Components/Data display/Card",
  component: Card,
  parameters: { spec },
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Plan: Story = {
  render: (args) => (
    <Card
      {...args}
      style={{ inlineSize: "20rem" }}
      title="Team plan"
      description="For groups of up to ten people."
      footer={
        <>
          <Button>Choose plan</Button>
          <Button variant="ghost">Compare</Button>
        </>
      }
    >
      $24 a month for each seat, billed every year.
    </Card>
  ),
};

const plans = [
  { name: "Solo", seats: "One seat", price: "$9 a month", popular: false },
  { name: "Team", seats: "Up to ten seats", price: "$24 a month", popular: true },
] as const;

export const ComparePlans: Story = {
  render: () => (
    <div className="culmen-grid" data-columns="2" data-gap="3" style={{ inlineSize: "22rem" }}>
      {plans.map((plan) => (
        <Card.Root key={plan.name}>
          <Card.Header>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Card.Title>{plan.name}</Card.Title>
              {plan.popular && (
                <span className="culmen-badge" data-variant="accent">
                  Popular
                </span>
              )}
            </div>
            <Card.Description>{plan.seats}</Card.Description>
          </Card.Header>
          <Card.Content>{plan.price}</Card.Content>
          <Card.Footer>
            <Button
              variant={plan.popular ? "solid" : "outline"}
              style={{ inlineSize: "100%" }}
              onClick={fn()}
            >
              Choose
            </Button>
          </Card.Footer>
        </Card.Root>
      ))}
    </div>
  ),
};

export const LongContent: Story = {
  render: (args) => (
    <Card
      {...args}
      style={{ inlineSize: "16rem" }}
      title="Quarterly infrastructure cost review for the platform and data teams"
      description="Compares compute, storage and network spend across every region and flags the services whose cost grew faster than their traffic."
    >
      retry-uploads-with-exponential-backoff-and-jitter-for-large-multipart-files
    </Card>
  ),
};
