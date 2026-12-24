import "@culmen/css/grid.css";
import "@culmen/css/card.css";
import spec from "@culmen/core/specs/grid";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Card } from "../card/index.ts";
import { Grid } from "./grid.tsx";

const plans = ["Starter", "Team", "Business", "Enterprise", "Education", "Nonprofit"];

const meta = {
  title: "Foundations/Grid",
  component: Grid,
  parameters: { spec, screenshot: { width: 900, height: 500 } },
  render: (args) => (
    <div style={{ inlineSize: "52rem" }}>
      <Grid {...args}>
        {plans.map((plan) => (
          <Card.Root key={plan}>
            <Card.Content>{plan}</Card.Content>
          </Card.Root>
        ))}
      </Grid>
    </div>
  ),
} satisfies Meta<typeof Grid>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Auto: Story = {};

export const TwoColumns: Story = { args: { columns: "2", gap: "6" } };
