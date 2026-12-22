import "@culmen/css/card.css";
import "@culmen/css/grid.css";
import "@culmen/css/stat.css";
import spec from "@culmen/core/specs/stat";
import { For } from "solid-js";
import type { Meta, StoryObj } from "storybook-solidjs-vite";
import { Card } from "../card/card.tsx";
import { Grid } from "../grid/grid.tsx";
import { withIcons } from "../story-support/icons.tsx";
import { Stat } from "./stat.tsx";

const figures = [
  {
    label: "Revenue",
    value: "$48,250",
    change: "Up 12.4% from last month",
    trend: "up",
    tone: "positive",
  },
  {
    label: "Refunds",
    value: "$1,120",
    change: "Up 3.1% from last month",
    trend: "up",
    tone: "negative",
  },
  {
    label: "Open orders",
    value: "312",
    change: "Same as last month",
    trend: undefined,
    tone: "neutral",
  },
] as const;

const meta = {
  title: "Components/Data display/Stat",
  component: Stat,
  parameters: { spec },
  decorators: [withIcons],
  args: {
    label: "Revenue",
    value: "$48,250",
    change: "Up 12.4% from last month",
    trend: "up",
  },
} satisfies Meta<typeof Stat>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Linked: Story = {
  render: (args) => (
    <div style={{ "inline-size": "16rem" }}>
      <Card.Root>
        <Card.Content>
          <Stat {...args} href="#revenue" />
        </Card.Content>
      </Card.Root>
    </div>
  ),
};

export const Tones: Story = {
  parameters: { screenshot: { width: 800, height: 200 } },
  render: () => (
    <div style={{ "inline-size": "44rem" }}>
      <Grid columns="3">
        <For each={figures}>
          {(figure) => (
            <Card.Root>
              <Card.Content>
                <Stat {...figure} />
              </Card.Content>
            </Card.Root>
          )}
        </For>
      </Grid>
    </div>
  ),
};
