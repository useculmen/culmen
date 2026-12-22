import "@culmen/css/card.css";
import "@culmen/css/badge.css";
import "@culmen/css/button.css";
import "@culmen/css/grid.css";
import spec from "@culmen/core/specs/card";
import { For, Show } from "solid-js";
import { fn } from "storybook/test";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Badge } from "../badge/badge.tsx";
import { Button } from "../button/button.tsx";
import { Grid } from "../grid/grid.tsx";
import { Card } from "./card.tsx";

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
      style={{ "inline-size": "20rem" }}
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
    <Grid columns="2" gap="3" style={{ "inline-size": "22rem" }}>
      <For each={plans}>
        {(plan) => (
          <Card.Root>
            <Card.Header>
              <div style={{ display: "flex", "align-items": "center", gap: "0.5rem" }}>
                <Card.Title>{plan.name}</Card.Title>
                <Show when={plan.popular}>
                  <Badge variant="accent">Popular</Badge>
                </Show>
              </div>
              <Card.Description>{plan.seats}</Card.Description>
            </Card.Header>
            <Card.Content>{plan.price}</Card.Content>
            <Card.Footer>
              <Button
                variant={plan.popular ? "solid" : "outline"}
                style={{ "inline-size": "100%" }}
                onClick={fn()}
              >
                Choose
              </Button>
            </Card.Footer>
          </Card.Root>
        )}
      </For>
    </Grid>
  ),
};

export const LongContent: Story = {
  render: (args) => (
    <Card
      {...args}
      style={{ "inline-size": "16rem" }}
      title="Quarterly infrastructure cost review for the platform and data teams"
      description="Compares compute, storage and network spend across every region and flags the services whose cost grew faster than their traffic."
    >
      retry-uploads-with-exponential-backoff-and-jitter-for-large-multipart-files
    </Card>
  ),
};
