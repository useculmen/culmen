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
  component: Stat.Root,
  parameters: { spec },
  decorators: [withIcons],
  render: (args) => (
    <Stat.Root {...args}>
      <Stat.Label>Revenue</Stat.Label>
      <Stat.Value>$48,250</Stat.Value>
      <Stat.Change trend="up">Up 12.4% from last month</Stat.Change>
    </Stat.Root>
  ),
} satisfies Meta<typeof Stat.Root>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Playground: Story = {};

export const Linked: Story = {
  render: () => (
    <div style={{ "inline-size": "16rem" }}>
      <Card.Root>
        <Card.Content>
          <Stat.Root>
            <Stat.Label href="#revenue">Revenue</Stat.Label>
            <Stat.Value>$48,250</Stat.Value>
            <Stat.Change trend="up">Up 12.4% from last month</Stat.Change>
          </Stat.Root>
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
                <Stat.Root tone={figure.tone}>
                  <Stat.Label>{figure.label}</Stat.Label>
                  <Stat.Value>{figure.value}</Stat.Value>
                  <Stat.Change {...(figure.trend ? { trend: figure.trend } : {})}>
                    {figure.change}
                  </Stat.Change>
                </Stat.Root>
              </Card.Content>
            </Card.Root>
          )}
        </For>
      </Grid>
    </div>
  ),
};
