import "@culmen/css/grid.css";
import "@culmen/css/card.css";
import spec from "@culmen/core/specs/grid";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Card } from "../card/card.tsx";
import { Grid } from "./grid.tsx";

const plans = ["Starter", "Team", "Business", "Enterprise", "Education", "Nonprofit"];

const meta = {
  title: "Foundations/Grid",
  component: Grid,
  parameters: { spec, screenshot: { width: 900, height: 500 } },
  render: (args) => (
    <div style={{ "inline-size": "52rem" }}>
      <Grid {...args}>
        <For each={plans}>
          {(plan) => (
            <Card.Root>
              <Card.Content>{plan}</Card.Content>
            </Card.Root>
          )}
        </For>
      </Grid>
    </div>
  ),
} satisfies Meta<typeof Grid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Auto: Story = {};

export const TwoColumns: Story = { args: { columns: "2", gap: "6" } };
